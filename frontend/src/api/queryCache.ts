/**
 * BelieveLedger - Client-Side In-Memory Query Cache & Request Deduplication.
 *
 * Quản lý bộ đệm in-memory tạm thời cho các lượt điều hướng trang trong cùng phiên làm việc,
 * hỗ trợ gộp các yêu cầu mạng trùng lặp (in-flight request deduplication) và vô hiệu hóa
 * có điều kiện khi phát sinh thao tác ghi/sửa dữ liệu tài chính.
 */

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export interface FetchOptions {
  ttlMs?: number;
  force?: boolean;
}

const DEFAULT_TTL_MS = 60_000; // 60 giây

const store = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();
const keyEpoch = new Map<string, number>();
let globalEpoch = 0;

export const FINANCIAL_CACHE_KEYS = [
  'transactions',
  'classification-rules',
  'cash-flow',
  'forecast',
  'revenue',
  'expenses',
  'health',
  'repayment',
  'trust',
  'trust-metric',
  's1a',
  's2a',
  'triangulation',
  'passport',
  'stress-test',
  'documents',
  'alerts',
] as const;

/**
 * Lấy dữ liệu từ store nếu tồn tại trong bộ nhớ.
 */
export function getCachedData<T>(key: string): T | undefined {
  const entry = store.get(key);
  return entry ? (entry.data as T) : undefined;
}

/**
 * Kiểm tra xem các key chỉ định đã tồn tại trong store hay chưa.
 */
export function hasCachedData(keys: string[]): boolean {
  return keys.every(k => store.has(k));
}

/**
 * Ghi trực tiếp giá trị vào store kèm mốc thời gian hiện tại.
 */
export function setCachedData<T>(key: string, data: T): void {
  store.set(key, {
    data,
    timestamp: Date.now(),
  });
}

/**
 * Truy vấn dữ liệu có kiểm tra bộ đệm và chống trùng lặp request:
 * - Nếu có dữ liệu trong store và chưa quá TTL: trả về dữ liệu lưu sẵn.
 * - Nếu đang có promise tương ứng đang thực thi (in-flight): tái sử dụng promise đó.
 * - Khi promise hoàn tất: kiểm tra xem key có bị invalidate trong thời gian chờ hay không
 *   thông qua thế hệ epoch; nếu có mutation xen ngang, kết quả cũ sẽ bị hủy bỏ và không ghi đè vào store.
 */
export async function fetchCached<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: FetchOptions = {}
): Promise<T> {
  const { ttlMs = DEFAULT_TTL_MS, force = false } = options;
  const now = Date.now();

  if (!force) {
    const existing = store.get(key);
    if (existing && now - existing.timestamp < ttlMs) {
      return existing.data as T;
    }

    const pending = inFlight.get(key);
    if (pending) {
      return pending as Promise<T>;
    }
  }

  const startKeyEpoch = keyEpoch.get(key) || 0;
  const startGlobalEpoch = globalEpoch;

  const promise = (async () => {
    try {
      const data = await fetcher();
      const currentKeyEpoch = keyEpoch.get(key) || 0;
      // Chỉ ghi vào store nếu key chưa bị invalidate trong lúc fetch
      if (startKeyEpoch === currentKeyEpoch && startGlobalEpoch === globalEpoch) {
        store.set(key, { data, timestamp: Date.now() });
      }
      return data;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

/**
 * Xóa dữ liệu khỏi cache theo tên key chính xác, tiền tố hoặc biểu thức chính quy.
 * Tăng thế hệ epoch để vô hiệu hóa ngay lập tức các request in-flight liên quan.
 */
export function invalidateCache(pattern?: string | RegExp): void {
  if (!pattern) {
    globalEpoch++;
    store.clear();
    inFlight.clear();
    return;
  }

  const matches = (key: string): boolean => {
    if (typeof pattern === 'string') {
      return key === pattern || key.startsWith(`${pattern}:`);
    }
    return pattern.test(key);
  };

  for (const key of Array.from(store.keys())) {
    if (matches(key)) {
      store.delete(key);
      keyEpoch.set(key, (keyEpoch.get(key) || 0) + 1);
    }
  }

  for (const key of Array.from(inFlight.keys())) {
    if (matches(key)) {
      inFlight.delete(key);
      keyEpoch.set(key, (keyEpoch.get(key) || 0) + 1);
    }
  }

  // Cập nhật epoch cho cả key nếu key chưa kịp ghi vào store/inFlight
  if (typeof pattern === 'string') {
    keyEpoch.set(pattern, (keyEpoch.get(pattern) || 0) + 1);
  }
}

export const invalidate = invalidateCache;
export const clearCache = invalidateCache;

/**
 * Vô hiệu hóa toàn bộ cache các chỉ số tài chính khi có thay đổi dữ liệu
 * (ví dụ: phân loại giao dịch, duyệt sổ, nạp chứng từ).
 */
export function invalidateFinancialCache(): void {
  for (const key of FINANCIAL_CACHE_KEYS) {
    invalidateCache(key);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('believeledger:financial_mutation'));
  }
}

/**
 * Xóa toàn bộ bộ đệm in-memory và trạng thái liên quan khi đăng xuất hoặc chuyển phiên.
 */
export function clearAllCache(): void {
  globalEpoch++;
  store.clear();
  inFlight.clear();
  keyEpoch.clear();
}

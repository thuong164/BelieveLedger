import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getCachedData,
  setCachedData,
  hasCachedData,
  fetchCached,
  invalidateCache,
  invalidateFinancialCache,
  clearAllCache,
} from '../queryCache';

describe('queryCache', () => {
  beforeEach(() => {
    clearAllCache();
    vi.restoreAllMocks();
  });

  it('stores and retrieves data synchronously via getCachedData', () => {
    expect(getCachedData('test-key')).toBeUndefined();
    setCachedData('test-key', { foo: 'bar' });
    expect(getCachedData('test-key')).toEqual({ foo: 'bar' });
  });

  it('checks presence of all keys with hasCachedData', () => {
    setCachedData('k1', 1);
    setCachedData('k2', 2);
    expect(hasCachedData(['k1', 'k2'])).toBe(true);
    expect(hasCachedData(['k1', 'k3'])).toBe(false);
  });

  it('fetches and caches on first call, returns cached on second call within TTL', async () => {
    const fetcher = vi.fn().mockResolvedValue({ balance: 100_000_000 });

    const res1 = await fetchCached('balance', fetcher, { ttlMs: 5000 });
    expect(res1).toEqual({ balance: 100_000_000 });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Call again within TTL
    const res2 = await fetchCached('balance', fetcher, { ttlMs: 5000 });
    expect(res2).toEqual({ balance: 100_000_000 });
    expect(fetcher).toHaveBeenCalledTimes(1); // Not called again
  });

  it('deduplicates concurrent requests for the exact same key', async () => {
    let resolvePromise: (val: string) => void;
    const pending = new Promise<string>((resolve) => {
      resolvePromise = resolve;
    });
    const slowFetcher = vi.fn().mockImplementation(() => pending);

    const call1 = fetchCached('slow', slowFetcher);
    const call2 = fetchCached('slow', slowFetcher);

    expect(slowFetcher).toHaveBeenCalledTimes(1);

    resolvePromise!('done');
    const [res1, res2] = await Promise.all([call1, call2]);

    expect(res1).toBe('done');
    expect(res2).toBe('done');
    expect(slowFetcher).toHaveBeenCalledTimes(1);
  });

  it('invalidates cache by key, prefix, or all', async () => {
    setCachedData('tx:1', { id: 1 });
    setCachedData('tx:2', { id: 2 });
    setCachedData('user:me', { name: 'HKD' });

    invalidateCache('tx:1');
    expect(getCachedData('tx:1')).toBeUndefined();
    expect(getCachedData('tx:2')).toBeDefined();

    invalidateCache('tx');
    expect(getCachedData('tx:2')).toBeUndefined();
    expect(getCachedData('user:me')).toBeDefined();

    clearAllCache();
    expect(getCachedData('user:me')).toBeUndefined();
  });

  it('invalidates bank-profiles cache by prefix and alias', () => {
    setCachedData('bank-profiles:org-1', [{ id: 1 }]);
    setCachedData('bank-profiles:org-2', [{ id: 2 }]);
    setCachedData('bank-profile:10', { id: 10 });

    invalidateCache('bank-profiles');
    expect(getCachedData('bank-profiles:org-1')).toBeUndefined();
    expect(getCachedData('bank-profiles:org-2')).toBeUndefined();
    expect(getCachedData('bank-profile:10')).toBeDefined();
  });

  it('invalidates all financial cache keys via invalidateFinancialCache', () => {
    setCachedData('transactions', [{ id: 1 }]);
    setCachedData('cash-flow', { net: 500 });
    setCachedData('s1a', { form: 'S1a' });
    setCachedData('other-info', { flag: true });

    invalidateFinancialCache();

    expect(getCachedData('transactions')).toBeUndefined();
    expect(getCachedData('cash-flow')).toBeUndefined();
    expect(getCachedData('s1a')).toBeUndefined();
    expect(getCachedData('other-info')).toBeDefined();
  });

  it('prevents in-flight requests from resurrecting stale data after invalidation', async () => {
    let resolveStale: (val: any) => void;
    const pending = new Promise((resolve) => {
      resolveStale = resolve;
    });

    // Bắt đầu 1 request chậm
    const fetchPromise = fetchCached('transactions', () => pending);

    // Mutation xảy ra trước khi request chậm hoàn tất
    invalidateCache('transactions');
    expect(getCachedData('transactions')).toBeUndefined();

    // Request cũ hoàn tất
    resolveStale!([{ id: 999, description: 'stale' }]);
    await fetchPromise;

    // Store vẫn phải là undefined, KHÔNG bị ghi đè bởi request cũ
    expect(getCachedData('transactions')).toBeUndefined();
  });
});


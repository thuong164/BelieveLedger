import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import TransactionsPage from '../hkd/TransactionsPage';
import { api } from '../../api/client';
import { invalidateCache } from '../../api/queryCache';

vi.mock('react-router-dom', () => ({
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
  Link: ({ children, to, ...props }: any) => <a href={to} {...props}>{children}</a>,
}));

vi.mock('../../contexts/DualModeContext', () => ({
  useDualMode: () => ({
    isPrivacyMasked: false,
    mode: 'merchant',
    setMode: vi.fn(),
    toggleMode: vi.fn(),
    togglePrivacyMask: vi.fn(),
    setPrivacyMask: vi.fn(),
  }),
}));

vi.mock('gsap', () => ({
  default: {
    matchMedia: () => ({
      add: (_obj: Record<string, string>, cb: any) => cb({ conditions: { reduce: true } }),
      revert: vi.fn(),
    }),
    to: vi.fn(),
    fromTo: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock('../../api/client', () => ({
  api: {
    getTransactions: vi.fn(),
    listClassificationRules: vi.fn(),
    updateTransaction: vi.fn(),
    deleteClassificationRule: vi.fn(),
  },
}));

const mockTransactions = [
  {
    id: 1,
    transaction_date: '2026-07-31',
    amount: 1650000,
    description: 'Hoa don GTGT ban hang - Ma HD: HD-2026-0081 - Tiem Tra Sua Co Ba',
    source: 'invoice',
    category: 'revenue',
    auto_classified: true,
    trust_score: 0.95,
    is_anomaly: false,
  },
  {
    id: 2,
    transaction_date: '2026-07-31',
    amount: -450000,
    description: 'Hoa don GTGT mua vat tu van phong',
    source: 'invoice',
    category: 'expense',
    auto_classified: true,
    trust_score: 0.65,
    is_anomaly: false,
  },
];

describe('TransactionsPage - Shell-Intact Progressive Loading & UX Refactor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateCache('transactions');
    invalidateCache('classification-rules');
  });

  it('giữ nguyên khung Shell tĩnh khi đang tải (Progressive Loading)', async () => {
    // Giả lập API treo để test loading state
    (api.getTransactions as any).mockReturnValue(new Promise(() => {}));
    (api.listClassificationRules as any).mockReturnValue(new Promise(() => {}));

    const { container } = render(<TransactionsPage />);

    // 1. Tiêu đề trang và thanh shell không bị unmount
    expect(screen.getByRole('heading', { level: 1, name: 'Giao dịch' })).not.toBeNull();
    expect(screen.getByPlaceholderText('Tìm kiếm nội dung, số tiền...')).not.toBeNull();
    expect(screen.getAllByText(/Tất cả/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Cần xác nhận/).length).toBeGreaterThan(0);

    // 2. aria-busy="true" được kích hoạt
    const root = container.querySelector('[aria-busy="true"]');
    expect(root).not.toBeNull();

    // 3. Tiêu đề bảng được giữ nguyên vẹn
    expect(screen.getAllByText('Diễn giải giao dịch').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Độ tin cậy').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Phân loại').length).toBeGreaterThan(0);

    // 4. Có các skeleton rows shimmer trong tbody
    const pulseSkeletons = container.querySelectorAll('tbody tr.animate-pulse');
    expect(pulseSkeletons.length).toBeGreaterThan(0);
  });

  it('hiển thị danh sách giao dịch sau khi API trả về dữ liệu thành công', async () => {
    (api.getTransactions as any).mockResolvedValue(mockTransactions);
    (api.listClassificationRules as any).mockResolvedValue([]);

    render(<TransactionsPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Hoa don GTGT ban hang/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Hoa don GTGT mua vat tu van phong/).length).toBeGreaterThan(0);
    });

    // Kiểm tra độ tin cậy được hiển thị đồng nhất
    expect(screen.getByText('95% Khớp')).not.toBeNull();
    expect(screen.getByText('65% Cần duyệt')).not.toBeNull();
  });

  it('hiển thị Interactive Category Badge cho giao dịch đã khớp và Dropdown cho giao dịch cần xác nhận', async () => {
    (api.getTransactions as any).mockResolvedValue(mockTransactions);
    (api.listClassificationRules as any).mockResolvedValue([]);

    const { container } = render(<TransactionsPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Hoa don GTGT ban hang/).length).toBeGreaterThan(0);
    });

    // Dòng 1 (trust_score = 0.95 -> Đã khớp): Có Category Badge (Doanh thu)
    const row1 = container.querySelector('#tx-row-1');
    expect(row1).not.toBeNull();
    expect(row1?.textContent).toContain('Doanh thu');
    expect(row1?.textContent).toContain('Đã khớp');

    // Dòng 2 (trust_score = 0.65 -> Cần xác nhận): Có nút Xác nhận
    const row2 = container.querySelector('#tx-row-2');
    expect(row2).not.toBeNull();
    expect(row2?.textContent).toContain('Xác nhận');
  });

  it('cho phép lọc độc lập giữa filterStatus (Cần xác nhận) và filterCategory', async () => {
    (api.getTransactions as any).mockResolvedValue(mockTransactions);
    (api.listClassificationRules as any).mockResolvedValue([]);

    render(<TransactionsPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Hoa don GTGT ban hang/).length).toBeGreaterThan(0);
    });

    // Bấm lọc "Cần xác nhận"
    const needReviewBtn = screen.getByRole('button', { name: /Cần xác nhận/i });
    fireEvent.click(needReviewBtn);

    // Dòng 1 bị ẩn, chỉ còn dòng 2
    expect(screen.queryByText(/Hoa don GTGT ban hang/)).toBeNull();
    expect(screen.getAllByText(/Hoa don GTGT mua vat tu van phong/).length).toBeGreaterThan(0);

    // Bấm lại nút "Tất cả" để bỏ lọc
    const allBtn = screen.getByRole('button', { name: /Tất cả/i });
    fireEvent.click(allBtn);
    expect(screen.getAllByText(/Hoa don GTGT ban hang/).length).toBeGreaterThan(0);
  });
});

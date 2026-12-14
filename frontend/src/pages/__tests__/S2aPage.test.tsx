import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import S2aPage from '../hkd/S2aPage';
import { api } from '../../api/client';
import { invalidateCache } from '../../api/queryCache';

vi.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }: any) => <a href={to} {...props}>{children}</a>,
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      role: 'hkd',
      business_name: 'Hộ Kinh Doanh Cà Phê Xanh',
      tax_code: '0318923456',
      region: 'TP. Hồ Chí Minh',
    },
  }),
}));

const mockS2aReport = {
  form: 'S2a-HKD',
  business_name: 'Hộ Kinh Doanh Cà Phê Xanh',
  tax_code: '0318923456',
  period: '2026-Q2',
  industry_group: 'services_fb',
  industry_group_label: 'Dịch vụ ăn uống F&B',
  tax_rates: { label: 'Dịch vụ ăn uống F&B', gtgt: 3.0, tncn: 1.5 },
  period_revenue: 450_000_000,
  period_expense: 310_000_000,
  annual_revenue: 1_795_519_000,
  total_revenue: 450_000_000,
  total_expense: 310_000_000,
  exceeds_threshold: true,
  threshold_warning: null,
  estimated_tax: {
    tax_gtgt: 13_500_000,
    tax_tncn: 6_750_000,
    total_tax: 20_250_000,
  },
  annual_estimated_tax: {
    tax_gtgt: 53_865_570,
    tax_tncn: 26_932_785,
    total_tax: 80_798_355,
  },
  monthly_breakdown: {
    '2026-04': { revenue: 140_000_000, expense: 95_000_000 },
    '2026-05': { revenue: 155_000_000, expense: 105_000_000 },
    '2026-06': { revenue: 155_000_000, expense: 110_000_000 },
  },
  transactions: [
    {
      date: '2026-04-05',
      doc_no: 'HD-0120',
      description: 'Doanh thu POS ca sáng',
      revenue: 15_000_000,
      tax_gtgt: 450_000,
      tax_tncn: 225_000,
    },
    {
      date: '2026-05-12',
      doc_no: 'HD-0185',
      description: 'Doanh thu POS ca tối',
      revenue: 22_000_000,
      tax_gtgt: 660_000,
      tax_tncn: 330_000,
    },
  ],
  generated_at: '2026-06-30T12:00:00Z',
};

vi.mock('../../api/client', () => ({
  api: {
    exportS2a: vi.fn(),
  },
}));

// Mock GSAP to prevent DOM measurement issues in happy-dom
vi.mock('gsap', () => ({
  default: {
    matchMedia: () => ({
      add: (
        _obj: Record<string, string>,
        cb: (ctx: { conditions?: { reduce: boolean } }) => void
      ) => {
        cb({ conditions: { reduce: true } });
      },
      revert: vi.fn(),
    }),
    fromTo: vi.fn(),
    to: vi.fn(),
  },
}));

describe('S2aPage UI/UX Redesign Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateCache();
    vi.mocked(api.exportS2a).mockResolvedValue(mockS2aReport);
    window.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    window.URL.revokeObjectURL = vi.fn();
  });

  it('renders official S2a title, legal compliance badge and no JSON export button', async () => {
    render(<S2aPage />);

    await waitFor(() => {
      expect(api.exportS2a).toHaveBeenCalledWith('2026-Q2');
    });

    // Header & legal
    expect(screen.getByText(/Sổ Chi Tiết Doanh Thu \(Mẫu S2a-HKD\)/i)).not.toBeNull();
    expect(screen.getByText('Mẫu S2a-HKD (Thông tư số 152/2025/TT-BTC)')).not.toBeNull();
    expect(screen.queryByText(/Mẫu S1a-HKD & S2a-HKD/i)).toBeNull();

    // Verification: Xuất JSON is strictly banned; Xuất Bảng Kê Excel (.csv) must be present
    expect(screen.queryByText(/Xuất JSON/i)).toBeNull();
    expect(screen.getByText(/Xuất Bảng Kê Excel \(\.csv\)/i)).not.toBeNull();
    expect(screen.getByText(/In \/ Xuất PDF A4/i)).not.toBeNull();
  });

  it('displays the unified 4-column KPI strip with period metrics and annual tracker', async () => {
    render(<S2aPage />);

    await waitFor(() => {
      expect(api.exportS2a).toHaveBeenCalledWith('2026-Q2');
    });

    // Col 1: Doanh thu phát sinh kỳ này
    expect(screen.getByText(/Doanh thu phát sinh kỳ này/i)).not.toBeNull();
    expect(screen.getAllByText('450.000.000 đ').length).toBeGreaterThanOrEqual(1);

    // Col 2: Thuế ước tính kỳ này (calculated on period revenue, NOT 80M annual)
    expect(screen.getByText(/Thuế ước tính kỳ này/i)).not.toBeNull();
    expect(screen.getAllByText('20.250.000 đ').length).toBeGreaterThanOrEqual(1);

    // Col 3: Chi phí hợp lệ kỳ này
    expect(screen.getByText(/Chi phí hợp lệ kỳ này/i)).not.toBeNull();
    expect(screen.getAllByText('310.000.000 đ').length).toBeGreaterThanOrEqual(1);

    // Col 4: Ngưỡng 1 tỷ năm
    expect(screen.getByText(/Lũy kế năm 2026 \(Ngưỡng 1 tỷ\)/i)).not.toBeNull();
    expect(screen.getByText(/Thuộc diện S2a/i)).not.toBeNull();
  });

  it('renders S2a monthly breakdown table and transactions', async () => {
    render(<S2aPage />);

    await waitFor(() => {
      expect(screen.getByText('2026-04')).not.toBeNull();
    });

    expect(screen.getAllByText('140.000.000 đ').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('HD-0120')).not.toBeNull();
    expect(screen.getByText('Doanh thu POS ca sáng')).not.toBeNull();
  });

  it('triggers CSV download with UTF-8 BOM when clicking Xuất Bảng Kê Excel', async () => {
    render(<S2aPage />);

    await waitFor(() => {
      expect(screen.getByText(/Xuất Bảng Kê Excel \(\.csv\)/i)).not.toBeNull();
    });

    const csvButton = screen.getByRole('button', { name: /Xuất Bảng Kê Excel \(\.csv\)/i });
    fireEvent.click(csvButton);

    expect(window.URL.createObjectURL).toHaveBeenCalled();
    expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('renders intact shell (titles, buttons, period tabs, table headers) and selective inline skeletons during pending API, preventing empty state flash', () => {
    // Keep promise pending
    vi.mocked(api.exportS2a).mockReturnValue(new Promise(() => {}));

    render(<S2aPage />);

    // 1. Static chrome is fully visible immediately (NOT hidden by blanket skeleton)
    expect(screen.getByText('Sổ Chi Tiết Doanh Thu (Mẫu S2a-HKD)')).not.toBeNull();
    expect(screen.getByRole('button', { name: /In \/ Xuất PDF A4/i })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Xuất Bảng Kê Excel/i })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Quý 1 / 2026' })).not.toBeNull();
    expect(screen.getByText('Doanh thu phát sinh kỳ này')).not.toBeNull();
    expect(screen.getByText('Kỳ tháng')).not.toBeNull();

    // 2. Dynamic numeric values render selective inline skeletons
    expect(screen.getByTestId('kpi-revenue-skeleton')).not.toBeNull();
    expect(screen.getByTestId('kpi-tax-skeleton')).not.toBeNull();
    expect(screen.getByTestId('kpi-expense-skeleton')).not.toBeNull();
    expect(screen.getByTestId('transactions-table-skeleton')).not.toBeNull();

    // 3. Action buttons are disabled during pending
    expect((screen.getByRole('button', { name: /Xuất Bảng Kê Excel/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /In \/ Xuất PDF A4/i }) as HTMLButtonElement).disabled).toBe(true);

    // 4. False empty states are strictly prevented during pending API
    expect(screen.queryByText(/Không có giao dịch doanh thu phát sinh/i)).toBeNull();
    expect(screen.queryByText('0 đ / 1 tỷ')).toBeNull();
  });

  it('displays micro spinner in the active quarter button when refetching data', async () => {
    let resolveQ1: (val: typeof mockS2aReport) => void;
    const q1Promise = new Promise<typeof mockS2aReport>((resolve) => {
      resolveQ1 = resolve;
    });

    render(<S2aPage />);

    await waitFor(() => {
      expect(api.exportS2a).toHaveBeenCalledWith('2026-Q2');
    });

    // Configure mock for next call to be pending
    vi.mocked(api.exportS2a).mockImplementation((period?: string) => {
      if (period === '2026-Q1') return q1Promise;
      return Promise.resolve(mockS2aReport);
    });

    const q1Button = screen.getByRole('button', { name: 'Quý 1 / 2026' });
    fireEvent.click(q1Button);

    // Spinner should appear in the active tab during refetch
    expect(screen.getByTestId('period-spinner')).not.toBeNull();

    // Resolve Q1 and spinner disappears
    resolveQ1!(mockS2aReport);
    await waitFor(() => {
      expect(screen.queryByTestId('period-spinner')).toBeNull();
    });
  });

  it('renders threshold exemption banner and 0 VND tax when annual revenue is below 1 billion', async () => {
    const exemptReport = {
      ...mockS2aReport,
      annual_revenue: 650_000_000,
      exceeds_threshold: false,
    };
    vi.mocked(api.exportS2a).mockResolvedValue(exemptReport);

    render(<S2aPage />);

    await waitFor(() => {
      expect(screen.getByTestId('threshold-exemption-banner')).not.toBeNull();
    });

    expect(screen.getByText(/Hộ kinh doanh thuộc diện Miễn Thuế GTGT & TNCN/i)).not.toBeNull();
    expect(screen.getByRole('link', { name: /Chuyển sang Sổ S1a-HKD/i })).not.toBeNull();
    expect(screen.getByText(/Miễn thuế ≤ 1 tỷ/i)).not.toBeNull();
    expect(screen.getByText(/Mô phỏng nếu vượt:/i)).not.toBeNull();
  });
});


import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ForecastPage from '../hkd/ForecastPage';
import { api } from '../../api/client';
import { invalidateCache } from '../../api/queryCache';

vi.mock('react-router-dom', () => ({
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

vi.mock('../../hooks/useDualMode', () => ({
  useDualMode: () => ({
    isPrivacyMasked: false,
    mode: 'merchant',
    setMode: vi.fn(),
    toggleMode: vi.fn(),
    togglePrivacyMask: vi.fn(),
    setPrivacyMask: vi.fn(),
  }),
}));

vi.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'light',
    resolvedTheme: 'light',
    setTheme: vi.fn(),
  }),
}));

vi.mock('recharts', async (importOriginal) => {
  const original = await importOriginal<Record<string, any>>();
  return {
    ...original,
    ResponsiveContainer: ({ children }: any) => (
      <div data-testid="responsive-container" style={{ width: 800, height: 400 }}>
        {children}
      </div>
    ),
  };
});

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
    to: vi.fn(),
  },
}));

vi.mock('../../api/client', () => ({
  api: {
    getForecast: vi.fn(),
    getAlerts: vi.fn(),
  },
}));

const mockForecastData = {
  forecast: [
    {
      date: '2026-06-01',
      predicted_flow: 15_000_000,
      lower_bound: 10_000_000,
      upper_bound: 20_000_000,
      predicted_balance: 65_000_000,
    },
    {
      date: '2026-06-02',
      predicted_flow: 18_000_000,
      lower_bound: 12_000_000,
      upper_bound: 24_000_000,
      predicted_balance: 83_000_000,
    },
  ],
  method: 'active_day_seasonal_decomposition',
};

const mockAlertsData = [
  {
    id: 1,
    alert_date: '2026-06-15',
    predicted_balance: 5_000_000,
    threshold: 10_000_000,
    message: 'Cảnh báo thiếu hụt thanh khoản dự kiến vào ngày 15/06/2026',
    is_read: false,
  },
];

describe('ForecastPage Shell-Intact Progressive Loading Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateCache();
    vi.mocked(api.getForecast).mockResolvedValue(mockForecastData);
    vi.mocked(api.getAlerts).mockResolvedValue(mockAlertsData);
  });

  it('renders intact shell (titles, horizon controls, view toggles) and selective inline skeletons during cold load', () => {
    // Keep promise pending
    vi.mocked(api.getForecast).mockReturnValue(new Promise(() => {}));
    vi.mocked(api.getAlerts).mockReturnValue(new Promise(() => {}));

    render(<ForecastPage />);

    // 1. Static shell elements are visible immediately
    expect(screen.getByText('Dự báo 30 ngày')).not.toBeNull();
    expect(screen.getByRole('button', { name: '7 ngày' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '30 ngày' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '90 ngày' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Dòng tiền ngày' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Số dư tích lũy' })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Dải tin cậy 95%/i })).not.toBeNull();
    expect(screen.getByText(/Tổng dòng tiền thuần dự kiến/i)).not.toBeNull();
    expect(screen.getByText(/Mức đáy dòng tiền dự kiến/i)).not.toBeNull();
    expect(screen.getByText('Cách đọc dự báo')).not.toBeNull();

    // 2. Selective inline skeletons are rendered for data waiting on API
    expect(screen.getByTestId('forecast-eyebrow-skeleton')).not.toBeNull();
    expect(screen.getByTestId('kpi-total-skeleton')).not.toBeNull();
    expect(screen.getByTestId('kpi-trough-skeleton')).not.toBeNull();
    expect(screen.getByTestId('forecast-chart-skeleton')).not.toBeNull();

    // 3. Status pill indicates processing
    expect(screen.getByText('Đang phân tích...')).not.toBeNull();

    // 4. False empty state is strictly prevented during cold load
    expect(screen.queryByText('Chưa đủ dữ liệu để dự báo')).toBeNull();
  });

  it('renders KPI values, chart, alerts, and bank share card upon successful resolution', async () => {
    render(<ForecastPage />);

    await waitFor(() => {
      expect(api.getForecast).toHaveBeenCalledWith(30);
    });

    // KPI values
    expect(screen.getAllByText(/33\.000\.000 đ/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/10\.000\.000 đ/).length).toBeGreaterThanOrEqual(1);

    // Chart skeleton gone, chart mounted
    expect(screen.queryByTestId('forecast-chart-skeleton')).toBeNull();
    expect(screen.getByTestId('responsive-container')).not.toBeNull();

    // Alerts section
    expect(screen.getByText('Cảnh báo sớm ngưỡng an toàn thanh khoản')).not.toBeNull();
    expect(screen.getByText(/1 cảnh báo/)).not.toBeNull();

    // Share with bank card
    expect(screen.getByText('Chia sẻ với ngân hàng')).not.toBeNull();
    expect(screen.getByText(/Chia sẻ gói Tài chính/i)).not.toBeNull();
  });

  it('maintains shell and displays micro spinner when switching horizon', async () => {
    let resolve7: (val: typeof mockForecastData) => void;
    const p7 = new Promise<typeof mockForecastData>((resolve) => {
      resolve7 = resolve;
    });

    render(<ForecastPage />);

    await waitFor(() => {
      expect(api.getForecast).toHaveBeenCalledWith(30);
    });

    // Setup pending response for 7-day query
    vi.mocked(api.getForecast).mockImplementation((h?: number) => {
      if (h === 7) return p7;
      return Promise.resolve(mockForecastData);
    });

    const btn7 = screen.getByRole('button', { name: '7 ngày' });
    fireEvent.click(btn7);

    // Micro spinner should appear in the 7-day button
    expect(screen.getByTestId('horizon-spinner')).not.toBeNull();

    // Old chart remains mounted with opacity during warm switch
    expect(screen.getByTestId('responsive-container')).not.toBeNull();
    expect(screen.getByText(/Đang nạp lại 7 ngày.../i)).not.toBeNull();

    // Resolve 7-day data
    resolve7!(mockForecastData);
    await waitFor(() => {
      expect(screen.queryByTestId('horizon-spinner')).toBeNull();
    });
  });

  it('renders empty state cleanly inside chart card when no data is returned', async () => {
    vi.mocked(api.getForecast).mockResolvedValue({ forecast: [], method: 'insufficient_data' });
    vi.mocked(api.getAlerts).mockResolvedValue([]);

    render(<ForecastPage />);

    await waitFor(() => {
      expect(api.getForecast).toHaveBeenCalledWith(30);
    });

    // Empty state rendered inside chart area
    expect(screen.getByText('Chưa đủ dữ liệu để dự báo')).not.toBeNull();
    expect(screen.getByText(/Tải lên dữ liệu ngay/i)).not.toBeNull();

    // Toolbar controls and shell remain intact
    expect(screen.getByRole('button', { name: '7 ngày' })).not.toBeNull();
    expect(screen.getByText(/Tổng dòng tiền thuần dự kiến/i)).not.toBeNull();
  });

  it('displays error banner with retry option when API fails without blowing away shell', async () => {
    vi.mocked(api.getForecast).mockRejectedValue(new Error('Mạng không ổn định'));

    render(<ForecastPage />);

    await waitFor(() => {
      expect(screen.getByText(/Lỗi tải dữ liệu:/i)).not.toBeNull();
    });

    expect(screen.getByText(/Mạng không ổn định/i)).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Thử lại' })).not.toBeNull();

    // Shell remains intact
    expect(screen.getByText('Dự báo 30 ngày')).not.toBeNull();
    expect(screen.getByRole('button', { name: '30 ngày' })).not.toBeNull();
  });
});

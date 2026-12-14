import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import TrustPage from '../hkd/TrustPage';
import { api, type TrustData, type TriangulationMatrixData } from '../../api/client';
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
    fromTo: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock('../../api/client', () => ({
  api: {
    getTrust: vi.fn(),
    getTriangulationMatrix: vi.fn(),
  },
}));

const mockTrustDataStandard: TrustData = {
  score: 85,
  transaction_count: 420,
  anomaly_count: 0,
  bank_grade_eligible: true,
  has_data: true,
  tier_breakdown: [
    { tier: 1, pct: 35, amount: 150_000_000, label: 'Dữ liệu ngân hàng liên kết API (Tier 1A)', sources: ['VCB_API'] },
    { tier: 2, pct: 45, amount: 200_000_000, label: 'Dữ liệu HĐĐT XML & POS (Tier 1B / 2)', sources: ['HDDT_XML'] },
    { tier: 3, pct: 20, amount: 80_000_000, label: 'Dữ liệu sao kê CSV chủ hộ tải lên (Tier 3)', sources: ['CSV_UPLOAD'] },
  ],
};

const mockTriangulationData = {
  reconciled_volume_pct: 94,
  reconciliation_match_pct: 94,
  pos_sales: 320_000_000,
  bank_inflow: 350_000_000,
  tax_invoices: 310_000_000,
  benford_status: 'NORMAL',
  retail_audit: {
    tsr: {
      status: 'NORMAL',
      median: 85_000,
      q1: 45_000,
      q3: 150_000,
      outlier_rate: 1.2,
      iqr: 105_000,
      lower_bound: 0,
      upper_bound: 300_000,
      outlier_count: 2,
      sample_size: 150,
    },
    transfer_split: {
      status: 'HEALTHY',
      digital_transfer_pct: 82,
      bank_reconciled_pct: 95,
      cash_pct: 18,
    },
    retail_risk_score: 92,
  },
  batch_reconciliation: {
    matched_batches_count: 28,
    daily_batches_count: 30,
    batch_reconciled_pct: 93.3,
    batch_reconciled_volume: 300_000_000,
    tolerance_fee_pct: 1.5,
    window_days: 3,
    batches: [],
  },
} as unknown as TriangulationMatrixData;

describe('TrustPage - Shell-Intact Progressive Loading & Dynamic Segment Rounding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateCache();
  });

  it('maintains intact shell (header, 4 KPI labels, 3 pillars) during cold load with inline skeletons', () => {
    // API returns pending promise to simulate cold load
    vi.mocked(api.getTrust).mockImplementation(() => new Promise(() => {}));
    vi.mocked(api.getTriangulationMatrix).mockImplementation(() => new Promise(() => {}));

    const { container } = render(<TrustPage />);

    // 1. Page Header & Provenance badge must be visible immediately
    expect(screen.getByText('Độ tin cậy dữ liệu')).not.toBeNull();
    expect(screen.getByText('Toàn vẹn chuỗi băm SHA-256')).not.toBeNull();

    // 2. All 4 Double-Bezel KPI titles must exist on DOM (no blanket skeleton unmounting them)
    expect(screen.getByText('Điểm Tin Cậy Dữ Liệu')).not.toBeNull();
    expect(screen.getByText('Chuẩn hồ sơ tiếp nhận của ngân hàng')).not.toBeNull();
    expect(screen.getByText('Giao Dịch Đã Xác Minh')).not.toBeNull();
    expect(screen.getByText('Cảnh Báo Bất Thường')).not.toBeNull();

    // 3. Provenance Tier Breakdown shell must be mounted
    expect(screen.getByText('Phân bổ tỷ trọng theo cấp nguồn gốc dữ liệu')).not.toBeNull();
    expect(screen.getByText('Tier 1')).not.toBeNull();
    expect(screen.getAllByText('Tier 2').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Tier 3')).not.toBeNull();

    // 4. CrossReferenceMatrix shell (Header & 3 Source Pillars) must be mounted
    expect(screen.getByText('Đối soát tam giác: POS, Ngân hàng và Hóa đơn điện tử')).not.toBeNull();
    expect(screen.getByText('Nguồn [A]: POS / TMĐT')).not.toBeNull();
    expect(screen.getByText('Nguồn [B]: Ngân Hàng (Mỏ Neo)')).not.toBeNull();
    expect(screen.getByText('Nguồn [C]: Hóa Đơn TCT')).not.toBeNull();

    // 5. Root has aria-busy="true"
    const root = container.querySelector('[aria-busy="true"]');
    expect(root).not.toBeNull();
  });

  it('renders complete trust score, verified %, and matrix data once loaded', async () => {
    vi.mocked(api.getTrust).mockResolvedValue(mockTrustDataStandard);
    vi.mocked(api.getTriangulationMatrix).mockResolvedValue(mockTriangulationData);

    render(<TrustPage />);

    await waitFor(() => {
      expect(screen.getByText(/85\/100/)).not.toBeNull();
    });

    expect(screen.getByText('Đủ điều kiện')).not.toBeNull();
    expect(screen.getByText(/420/)).not.toBeNull();
    expect(screen.getByText(/Nguồn khách quan \(Cấp 1 \+ 2\): 80%/)).not.toBeNull();
    expect(screen.getByText(/Khớp SHA-256: 94%/)).not.toBeNull();
    expect(screen.getByText('Dải Giá Đơn Hàng (TSR)')).not.toBeNull();
    expect(screen.getByText('Gom Lô POS & Sàn T+1')).not.toBeNull();
    expect(screen.getByText('Kênh Chuyển Khoản QR')).not.toBeNull();
    expect(screen.getByText('Kiểm Toán Toàn Vẹn Benford')).not.toBeNull();
  });

  it('correctly assigns rounded-l-full to Tier 2 when Tier 1A = 0% (Fixes square corner defect)', async () => {
    const dataTier1Zero: TrustData = {
      score: 72,
      transaction_count: 150,
      anomaly_count: 0,
      bank_grade_eligible: true,
      has_data: true,
      tier_breakdown: [
        { tier: 1, pct: 0, amount: 0, label: 'Dữ liệu ngân hàng liên kết API', sources: [] },
        { tier: 2, pct: 70, amount: 140_000_000, label: 'Dữ liệu HĐĐT XML & POS', sources: [] },
        { tier: 3, pct: 30, amount: 60_000_000, label: 'Dữ liệu sao kê CSV chủ hộ tải lên', sources: [] },
      ],
    };

    vi.mocked(api.getTrust).mockResolvedValue(dataTier1Zero);
    vi.mocked(api.getTriangulationMatrix).mockResolvedValue(mockTriangulationData);

    const { container } = render(<TrustPage />);

    await waitFor(() => {
      expect(screen.getByText(/72\/100/)).not.toBeNull();
    });

    const segments = container.querySelectorAll('.trust-tier-seg');
    expect(segments.length).toBe(2);

    // Segment 1 (Tier 2, blue) MUST have rounded-l-full because it is the first visible segment
    expect(segments[0].className).toContain('rounded-l-full');
    expect(segments[0].className).toContain('bg-blue-600');

    // Segment 2 (Tier 3, slate) MUST have rounded-r-full because it is the last visible segment
    expect(segments[1].className).toContain('rounded-r-full');
    expect(segments[1].className).toContain('bg-slate-400');
  });

  it('correctly assigns rounded-full when only a single tier exists', async () => {
    const dataSingleTier: TrustData = {
      score: 65,
      transaction_count: 90,
      anomaly_count: 0,
      bank_grade_eligible: false,
      has_data: true,
      tier_breakdown: [
        { tier: 1, pct: 0, amount: 0, label: 'Tier 1', sources: [] },
        { tier: 2, pct: 100, amount: 90_000_000, label: 'Tier 2', sources: [] },
        { tier: 3, pct: 0, amount: 0, label: 'Tier 3', sources: [] },
      ],
    };

    vi.mocked(api.getTrust).mockResolvedValue(dataSingleTier);
    vi.mocked(api.getTriangulationMatrix).mockResolvedValue(mockTriangulationData);

    const { container } = render(<TrustPage />);

    await waitFor(() => {
      expect(screen.getByText(/65\/100/)).not.toBeNull();
    });

    const segments = container.querySelectorAll('.trust-tier-seg');
    expect(segments.length).toBe(1);
    expect(segments[0].className).toContain('rounded-full');
  });

  it('renders clean empty state with upload action when has_data is false', async () => {
    vi.mocked(api.getTrust).mockResolvedValue({ has_data: false });
    vi.mocked(api.getTriangulationMatrix).mockResolvedValue(mockTriangulationData);

    render(<TrustPage />);

    await waitFor(() => {
      expect(screen.getByText('Chưa có dữ liệu độ tin cậy')).not.toBeNull();
    });
    expect(screen.getByText('Tải lên dữ liệu ngay')).not.toBeNull();
  });
});

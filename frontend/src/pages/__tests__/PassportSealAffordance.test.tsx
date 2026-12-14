import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PassportPage from '../hkd/PassportPage';
import { api } from '../../api/client';
import TrustBadge from '../../components/trust/TrustBadge';
import { clearAllCache } from '../../api/queryCache';

vi.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }: any) => <a href={to} {...props}>{children}</a>,
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      username: 'hkd_demo',
      role: 'hkd',
      full_name: 'Nguyễn Văn A',
      business_name: 'Hộ KD Cà Phê Xanh',
      tax_code: '0312345678',
      industry: 'Dịch vụ ăn uống & F&B',
    },
  }),
}));

vi.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'light',
    resolvedTheme: 'light',
    setTheme: vi.fn(),
  }),
}));

vi.mock('../../components/passport/LoanScenarioChips', () => ({
  default: () => <div data-testid="loan-scenario-chips">Mock LoanScenarioChips</div>,
}));

vi.mock('../../components/passport/PassportScoreBreakdown', () => ({
  INDICATOR_KEYS: ['cash_flow', 'tax_compliance', 'repayment_history', 'asset_base', 'business_longevity'],
  default: () => <div data-testid="score-breakdown">Mock Breakdown</div>,
}));

vi.mock('../../components/passport/RepaymentStressTestPanel', () => ({
  default: () => <div data-testid="stress-test-panel">Mock Stress Panel</div>,
}));

vi.mock('../../components/ui/MaskableAmount', () => ({
  default: ({ amount }: any) => <span>{amount} đ</span>,
}));

vi.mock('../../components/passport/PassportPrintCertificate', () => ({
  default: () => <div data-testid="print-certificate">Mock Certificate</div>,
}));

vi.mock('../../api/client', () => ({
  api: {
    getLatestPassport: vi.fn(),
    getRepaymentEstimate: vi.fn(),
    getStressTestV3: vi.fn(),
    getHealth: vi.fn(),
    getTrust: vi.fn(),
    getPerMetricTrust: vi.fn(),
    getMetricAuditTrail: vi.fn(),
    generatePassport: vi.fn(),
  },
}));

const mockPassportData = {
  id: 1,
  passport_code: 'BL-PASSPORT-2026-TEST',
  financial_health_score: 78.5,
  trust_score: 82.0,
  tax_readiness_score: 85.0,
  safe_credit_limit: 150_000_000,
  repayment_capacity: 15_000_000,
  created_at: '2026-09-25T08:00:00.000Z',
  cash_flow_summary: {
    total_revenue: 500_000_000,
    total_expense: 350_000_000,
    net_cash_flow: 150_000_000,
    transaction_count: 1250,
  },
  indicators: {
    cash_flow: { score: 80, reason_codes: [] },
  },
};

const mockAuditTrailData = {
  metricKey: 'financial_health_score',
  metricName: 'Sức Khỏe Tài Chính (FHS)',
  formattedValue: '78.5 điểm',
  tier: '1A' as const,
  trustScore: 82.0,
  sourcesBreakdown: [
    {
      sourceName: 'Sao kê ngân hàng',
      tier: '1A' as const,
      amount: 300_000_000,
      percentage: 60,
      documentRef: 'BANK-STMT-2026',
      verifiedBy: 'Open Banking API',
    },
    {
      sourceName: 'Hóa đơn eTax',
      tier: '1B' as const,
      amount: 200_000_000,
      percentage: 40,
      documentRef: 'ETAX-DOC-2026',
      verifiedBy: 'Tổng cục Thuế',
    },
  ],
  ingestionTimestamp: '2026-09-25T08:00:00.000Z',
  sessionId: 'SES-TEST',
  sha256Hash: 'a1b2c3d4',
  merkleRootHash: 'f0e1d2c3',
  treeSize: 12,
  merkleAlgorithm: 'RFC6962-SHA256',
  digitalSignatureStatus: 'valid',
  rulesExecuted: [
    { ruleId: 'RULE-1', ruleName: 'Rule 1', description: 'Desc', status: 'passed' as const, details: 'OK', timestamp: '2026-09-25' },
  ],
  formula: {
    expression: 'Formula',
    components: [],
    penaltiesApplied: [],
    finalScore: 78.5,
  },
};

describe('PassportPage Clean Design & Anti-Slop Affordance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAllCache();
    (api.getLatestPassport as any).mockResolvedValue(mockPassportData);
    (api.getRepaymentEstimate as any).mockResolvedValue({
      safe_credit_limit_12m: 150_000_000,
      monthly_repayment_capacity: 15_000_000,
    });
    (api.getStressTestV3 as any).mockResolvedValue({});
    (api.getHealth as any).mockResolvedValue({ score: 78.5 });
    (api.getTrust as any).mockResolvedValue({ score: 82.0, transaction_count: 1250, tier_breakdown: [] });
    (api.getPerMetricTrust as any).mockResolvedValue({
      overall_trust_tier: 'Tier 1A',
      overall_trust_score: 82.0,
      metrics: {
        financial_health_score: { tier: '1A', score: 82.0 },
        trust_score: { tier: '1A', score: 82.0 },
        tax_readiness: { tier: '1B', score: 85.0 },
        repayment_capacity: { tier: '1A', score: 82.0 },
      },
    });
    (api.getMetricAuditTrail as any).mockResolvedValue(mockAuditTrailData);
  });

  it('hiển thị khối Mã Hộ Chiếu Niêm Phong RFC 6962 trang trọng tại Document Header, nhấp vào mở con dấu Hộ Chiếu', async () => {
    render(<PassportPage />);

    await waitFor(() => {
      expect(screen.getByText('BL-PASSPORT-2026-TEST')).not.toBeNull();
    });

    const sealHeaderBtn = screen.getByRole('button', { name: /Con dấu niêm phong số RFC 6962/i });
    expect(sealHeaderBtn).not.toBeNull();

    // Click khối con dấu niêm phong mở modal cấp Hộ Chiếu
    fireEvent.click(sealHeaderBtn);

    await waitFor(() => {
      expect(api.getMetricAuditTrail).toHaveBeenCalledWith('financial_health_score');
      expect(screen.getByText('Chứng Nhận Niêm Phong Dữ Liệu Số Hộ Chiếu')).not.toBeNull();
    });
  });

  it('triệt tiêu hoàn toàn nút bấm lặp lại trên 4 thẻ chỉ số, hiển thị TrustBadge tinh gọn theo mỏ neo', async () => {
    render(<PassportPage />);

    await waitFor(() => {
      expect(screen.getByText('BL-PASSPORT-2026-TEST')).not.toBeNull();
    });

    // Chỉ có các TrustBadge tương tác, không có nút clone thừa thãi
    const trustBadges = screen.getAllByRole('button', { name: /Nhấp để xem con dấu niêm phong dữ liệu/i });
    expect(trustBadges.length).toBeGreaterThanOrEqual(4);

    // Click TrustBadge của chỉ số thứ 2 (Độ tin cậy dữ liệu)
    fireEvent.click(trustBadges[1]);

    await waitFor(() => {
      expect(api.getMetricAuditTrail).toHaveBeenCalledWith('trust_score');
      expect(screen.getByText('Bảo Chứng Mỏ Neo: Độ Tin Cậy Dữ Liệu')).not.toBeNull();
    });
  });

  it('khối Nguyên Lý Mỏ Neo Dữ Liệu là Callout tri thức thanh thoát, không spam nút CTA', async () => {
    render(<PassportPage />);

    await waitFor(() => {
      expect(screen.getByText(/Nguyên Lý Mỏ Neo Dữ Liệu/i)).not.toBeNull();
    });

    // CẤM nút CTA thừa trong Callout kiến thức
    const ctaBtn = screen.queryByRole('button', { name: /Kiểm tra con dấu niêm phong/i });
    expect(ctaBtn).toBeNull();
  });

  it('TrustBadge hỗ trợ showActionHint và actionLabel rõ nghĩa', () => {
    const handleClick = vi.fn();
    const { rerender } = render(
      <TrustBadge
        tier="1A"
        score={90}
        metricKey="test_metric"
        metricName="Test Metric"
        showActionHint={true}
        onClick={handleClick}
      />
    );

    expect(screen.getByText(/Xem →/i)).not.toBeNull();

    rerender(
      <TrustBadge
        tier="1A"
        score={90}
        metricKey="test_metric"
        metricName="Test Metric"
        actionLabel="Chi tiết mỏ neo"
        onClick={handleClick}
      />
    );

    expect(screen.getByText('Chi tiết mỏ neo')).not.toBeNull();
  });

  it('áp dụng dải màu cảnh báo động chuẩn xác theo điểm số và chống vỡ chữ trong thẻ chỉ số', async () => {
    // Giả lập hồ sơ có điểm FHS thấp 30.2 (Hạng D Watchlist) và mạch ngắt kích hoạt
    (api.getLatestPassport as any).mockResolvedValue({
      ...mockPassportData,
      financial_health_score: 30.2,
      safe_credit_limit: 0,
      repayment_capacity: 0,
    });
    (api.getRepaymentEstimate as any).mockResolvedValue({
      safe_credit_limit_12m: 0,
      monthly_repayment_capacity: 0,
    });
    (api.getHealth as any).mockResolvedValue({ score: 30.2 });
    (api.getPerMetricTrust as any).mockResolvedValue({
      overall_trust_tier: 'Tier 1B',
      overall_trust_score: 30.2,
      metrics: {
        financial_health_score: { tier: '1B', score: 30.2 },
        trust_score: { tier: '1B', score: 82.0 },
        tax_readiness: { tier: '3', score: 55.0 },
        repayment_capacity: { tier: '1B', score: 0 },
      },
    });

    const { container } = render(<PassportPage />);

    await waitFor(() => {
      expect(screen.getByText('30/100')).not.toBeNull();
    });

    // Thẻ chỉ số FHS 30.2 phải mang tone Rose cảnh báo, không được dùng tone xanh ngọc
    const fhsBadge = container.querySelector('[data-metric-key="financial_health_score"]');
    expect(fhsBadge).not.toBeNull();
    expect(fhsBadge?.className).toContain('text-rose-800');
    expect(fhsBadge?.className).toContain('whitespace-nowrap');
    expect(fhsBadge?.className).not.toContain('text-emerald-900');

    // Thẻ Hạn Mức 0 đ (Khóa do rủi ro) phải mang tone Rose cảnh báo
    const repaymentBadge = container.querySelector('[data-metric-key="repayment_capacity"]');
    expect(repaymentBadge).not.toBeNull();
    expect(repaymentBadge?.className).toContain('text-rose-800');
    expect(repaymentBadge?.className).toContain('whitespace-nowrap');
    expect(repaymentBadge?.className).not.toContain('text-emerald-900');
  });
});

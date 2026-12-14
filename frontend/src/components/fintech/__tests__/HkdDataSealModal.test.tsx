import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import HkdDataSealModal from '../HkdDataSealModal';
import type { MetricAuditTrailData } from '../../../types';

const mockAuditData: MetricAuditTrailData = {
  metricKey: 'financial_health_score',
  metricName: 'Sức Khỏe Tài Chính (FHS)',
  formattedValue: '88.5 điểm',
  tier: '1A',
  trustScore: 88.5,
  sourcesBreakdown: [
    {
      sourceName: 'Sao kê ngân hàng',
      tier: '1A',
      amount: 180_000_000,
      percentage: 60,
      documentRef: 'BANK-STMT-2026',
      verifiedBy: 'Open Banking API',
    },
    {
      sourceName: 'Hóa đơn eTax',
      tier: '1B',
      amount: 120_000_000,
      percentage: 40,
      documentRef: 'ETAX-DOC-2026',
      verifiedBy: 'Tổng cục Thuế',
    },
  ],
  ingestionTimestamp: '2026-09-25T08:00:00.000Z',
  sessionId: 'SES-HKD-2026-09-25',
  sha256Hash: 'a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890',
  merkleRootHash: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  treeSize: 32,
  merkleAlgorithm: 'RFC6962-SHA256',
  digitalSignatureStatus: 'valid',
  rulesExecuted: [
    {
      ruleId: 'RULE-ANC-01',
      ruleName: 'Mỏ neo ngân hàng',
      description: 'Dòng tiền khớp sao kê',
      status: 'passed',
      details: 'Khớp 100%',
      timestamp: '2026-09-25T08:00:00.000Z',
    },
    {
      ruleId: 'RULE-ANC-02',
      ruleName: 'Mỏ neo eTax',
      description: 'Doanh thu khớp hóa đơn CQT',
      status: 'passed',
      details: 'Khớp 98%',
      timestamp: '2026-09-25T08:00:00.000Z',
    },
  ],
  formula: {
    expression: 'FHS = 0.35 * Rev + 0.25 * Net + 0.20 * Repay + 0.20 * Trust',
    components: [
      { name: 'Doanh thu', weight: 0.35, score: 90 },
      { name: 'Dòng tiền', weight: 0.25, score: 85 },
      { name: 'Trả nợ', weight: 0.2, score: 85 },
      { name: 'Độ tin cậy', weight: 0.2, score: 90 },
    ],
    penaltiesApplied: [],
    finalScore: 88.5,
  },
};

describe('HkdDataSealModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('không render gì khi isOpen === false', () => {
    const { container } = render(
      <HkdDataSealModal isOpen={false} onClose={vi.fn()} data={mockAuditData} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('render con dấu niêm phong số và 3 cột trụ thực tế khi isOpen === true', () => {
    render(<HkdDataSealModal isOpen={true} onClose={vi.fn()} data={mockAuditData} />);

    expect(screen.getByText('Chứng Nhận Niêm Phong Dữ Liệu Số')).not.toBeNull();
    expect(screen.getByText('#BL-PASSPORT-2026')).not.toBeNull();
    expect(screen.getByText('ĐÃ KHÓA SỔ CÁI MẬT MÃ')).not.toBeNull();
    expect(screen.getByText('88.5')).not.toBeNull();

    // 3 pillars chuẩn nghiệp vụ
    expect(screen.getByText('Nguồn tiền mỏ neo')).not.toBeNull();
    expect(screen.getByText('100%')).not.toBeNull(); // 180M + 120M all Tier 1
    expect(screen.getByText('Đối soát 6 quy tắc')).not.toBeNull();
    expect(screen.getByText('2/2 quy tắc')).not.toBeNull();
    expect(screen.getByText('Sẵn sàng thẩm định')).not.toBeNull();
    expect(screen.getByText('Hồ sơ số hóa độc lập')).not.toBeNull();

    // Bảo chứng toàn vẹn thay cho chuỗi hex thô
    expect(screen.getByText('Cơ chế bảo chứng toàn vẹn:')).not.toBeNull();
    expect(screen.getByText('Sổ cái mỏ neo RFC 6962 & SHA-256')).not.toBeNull();

    // Statutory references
    expect(screen.getByText(/Luật Bảo vệ dữ liệu cá nhân số 91\/2025\/QH15/)).not.toBeNull();
  });

  it('gọi onClose khi nhấn nút Đóng hoặc phím Escape', () => {
    const onClose = vi.fn();
    render(<HkdDataSealModal isOpen={true} onClose={onClose} data={mockAuditData} />);

    const closeBtn = screen.getByRole('button', { name: 'Đóng' });
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('bảo toàn ranh giới nghiệp vụ (Zero Domain Bleed & Zero Tamper UI)', () => {
    const { container } = render(
      <HkdDataSealModal isOpen={true} onClose={vi.fn()} data={mockAuditData} />
    );

    const html = container.innerHTML;

    // CẤM hoàn toàn nút Thử nghiệm giả mạo / Tamper Test trên UI
    expect(html).not.toContain('Tamper Test');
    expect(html).not.toContain('Thử nghiệm giả mạo');
    expect(html).not.toContain('isTamperedSimulation');

    // CẤM Dual-Persona switcher
    expect(html).not.toContain('Cán bộ Thẩm định (Kỹ thuật & Chứng cứ)');
    expect(html).not.toContain('Mở chế độ Ngân hàng');

    // CẤM các chi tiết hạ tầng nhị phân chuyên sâu
    expect(html).not.toContain('Prefix 0x00');
    expect(html).not.toContain('Prefix 0x01');
    expect(html).not.toContain('Sibling');
    expect(html).not.toContain('O(log N)');
    expect(html).not.toContain('O(log₂ N)');
  });

  it('áp dụng dải màu cảnh báo động chuẩn xác theo điểm số (Semantic Dynamic Severity Theming)', () => {
    // 1. Hồ sơ điểm thấp (30.2 - Hạng D, Rủi ro cao, thiếu mỏ neo)
    const lowScoreData: MetricAuditTrailData = {
      ...mockAuditData,
      trustScore: 30.2,
      tier: '3',
      sourcesBreakdown: [],
    };

    const { container: lowContainer, unmount } = render(
      <HkdDataSealModal isOpen={true} onClose={vi.fn()} data={lowScoreData} />
    );

    // Điểm thấp phải hiển thị sắc đỏ/rose cảnh báo, không được dùng màu xanh ngọc 'ổn giả tạo'
    expect(screen.getByText('30.2')).not.toBeNull();
    expect(screen.getByText('Dưới chuẩn khuyến nghị')).not.toBeNull();
    expect(screen.getByText('Chưa đạt chuẩn thẩm định')).not.toBeNull();
    expect(screen.getByText(/Mỏ neo cơ bản \(Cần kiểm soát rủi ro\)/)).not.toBeNull();
    expect(lowContainer.innerHTML).toContain('text-rose-600');
    expect(lowContainer.innerHTML).not.toContain('text-emerald-700 font-mono font-bold');

    unmount();

    // 2. Hồ sơ điểm trung bình (68.0 - Cần củng cố)
    const medScoreData: MetricAuditTrailData = {
      ...mockAuditData,
      trustScore: 68.0,
      tier: '2',
    };

    render(<HkdDataSealModal isOpen={true} onClose={vi.fn()} data={medScoreData} />);

    expect(screen.getByText('68.0')).not.toBeNull();
    expect(screen.getByText('Cần củng cố mỏ neo')).not.toBeNull();
    expect(screen.getByText('Cần bổ sung chứng từ')).not.toBeNull();
    expect(screen.getByText(/Độ tin cậy mỏ neo trung bình/)).not.toBeNull();
  });
});


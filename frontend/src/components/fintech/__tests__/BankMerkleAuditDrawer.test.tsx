import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BankMerkleAuditDrawer from '../BankMerkleAuditDrawer';
import { api } from '../../../api/client';
import type { MetricAuditTrailData } from '../../../types';

vi.mock('react-router-dom', () => ({
  Link: ({ children, to, className, ...props }: any) => (
    <a href={to} className={className} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('../../trust/CrossReferenceMatrix', () => ({
  default: ({ ownerId }: { ownerId?: number }) => (
    <div data-testid="cross-reference-matrix">Mock CrossReferenceMatrix for owner {ownerId}</div>
  ),
}));

vi.mock('../../../api/client', () => ({
  api: {
    getMetricAuditTrail: vi.fn(),
    getMerkleProof: vi.fn(),
    verifyMerkleProof: vi.fn(),
    getTriangulationMatrix: vi.fn(),
  },
}));

const mockAuditData: MetricAuditTrailData = {
  metricKey: 'financial_health_score',
  metricName: 'Sức Khỏe Tài Chính (FHS)',
  formattedValue: '85.0 điểm',
  tier: '1A',
  trustScore: 85.0,
  sourcesBreakdown: [
    {
      sourceName: 'Sao kê Vietcombank',
      tier: '1A',
      amount: 150_000_000,
      percentage: 60,
      documentRef: 'VCB-REF',
      verifiedBy: 'Open Banking',
    },
  ],
  ingestionTimestamp: '2026-09-25T08:00:00.000Z',
  sessionId: 'SES-BANK-001',
  sha256Hash: 'a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890',
  merkleRootHash: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  treeSize: 20,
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
  ],
  formula: {
    expression: 'FHS = 0.35 * Rev + 0.25 * Net + 0.20 * Repay + 0.20 * Trust',
    components: [
      { name: 'Doanh thu', weight: 0.35, score: 90 },
      { name: 'Dòng tiền ròng', weight: 0.25, score: 85 },
      { name: 'Khả năng trả nợ', weight: 0.2, score: 80 },
      { name: 'Độ tin cậy', weight: 0.2, score: 85 },
    ],
    penaltiesApplied: [],
    finalScore: 85.0,
  },
};

const mockProof = {
  metricId: 'financial_health_score',
  merkleRootHash: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  leafIndex: 0,
  leafHash: '11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff',
  transactionId: 101,
  proof: [
    { position: 'right' as const, hash: 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899' },
  ],
  treeSize: 20,
  proofLength: 1,
  algorithm: 'RFC6962-SHA256',
  verified: true,
};

const mockVerifyValid = {
  valid: true,
  computedRoot: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  expectedRoot: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  proofLength: 1,
  message: 'Bằng chứng Merkle Proof hợp lệ (RFC 6962)',
};

describe('BankMerkleAuditDrawer Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getMetricAuditTrail).mockResolvedValue(mockAuditData);
    vi.mocked(api.getMerkleProof).mockResolvedValue(mockProof);
    vi.mocked(api.verifyMerkleProof).mockResolvedValue(mockVerifyValid);
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
      configurable: true,
    });
  });

  it('không render gì khi isOpen === false', () => {
    const { container } = render(
      <BankMerkleAuditDrawer
        isOpen={false}
        onClose={vi.fn()}
        ownerId={101}
        consentAllowed={true}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('kích hoạt rào chắn Consent Denial Barrier khi consentAllowed === false', () => {
    render(
      <BankMerkleAuditDrawer
        isOpen={true}
        onClose={vi.fn()}
        ownerId={101}
        consentAllowed={false}
      />
    );

    // Barrier badge and title
    expect(screen.getByText('DỮ LIỆU ĐÃ ĐƯỢC BẢO VỆ')).not.toBeNull();
    expect(screen.getByText('Dữ liệu bị hạn chế theo quy định bảo vệ dữ liệu cá nhân')).not.toBeNull();

    // Legal citations
    expect(screen.getByText(/Điều 13 Khoản 3 Luật Các tổ chức tín dụng số 32\/2024\/QH15/)).not.toBeNull();
    expect(screen.getByText(/Luật Bảo vệ dữ liệu cá nhân số 91\/2025\/QH15/)).not.toBeNull();

    // Masked leaf hash
    expect(screen.getByText('••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••')).not.toBeNull();

    // Request consent CTA
    const requestLink = screen.getByRole('link', { name: /Gửi yêu cầu cấp quyền ủy quyền/ });
    expect(requestLink).not.toBeNull();
    expect(requestLink.getAttribute('href')).toBe('/bank/requests?profile=101');

    // Network request must be short-circuited
    expect(api.getMetricAuditTrail).not.toHaveBeenCalled();
    expect(api.getMerkleProof).not.toHaveBeenCalled();
  });

  it('kích hoạt rào chắn Consent Denial Barrier khi sharingStatus !== "ACTIVE"', () => {
    render(
      <BankMerkleAuditDrawer
        isOpen={true}
        onClose={vi.fn()}
        ownerId={101}
        consentAllowed={true}
        sharingStatus="REVOKED"
      />
    );

    expect(screen.getByText('DỮ LIỆU ĐÃ ĐƯỢC BẢO VỆ')).not.toBeNull();
    expect(api.getMetricAuditTrail).not.toHaveBeenCalled();
  });

  it('hiển thị đầy đủ bàn làm việc 4 tabs khi có ủy quyền hợp lệ (consentAllowed = true)', async () => {
    render(
      <BankMerkleAuditDrawer
        isOpen={true}
        onClose={vi.fn()}
        ownerId={101}
        consentAllowed={true}
        sharingStatus="ACTIVE"
      />
    );

    // 4 tab buttons
    expect(screen.getByRole('button', { name: /Cây Merkle RFC 6962 & O\(log N\)/ })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Đối soát Tam giác \(6 Quy tắc\)/ })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Ma trận 3 Nguồn & Bán lẻ/ })).not.toBeNull();
    expect(screen.getByRole('button', { name: /Công thức FHS & Minh bạch/ })).not.toBeNull();

    // Wait for proof and audit data
    await waitFor(() => {
      expect(screen.getByText(/Sơ Đồ Đường Dẫn Bằng Chứng/)).not.toBeNull();
      expect(screen.getByText('Nút Lá (Leaf #0)')).not.toBeNull();
    });

    // Complexity cards
    expect(screen.getByText(/O\(log₂ N\) = 1 phép băm/)).not.toBeNull();
    expect(screen.getByText('RFC 6962 (SHA-256)')).not.toBeNull();
  });

  it('thực hiện xác thực tính toàn vẹn khi nhấp nút trong Tab Merkle', async () => {
    render(
      <BankMerkleAuditDrawer
        isOpen={true}
        onClose={vi.fn()}
        ownerId={101}
        consentAllowed={true}
        sharingStatus="ACTIVE"
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Xác thực tính toàn vẹn/ })).not.toBeNull();
    });

    const verifyBtn = screen.getByRole('button', { name: /Xác thực tính toàn vẹn/ });
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(api.verifyMerkleProof).toHaveBeenCalled();
      expect(screen.getByText('XÁC THỰC THÀNH CÔNG: MÃ BĂM KHỚP MERKLE ROOT')).not.toBeNull();
    });
  });

  it('chuyển đổi qua lại giữa 4 tabs chuyên môn', async () => {
    render(
      <BankMerkleAuditDrawer
        isOpen={true}
        onClose={vi.fn()}
        ownerId={101}
        consentAllowed={true}
        sharingStatus="ACTIVE"
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Sơ Đồ Đường Dẫn Bằng Chứng/)).not.toBeNull();
    });

    // Switch to Tab 2: Rules
    fireEvent.click(screen.getByRole('button', { name: /Đối soát Tam giác \(6 Quy tắc\)/ }));
    await waitFor(() => {
      expect(screen.getByText('Mỏ neo ngân hàng')).not.toBeNull();
      expect(screen.getByText('ĐẠT CHUẨN')).not.toBeNull();
    });

    // Switch to Tab 3: Matrix
    fireEvent.click(screen.getByRole('button', { name: /Ma trận 3 Nguồn & Bán lẻ/ }));
    await waitFor(() => {
      expect(screen.getByTestId('cross-reference-matrix')).not.toBeNull();
    });

    // Switch to Tab 4: Formula
    fireEvent.click(screen.getByRole('button', { name: /Công thức FHS & Minh bạch/ }));
    await waitFor(() => {
      expect(screen.getByText(/FHS = 0.35 \* Rev \+ 0.25 \* Net/)).not.toBeNull();
      expect(screen.getByText('Doanh thu')).not.toBeNull();
    });
  });

  it('triệt tiêu 100% nút Tamper Test và Dual-Persona Switcher trên Drawer', async () => {
    const { container } = render(
      <BankMerkleAuditDrawer
        isOpen={true}
        onClose={vi.fn()}
        ownerId={101}
        consentAllowed={true}
        sharingStatus="ACTIVE"
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Sơ Đồ Đường Dẫn Bằng Chứng/)).not.toBeNull();
    });

    const html = container.innerHTML;

    // CẤM tuyệt đối nút Tamper Test / Thử nghiệm giả mạo
    expect(html).not.toContain('Tamper Test');
    expect(html).not.toContain('Thử nghiệm giả mạo');
    expect(html).not.toContain('isTamperedSimulation');
    expect(html).not.toContain('Đang giả lập lỗi');

    // CẤM persona switcher
    expect(html).not.toContain('Chủ Hộ Kinh Doanh (Trực quan & Minh bạch)');
  });

  it('gọi onClose khi nhấn nút Đóng hoặc Escape', () => {
    const onClose = vi.fn();
    render(
      <BankMerkleAuditDrawer
        isOpen={true}
        onClose={onClose}
        ownerId={101}
        consentAllowed={false}
      />
    );

    const closeBtn = screen.getAllByRole('button', { name: 'Đóng cửa sổ' })[0];
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within, act } from '@testing-library/react';
import ConsentPage from '../hkd/ConsentPage';
import { api } from '../../api/client';
import { invalidateCache } from '../../api/queryCache';
import { LEGAL_REFS } from '../../constants/legal';

vi.mock('react-router-dom', () => ({
  useSearchParams: () => [new URLSearchParams()],
  Link: ({ children, to, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('../../api/client', () => ({
  api: {
    listConsents: vi.fn(),
    consentPartners: vi.fn(),
    shareConsent: vi.fn(),
    revokeConsent: vi.fn(),
  },
}));

const mockPartners = [
  { id: 1, name: 'BIDV - Ngân hàng TMCP Đầu tư và Phát triển VN', type: 'bank', contact_email: 'bidv@bank.vn' },
  { id: 2, name: 'Vietcombank - Ngân hàng TMCP Ngoại thương VN', type: 'bank', contact_email: 'vcb@bank.vn' },
  { id: 99, name: 'Chi cục Thuế Khu vực Q1-Q3', type: 'tax', contact_email: 'cqt-q1q3@gdt.gov.vn' },
];

const mockConsents = [
  {
    id: 101,
    recipient_id: 1,
    bank_org_id: 1,
    bank_org_name: 'BIDV Chi nhánh Hà Nội',
    bank_org_code: 'BIDV',
    shared_fields: { passport: true, health_score: true, cash_flow: true },
    status: 'ACTIVE',
    created_at: '2026-08-01T08:00:00Z',
    expires_at: '2026-10-30T08:00:00Z',
    feedback_count: 1,
    feedback_items: [
      { id: 1, bank_org_name: 'BIDV', message: 'Hồ sơ đạt điều kiện gói vay 300 triệu.', status: 'REVIEWED', created_at: '2026-08-05T10:00:00Z' },
    ],
    audit_hash: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
  },
  {
    id: 102,
    recipient_id: 99,
    bank_org_id: null,
    bank_org_name: 'Chi cục Thuế Khu vực Q1-Q3',
    bank_org_code: null,
    recipient_email: 'cqt-q1q3@gdt.gov.vn',
    shared_fields: { s1a: true, s2a: true, tax_readiness: true },
    status: 'ACTIVE',
    created_at: '2026-08-10T09:00:00Z',
    expires_at: '2026-09-20T09:00:00Z', // within 14 days
    feedback_count: 0,
    feedback_items: [],
  },
  {
    id: 103,
    recipient_id: 2,
    bank_org_id: 2,
    bank_org_name: 'Vietcombank SGD',
    bank_org_code: 'VCB',
    shared_fields: { passport: true },
    status: 'EXPIRED',
    created_at: '2026-01-01T08:00:00Z',
    expires_at: '2026-04-01T08:00:00Z',
  },
  {
    id: 104,
    recipient_id: 1,
    bank_org_id: 1,
    bank_org_name: 'BIDV Chi nhánh Cầu Giấy',
    bank_org_code: 'BIDV',
    shared_fields: { passport: true },
    status: 'REVOKED',
    created_at: '2026-02-01T08:00:00Z',
    expires_at: '2026-05-01T08:00:00Z',
  },
];

describe('ConsentPage Component Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateCache('consents');
    invalidateCache('consent-partners');
    (api.listConsents as any).mockResolvedValue(mockConsents);
    (api.consentPartners as any).mockResolvedValue(mockPartners);
    (api.shareConsent as any).mockResolvedValue({ success: true, updated: false, bank_org_name: 'BIDV' });
    (api.revokeConsent as any).mockResolvedValue({ success: true });
    // Mock navigator.clipboard
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
      configurable: true,
    });
  });

  it('1. Renders legal eyebrow and PageHeader correctly', async () => {
    render(<ConsentPage />);

    expect(screen.getByText('Chia sẻ dữ liệu')).not.toBeNull();
    expect(
      screen.getByText(new RegExp(LEGAL_REFS.DATA_PROTECTION, 'i'))
    ).not.toBeNull();
    await waitFor(() => {
      expect(api.listConsents).toHaveBeenCalled();
    });
  });

  it('2. Renders 4 KPI summary cards with accurate metrics', async () => {
    render(<ConsentPage />);

    await waitFor(() => {
      expect(screen.getByText('Tổng số ủy quyền')).not.toBeNull();
    });

    // Total: 4 (appears in KPI card and Tab badge)
    expect(screen.getAllByText('4').length).toBeGreaterThanOrEqual(1);
    // Active: 2 (BIDV Chi nhánh Hà Nội, Chi cục Thuế)
    expect(screen.getAllByText('Đang hiệu lực').length).toBeGreaterThanOrEqual(1);
    // Sắp hết hạn (14 ngày)
    expect(screen.getByText('Sắp hết hạn')).not.toBeNull();
    // Đã thu hồi / Hết hạn: 2 (EXPIRED + REVOKED)
    expect(screen.getByText('Đã thu hồi / Hết hạn')).not.toBeNull();
  });

  it('3. Auto-fills Finance Bank Preset when a bank is selected', async () => {
    render(<ConsentPage />);

    await waitFor(() => {
      expect(screen.getByText(/BIDV - Ngân hàng TMCP/i)).not.toBeNull();
    });

    const bidvBtn = screen.getByText(/BIDV - Ngân hàng TMCP/i).closest('button');
    expect(bidvBtn).not.toBeNull();
    await act(async () => {
      fireEvent.click(bidvBtn!);
    });

    // Should check passport
    const passportCheckbox = screen.getByLabelText(/Hộ chiếu tín dụng/i) as HTMLInputElement;
    expect(passportCheckbox.checked).toBe(true);
  });

  it('4. Auto-fills Least Privilege Preset and shows notice when Tax Authority is selected', async () => {
    render(<ConsentPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Chi cục Thuế Khu vực/i).length).toBeGreaterThan(0);
    });

    // Pick the partner button from the builder (not the table)
    const taxButtons = screen.getAllByText(/Chi cục Thuế Khu vực/i);
    const taxBtn = taxButtons[0].closest('button');
    expect(taxBtn).not.toBeNull();
    await act(async () => {
      fireEvent.click(taxBtn!);
    });

    // Should display Least Privilege banner
    await waitFor(() => {
      expect(screen.getByText(/Nguyên tắc thu thập tối thiểu/i)).not.toBeNull();
    });

    // Passport checkbox should NOT be checked for Tax Authority
    const passportCheckbox = screen.getByLabelText(/Hộ chiếu tín dụng/i) as HTMLInputElement;
    expect(passportCheckbox.checked).toBe(false);

    // S1a, S2a, tax_readiness should be checked
    const s1aCheckbox = screen.getByLabelText(/Sổ kế toán S1a-HKD/i) as HTMLInputElement;
    const s2aCheckbox = screen.getByLabelText(/Sổ kế toán S2a-HKD/i) as HTMLInputElement;
    const taxReadinessCheckbox = screen.getByLabelText(/Sẵn sàng quyết toán thuế/i) as HTMLInputElement;

    expect(s1aCheckbox.checked).toBe(true);
    expect(s2aCheckbox.checked).toBe(true);
    expect(taxReadinessCheckbox.checked).toBe(true);
  });

  it('5. Filters consents list via status tabs with counts', async () => {
    render(<ConsentPage />);

    await waitFor(() => {
      expect(screen.getByRole('table')).not.toBeNull();
    });
    const table = screen.getByRole('table');
    expect(within(table).getByText('BIDV Chi nhánh Hà Nội')).not.toBeNull();

    // Click on 'Đang hiệu lực' tab
    const activeTab = screen.getByRole('tab', { name: /Đang hiệu lực/i });
    fireEvent.click(activeTab);

    expect(within(table).getByText('BIDV Chi nhánh Hà Nội')).not.toBeNull();
    expect(within(table).getByText('Chi cục Thuế Khu vực Q1-Q3')).not.toBeNull();
    expect(within(table).queryByText('Vietcombank SGD')).toBeNull();

    // Click on 'Hết hạn' tab
    const expiredTab = screen.getByRole('tab', { name: /Hết hạn/i });
    fireEvent.click(expiredTab);

    expect(within(table).getByText('Vietcombank SGD')).not.toBeNull();
    expect(within(table).queryByText('BIDV Chi nhánh Hà Nội')).toBeNull();
  });

  it('6. Searches consents by partner name or reference ID', async () => {
    render(<ConsentPage />);

    await waitFor(() => {
      expect(screen.getByRole('table')).not.toBeNull();
    });
    const table = screen.getByRole('table');
    expect(within(table).getByText('BIDV Chi nhánh Hà Nội')).not.toBeNull();

    const searchInput = screen.getByPlaceholderText(/Tìm ngân hàng, CQT, mã ủy quyền/i);
    fireEvent.change(searchInput, { target: { value: 'Vietcombank' } });

    expect(within(table).getByText('Vietcombank SGD')).not.toBeNull();
    expect(within(table).queryByText('BIDV Chi nhánh Hà Nội')).toBeNull();
    expect(within(table).queryByText('Chi cục Thuế Khu vực Q1-Q3')).toBeNull();
  });

  it('7. Expands row to view SHA-256 audit proof hash and copies it', async () => {
    render(<ConsentPage />);

    await waitFor(() => {
      expect(screen.getByRole('table')).not.toBeNull();
    });

    // Click expand button on first consent
    const expandButtons = screen.getAllByLabelText(/Mở rộng chi tiết/i);
    fireEvent.click(expandButtons[0]);

    // Should reveal SHA-256 hash
    await waitFor(() => {
      expect(screen.getByText(/Audit Trail Proof/i)).not.toBeNull();
      expect(screen.getByText(/sha256:/i)).not.toBeNull();
    });

    // Click copy button
    const copyBtn = screen.getByRole('button', { name: /Sao chép băm/i });
    fireEvent.click(copyBtn);

    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByText('Đã chép!')).not.toBeNull();
    });
  });

  it('8. Opens instant revocation modal with loan impact warning and supports Escape to close', async () => {
    render(<ConsentPage />);

    await waitFor(() => {
      expect(screen.getByRole('table')).not.toBeNull();
    });

    // Find revoke button
    const revokeBtn = screen.getByLabelText(/Thu hồi quyền truy cập của BIDV Chi nhánh Hà Nội/i);
    fireEvent.click(revokeBtn);

    // Modal should be open
    expect(screen.getByRole('heading', { name: /Thu Hồi Quyền Truy Cập\?/i })).not.toBeNull();
    expect(screen.getByText(/tạm ngưng quá trình xét duyệt/i)).not.toBeNull();
    expect(screen.getByText('GIỮ KẾT NỐI VAY VỐN')).not.toBeNull();

    // Press Escape to cancel
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /Thu Hồi Quyền Truy Cập\?/i })).toBeNull();
    });

    // Open again and confirm
    fireEvent.click(revokeBtn);
    const confirmBtn = screen.getByRole('button', { name: /XÁC NHẬN THU HỒI/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(api.revokeConsent).toHaveBeenCalledWith(101);
    });
  });
});

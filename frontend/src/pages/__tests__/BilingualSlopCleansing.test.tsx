import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import BankPricingPage from '../bank/BankPricingPage';
import BankRequestsPage from '../bank/BankRequestsPage';
import BankHandlePage from '../bank/BankHandlePage';
import { BankPassportPanel } from '../bank/BankSharedFinanceViews';
import ConsentPage from '../hkd/ConsentPage';
import UploadPage from '../hkd/UploadPage';
import HkdInboxPage from '../hkd/HkdInboxPage';
import StressTestView from '../../components/fintech/StressTestView';
import { api } from '../../api/client';
import { clearCache } from '../../api/queryCache';

// Mock API Client
vi.mock('../../api/client', () => ({
  api: {
    bankBilling: vi.fn(),
    bankProfiles: vi.fn(),
    bankProfile: vi.fn(),
    bankDataRequests: vi.fn(),
    bankExport: vi.fn(),
    listConsents: vi.fn(),
    consentPartners: vi.fn(),
    getDocuments: vi.fn(),
    uploadFile: vi.fn(),
    previewUpload: vi.fn(),
    hkdInbox: vi.fn(),
    hkdRespondInbox: vi.fn(),
  },
}));

vi.mock('../../hooks/useBankOrg', () => ({
  useBankOrg: () => ({
    activeOrg: { id: 1, name: 'VietinBank Chi nhánh 1', code: 'VIETIN' },
    loading: false,
    error: '',
  }),
}));

vi.mock('../../contexts/BankOrgContext', async () => {
  const React = await import('react');
  const mockVal = {
    activeOrg: { id: 1, name: 'VietinBank Chi nhánh 1', code: 'VIETIN' },
    orgs: [{ id: 1, name: 'VietinBank Chi nhánh 1', code: 'VIETIN' }],
    setActiveOrgId: vi.fn(),
    loading: false,
    error: '',
    reloadOrgs: vi.fn(),
  };
  return {
    BankOrgContext: React.createContext(mockVal),
    useBankOrg: () => mockVal,
    BankOrgProvider: ({ children }: any) => <div>{children}</div>,
  };
});

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 101, email: 'officer@bank.vn', name: 'Cán bộ Tín dụng', role: 'bank' },
    token: 'test-token',
  }),
}));

vi.mock('../../contexts/DualModeContext', () => ({
  useDualMode: () => ({
    isPrivacyMasked: false,
    mode: 'bank',
    setMode: vi.fn(),
    toggleMode: vi.fn(),
    togglePrivacyMask: vi.fn(),
  }),
  DualModeProvider: ({ children }: any) => <>{children}</>,
}));

vi.mock('../../hooks/useDualMode', () => ({
  useDualMode: () => ({
    isPrivacyMasked: false,
    mode: 'bank',
    setMode: vi.fn(),
    toggleMode: vi.fn(),
    togglePrivacyMask: vi.fn(),
  }),
}));

vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    fromTo: vi.fn(),
    to: vi.fn(),
    set: vi.fn(),
    matchMedia: () => ({
      add: (_obj: unknown, cb: (ctx: { conditions?: { reduce: boolean } }) => void) => {
        cb({ conditions: { reduce: true } });
      },
      revert: vi.fn(),
    }),
  },
}));

describe('Milestone R4: Bilingual Slop Cleansing Across Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCache();
  });

  describe('1. BankPricingPage Pure Vietnamese Cleansing', () => {
    it('renders pure Vietnamese title, banner, table, and eliminates "Billing" & "Breakdown"', async () => {
      vi.mocked(api.bankBilling).mockResolvedValue({
        unit_price_vnd: 200000,
        used_count: 5,
        total_cost_vnd: 1000000,
        breakdown: [{ month: '2026-08', uses: 5, cost_vnd: 1000000 }],
        history: [],
      });

      await act(async () => {
        render(
          <MemoryRouter>
            <BankPricingPage />
          </MemoryRouter>
        );
      });

      // Positive assertions: Pure Vietnamese replacements
      expect(screen.getByRole('heading', { level: 1, name: /Biểu Phí & Gói Giải Pháp/i })).not.toBeNull();
      expect(screen.getByText('Biểu phí theo lượt trích xuất dữ liệu.')).not.toBeNull();
      expect(screen.getByText('Thu phí theo lượt trích xuất')).not.toBeNull();
      expect(screen.getByText('Biểu phí hiện tại')).not.toBeNull();
      expect(screen.getByText('Chi phí tích lũy')).not.toBeNull();
      expect(screen.getByText('Bảng kê chi tiết theo thời gian')).not.toBeNull();

      // Negative assertions: Zero English slop on UI
      expect(screen.queryByText(/Billing pay-per-extraction/i)).toBeNull();
      expect(screen.queryByText(/Breakdown theo thời gian/i)).toBeNull();
      expect(screen.queryByText(/Breakdown sẽ xuất hiện/i)).toBeNull();
    });
  });

  describe('2. BankRequestsPage Pure Vietnamese Cleansing', () => {
    it('renders pure Vietnamese titleAccent, showcase banner, and eliminates "Work queue"', async () => {
      vi.mocked(api.bankProfiles).mockResolvedValue([]);
      vi.mocked(api.bankDataRequests).mockResolvedValue([]);

      await act(async () => {
        render(
          <MemoryRouter>
            <BankRequestsPage />
          </MemoryRouter>
        );
      });

      // Positive assertions
      expect(screen.getByText('Hàng đợi xử lý hồ sơ tín dụng.')).not.toBeNull();
      expect(screen.getByText('Hàng đợi yêu cầu')).not.toBeNull();
      expect(screen.getByText(/Hàng đợi xử lý hồ sơ tín dụng \(/i)).not.toBeNull();

      // Negative assertions: Zero "Work queue" on UI
      expect(screen.queryByText(/Work queue thẩm định/i)).toBeNull();
      expect(screen.queryByText(/Work queue yêu cầu/i)).toBeNull();
      expect(screen.queryByText(/^Work queue/i)).toBeNull();
    });
  });

  describe('3. BankHandlePage Pure Vietnamese Cleansing', () => {
    it('renders pure Vietnamese titleAccent, empty state, and eliminates "consent nội bộ"', async () => {
      vi.mocked(api.bankProfiles).mockResolvedValue([]);

      await act(async () => {
        render(
          <MemoryRouter>
            <BankHandlePage />
          </MemoryRouter>
        );
      });

      // Positive assertions
      expect(screen.getByText('Xử lý ủy quyền dữ liệu nội bộ.')).not.toBeNull();
      expect(screen.getByText('Cần ủy quyền dữ liệu còn hiệu lực trước khi trích xuất.')).not.toBeNull();

      // Negative assertions
      expect(screen.queryByText(/Xử lý consent nội bộ/i)).toBeNull();
      expect(screen.queryByText(/Cần consent còn hiệu lực/i)).toBeNull();
    });
  });

  describe('4. ConsentPage Pure Vietnamese Status & Presets', () => {
    it('renders "Đang hiệu lực" status and pure Vietnamese Least Privilege preset banner', async () => {
      vi.mocked(api.listConsents).mockResolvedValue([
        {
          id: 1,
          recipient_id: 1,
          bank_org_id: 1,
          bank_org_name: 'BIDV Chi nhánh Hà Nội',
          shared_fields: { passport: true },
          status: 'ACTIVE',
          created_at: '2026-08-01T08:00:00Z',
          expires_at: '2026-10-30T08:00:00Z',
        },
      ]);
      vi.mocked(api.consentPartners).mockResolvedValue([
        { id: 99, name: 'Chi cục Thuế Khu vực Q1-Q3', code: 'CQT_Q1Q3', type: 'tax', contact_email: 'tax@gdt.gov.vn' },
      ]);

      await act(async () => {
        render(
          <MemoryRouter>
            <ConsentPage />
          </MemoryRouter>
        );
      });

      // Positive assertions
      expect(screen.getAllByText('Đang hiệu lực').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByRole('tab', { name: /Đang hiệu lực/i })).not.toBeNull();

      // Negative assertions
      expect(screen.queryByText('Active')).toBeNull();
      expect(screen.queryByText('Đang hoạt động')).toBeNull();
    });
  });

  describe('5. UploadPage Pure Vietnamese Landmarks', () => {
    it('renders landmark label "Vùng tải lên chứng từ" and zero raw "Dropzones"', async () => {
      vi.mocked(api.getDocuments).mockResolvedValue([]);

      await act(async () => {
        render(
          <MemoryRouter>
            <UploadPage />
          </MemoryRouter>
        );
      });

      // Positive assertions
      expect(screen.getByText('Bạn muốn thêm dữ liệu từ đâu?')).not.toBeNull();
      expect(screen.getByText('Sao kê ngân hàng')).not.toBeNull();
      expect(screen.getByText('Hóa đơn điện tử')).not.toBeNull();
      expect(screen.getByRole('region', { name: 'Vùng tải lên chứng từ' })).not.toBeNull();

      // Negative assertions: Zero English "Dropzones" text on screen
      expect(screen.queryByText(/Dropzones/i)).toBeNull();
    });
  });

  describe('6. StressTest & Shared Views Vietnamese Standardization', () => {
    it('renders pure Vietnamese stress test section title in BankPassportPanel', () => {
      render(
        <MemoryRouter>
          <BankPassportPanel
            passport={{ passport_code: 'HKD-001' }}
            trust={null}
            stressTest={{
              baseline_revenue: 100000000,
              baseline_net_cash_flow: 30000000,
              monthly_debt_service: 5000000,
              scenarios: {
                '-10': {
                  key: '-10',
                  name: 'Sốc nhẹ (-10%)',
                  dropPct: -10,
                  stressedRevenue: 90000000,
                  monthlyRepaymentCapacity: 20000000,
                  dscr: 4.0,
                  cashBufferMonths: 12,
                  status: 'safe',
                  notes: 'Ổn định',
                  liquidityRunwayDays: 360,
                  creditAssessment: 'Đủ điều kiện',
                },
              },
            }}
          />
        </MemoryRouter>
      );

      expect(screen.getByText('Kiểm tra sức chịu tải dòng tiền (Stress Test)')).not.toBeNull();
      expect(screen.queryByText('Stress test dòng tiền')).toBeNull();
    });

    it('renders pure Vietnamese empty state in StressTestView', () => {
      render(<StressTestView baselineRevenue={0} baselineNetCashFlow={0} monthlyDebtService={0} scenarios={{}} />);
      expect(screen.getByText('Chưa có dữ liệu kiểm tra sức chịu tải dòng tiền (Stress Test) để hiển thị.')).not.toBeNull();
      expect(screen.queryByText('Chưa có dữ liệu stress test để hiển thị.')).toBeNull();
    });
  });

  describe('7. HkdInboxPage Pure Vietnamese PageHeader', () => {
    it('renders "Hộp thư thông báo" as PageHeader title instead of "Tin nhắn"', async () => {
      vi.mocked(api.hkdInbox).mockResolvedValue([]);

      await act(async () => {
        render(
          <MemoryRouter>
            <HkdInboxPage />
          </MemoryRouter>
        );
      });

      expect(screen.getByText('Hộp thư thông báo')).not.toBeNull();
      expect(screen.queryByText('Tin nhắn')).toBeNull();
    });
  });
});

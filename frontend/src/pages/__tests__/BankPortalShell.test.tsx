import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act, renderHook, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import BankProfilesPage from '../bank/BankProfilesPage';
import BankRiskPage from '../bank/BankRiskPage';
import BankRequestsPage from '../bank/BankRequestsPage';
import BankHandlePage from '../bank/BankHandlePage';
import BankPricingPage from '../bank/BankPricingPage';
import BankDashboardPage from '../bank/BankDashboardPage';
import BankProfileDetailPage from '../bank/BankProfileDetailPage';
import { useBankProfiles } from '../../hooks/useBankProfiles';
import { api } from '../../api/client';
import { clearCache, setCachedData } from '../../api/queryCache';

// Mock dependencies
vi.mock('../../api/client', () => ({
  api: {
    bankProfiles: vi.fn(),
    bankProfile: vi.fn(),
    bankExport: vi.fn(),
    bankBilling: vi.fn(),
    bankDataRequests: vi.fn(),
    updateBankProfileReview: vi.fn(),
    createBankDataRequest: vi.fn(),
    createBankExtraction: vi.fn(),
  },
}));

vi.mock('../../contexts/BankOrgContext', async () => {
  const React = await import('react');
  const mockVal = {
    activeOrg: { id: 1, name: 'VietinBank Chi nhánh 1', code: 'VIETIN' },
    orgs: [
      { id: 1, name: 'VietinBank Chi nhánh 1', code: 'VIETIN' },
      { id: 2, name: 'VietinBank Chi nhánh 2', code: 'VIETIN' },
    ],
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

vi.mock('../../hooks/useBankOrg', () => ({
  useBankOrg: () => ({
    activeOrg: { id: 1, name: 'VietinBank Chi nhánh 1', code: 'VIETIN' },
    orgs: [
      { id: 1, name: 'VietinBank Chi nhánh 1', code: 'VIETIN' },
      { id: 2, name: 'VietinBank Chi nhánh 2', code: 'VIETIN' },
    ],
    setActiveOrgId: vi.fn(),
    loading: false,
    error: '',
  }),
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 99, email: 'officer@bank.vn', name: 'Nguyễn Cán Bộ', role: 'bank' },
    token: 'test-token',
  }),
}));

vi.mock('../../hooks/useDualMode', () => ({
  useDualMode: () => ({
    isPrivacyMasked: false,
    mode: 'bank',
    setMode: vi.fn(),
    toggleMode: vi.fn(),
    togglePrivacyMask: vi.fn(),
    setPrivacyMask: vi.fn(),
  }),
}));

vi.mock('../../hooks/useRecentProfiles', () => ({
  useRecentProfiles: () => ({
    recentProfiles: [],
    addRecentProfile: vi.fn(),
    clearRecentProfiles: vi.fn(),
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

vi.mock('gsap/useGSAP', () => ({
  useGSAP: vi.fn(),
}));

describe('Bank Portal Shell-Intact Progressive Loading & Performance Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCache();
    // Default: all API calls remain pending
    (api.bankProfiles as any).mockImplementation(() => new Promise(() => {}));
    (api.bankProfile as any).mockImplementation(() => new Promise(() => {}));
    (api.bankExport as any).mockImplementation(() => new Promise(() => {}));
    (api.bankBilling as any).mockImplementation(() => new Promise(() => {}));
    (api.bankDataRequests as any).mockImplementation(() => new Promise(() => {}));
  });

  describe('Test 1 - Shell-Intact Across All 7 Pages (Frame 0 zero layout shift)', () => {
    it('1.1 BankProfilesPage mounts shell & 6-column thead instantly, tbody is busy pulse', () => {
      render(
        <MemoryRouter initialEntries={['/bank/profiles']}>
          <BankProfilesPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).not.toBeNull();
      expect(screen.getByText(/Tuân thủ/i)).not.toBeNull();
      expect(document.querySelector('.animate-pulse.rounded-xl.bg-slate-200.h-72')).toBeNull();

      const table = document.querySelector('table');
      expect(table).not.toBeNull();
      const headers = table?.querySelectorAll('thead th');
      expect(headers?.length).toBe(6);

      const tbody = table?.querySelector('tbody');
      expect(tbody).not.toBeNull();
      expect(tbody?.getAttribute('aria-busy')).toBe('true');
      const pulseRows = tbody?.querySelectorAll('tr.animate-pulse');
      expect(pulseRows?.length).toBe(5);
    });

    it('1.2 BankRiskPage mounts shell & 4-column thead instantly, tbody is busy pulse', () => {
      render(
        <MemoryRouter initialEntries={['/bank/risk']}>
          <BankRiskPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).not.toBeNull();
      expect(screen.getByText(/Tuân thủ/i)).not.toBeNull();

      const table = document.querySelector('table');
      expect(table).not.toBeNull();
      const headers = table?.querySelectorAll('thead th');
      expect(headers?.length).toBe(4);

      const tbody = table?.querySelector('tbody');
      expect(tbody).not.toBeNull();
      expect(tbody?.getAttribute('aria-busy')).toBe('true');
      const pulseRows = tbody?.querySelectorAll('tr.animate-pulse');
      expect(pulseRows?.length).toBe(4);
    });

    it('1.3 BankRequestsPage mounts 2-column layout and 5-column thead instantly', () => {
      render(
        <MemoryRouter initialEntries={['/bank/requests']}>
          <BankRequestsPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).not.toBeNull();
      expect(screen.getByText(/Tuân thủ/i)).not.toBeNull();

      const table = document.querySelector('table');
      expect(table).not.toBeNull();
      const headers = table?.querySelectorAll('thead th');
      expect(headers?.length).toBe(5);

      const tbody = table?.querySelector('tbody');
      expect(tbody).not.toBeNull();
      expect(tbody?.getAttribute('aria-busy')).toBe('true');
    });

    it('1.4 BankHandlePage mounts 3-step extraction UI with disabled dropdown', () => {
      render(
        <MemoryRouter initialEntries={['/bank/handle']}>
          <BankHandlePage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).not.toBeNull();
      expect(screen.getByText(/Tuân thủ/i)).not.toBeNull();

      const select = screen.getByRole('combobox') as HTMLSelectElement;
      expect(select).not.toBeNull();
      expect(select.disabled).toBe(true);
      expect(screen.getAllByText(/Đang tải danh sách hồ sơ.../i).length).toBeGreaterThanOrEqual(1);
    });

    it('1.5 BankPricingPage mounts KPI cards and both tables instantly', () => {
      render(
        <MemoryRouter initialEntries={['/bank/pricing']}>
          <BankPricingPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).not.toBeNull();
      expect(screen.getByText(/Tuân thủ/i)).not.toBeNull();

      const tables = document.querySelectorAll('table');
      expect(tables.length).toBeGreaterThanOrEqual(1);
      tables.forEach((table) => {
        const tbody = table.querySelector('tbody');
        expect(tbody?.getAttribute('aria-busy')).toBe('true');
      });
    });

    it('1.6 BankDashboardPage mounts stats, action banner, and 6-col thead instantly', () => {
      render(
        <MemoryRouter initialEntries={['/bank']}>
          <BankDashboardPage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).not.toBeNull();
      const table = document.querySelector('table');
      expect(table).not.toBeNull();
      const headers = table?.querySelectorAll('thead th');
      expect(headers?.length).toBe(6);

      const tbody = table?.querySelector('tbody');
      expect(tbody?.getAttribute('aria-busy')).toBe('true');
    });

    it('1.7 BankProfileDetailPage mounts hero, header, badge, and decision bar instantly', () => {
      render(
        <MemoryRouter initialEntries={['/bank/profiles/101']}>
          <Routes>
            <Route path="/bank/profiles/:id" element={<BankProfileDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText(/Cổng Thẩm Định Ngân Hàng/i)).not.toBeNull();
      expect(screen.getByText(/Tuân thủ/i)).not.toBeNull();
      // Generic BankSkeleton is absent
      expect(document.querySelector('.animate-pulse.rounded-xl.bg-slate-200.h-72')).toBeNull();
    });
  });

  describe('Test 2 - StickyDecisionBar Instant Mount', () => {
    it('renders StickyDecisionBar at Frame 0 when profile is null with disabled action buttons', () => {
      render(
        <MemoryRouter initialEntries={['/bank/profiles/102']}>
          <Routes>
            <Route path="/bank/profiles/:id" element={<BankProfileDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      const decisionBar = screen.getByRole('toolbar', { name: /Thanh quyết định thẩm định/i });
      expect(decisionBar).not.toBeNull();

      const approveBtn = within(decisionBar).getByRole('button', { name: /Phê duyệt/i }) as HTMLButtonElement;
      expect(approveBtn).not.toBeNull();
      expect(approveBtn.disabled).toBe(true);

      const rejectBtn = within(decisionBar).getByRole('button', { name: /Từ chối/i }) as HTMLButtonElement;
      expect(rejectBtn).not.toBeNull();
      expect(rejectBtn.disabled).toBe(true);
    });
  });

  describe('Test 3 - Anti Fake Locked Flash', () => {
    it('shows SlotFinancePanelSkeleton when Tier 1 profile is ready and Tier 2 export is pending (no LockedPanel)', async () => {
      const mockProfileData = {
        consent_id: 88,
        sharing_status: 'ACTIVE',
        bank_org_id: 1,
        bank_org_name: 'VietinBank',
        owner: {
          id: 103,
          name: 'Trần Văn Demo',
          business: 'Tiệm Bánh Demo',
          tax_code: '0102030405',
          industry: 'Bán lẻ thực phẩm',
          region: 'Vùng I',
        },
        shared_fields: {
          financial_health: true,
          cash_flow: true,
          passport: true,
        },
        passport: {
          passport_code: 'PASSPORT-88',
          financial_health_score: 82,
          trust_score: 90,
          safe_credit_limit: 500000000,
        },
        risk_alerts: [],
        review: {
          marked_missing_documents: false,
          approved_by_1: null,
          approved_by_2: null,
        },
      };

      (api.bankProfile as any).mockResolvedValue(mockProfileData);
      // Keep bankExport pending
      (api.bankExport as any).mockImplementation(() => new Promise(() => {}));

      render(
        <MemoryRouter initialEntries={['/bank/profiles/103']}>
          <Routes>
            <Route path="/bank/profiles/:id" element={<BankProfileDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      // Wait for Tier 1 to load
      expect(await screen.findByRole('heading', { level: 1, name: /Tiệm Bánh Demo/i })).not.toBeNull();

      // Tier 2 is still pending: SlotFinancePanelSkeleton must be present
      const skeletonPulse = document.querySelector('[aria-busy="true"]');
      expect(skeletonPulse).not.toBeNull();

      // Fake Locked message must NOT appear
      expect(screen.queryByText(/Hộ kinh doanh chưa chia sẻ module Tài chính/i)).toBeNull();
    });
  });

  describe('Test 4 - Race Condition Immunity in useBankProfiles', () => {
    it('discards outdated responses when switching bank branches rapidly', async () => {
      let resolveOrg1: (val: any) => void = () => {};
      let resolveOrg2: (val: any) => void = () => {};
      let callCount = 0;

      (api.bankProfiles as any).mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return new Promise((resolve) => {
            resolveOrg1 = resolve;
          });
        }
        if (callCount === 2) {
          return new Promise((resolve) => {
            resolveOrg2 = resolve;
          });
        }
        return Promise.resolve([]);
      });

      const { result, rerender } = renderHook(
        ({ orgId }) => useBankProfiles(orgId),
        { initialProps: { orgId: 1 } }
      );

      // Rapidly switch activeOrgId from 1 to 2
      rerender({ orgId: 2 });

      // Org 2 resolves first
      await act(async () => {
        resolveOrg2([
          {
            owner: { id: 201, name: 'Chi nhánh 2 Hộ A' },
            consent_id: 1,
            sharing_status: 'ACTIVE',
            shared_fields: {},
            review: {},
          },
        ]);
      });

      expect(result.current.profiles.length).toBe(1);
      expect(result.current.profiles[0].owner.name).toBe('Chi nhánh 2 Hộ A');

      // Org 1 finishes late: its response must be discarded!
      await act(async () => {
        resolveOrg1([
          {
            owner: { id: 101, name: 'Chi nhánh 1 Hộ B (STALE)' },
            consent_id: 2,
            sharing_status: 'ACTIVE',
            shared_fields: {},
            review: {},
          },
        ]);
      });

      // Must remain Org 2 data, NOT overwritten by Org 1 stale data
      expect(result.current.profiles.length).toBe(1);
      expect(result.current.profiles[0].owner.name).toBe('Chi nhánh 2 Hộ A');
    });

    it('4.2 does NOT trigger refetch when orgLoading changes while activeOrgId remains the same', async () => {
      let callCount = 0;
      (api.bankProfiles as any).mockImplementation(() => {
        callCount++;
        return Promise.resolve([
          {
            owner: { id: 101, name: 'Hộ A' },
            consent_id: 1,
            sharing_status: 'ACTIVE',
            shared_fields: {},
            review: {},
          },
        ]);
      });

      let renderResult: any;
      await act(async () => {
        renderResult = renderHook(
          ({ orgId, orgLoading }) => useBankProfiles(orgId, { orgLoading }),
          { initialProps: { orgId: 1, orgLoading: true } }
        );
      });

      expect(callCount).toBe(1);

      // Org context finishes loading orgs: orgLoading transitions from true -> false
      await act(async () => {
        renderResult.rerender({ orgId: 1, orgLoading: false });
      });

      // Must NOT re-trigger fetch
      expect(callCount).toBe(1);
    });
  });

  describe('Test 5 - Partial Warm Cache Anti-Flash in BankRequestsPage', () => {
    it('shows SlotTableRowsSkeleton in work queue table when profiles are cached but requests are pending', () => {
      // Pre-seed bank-profiles in cache
      setCachedData('bank-profiles:1', [
        {
          owner: { id: 101, name: 'Hộ A' },
          consent_id: 1,
          sharing_status: 'ACTIVE',
          shared_fields: {},
          review: {},
        },
      ]);
      // bank-requests remains pending (not cached)

      render(
        <MemoryRouter initialEntries={['/bank/requests']}>
          <BankRequestsPage />
        </MemoryRouter>
      );

      // Must NOT show EmptyPanel ("Không có yêu cầu phù hợp")
      expect(screen.queryByText(/Không có yêu cầu phù hợp/i)).toBeNull();

      // Work queue table must mount with aria-busy="true"
      const table = document.querySelector('table');
      expect(table).not.toBeNull();
      const tbody = table?.querySelector('tbody');
      expect(tbody?.getAttribute('aria-busy')).toBe('true');
      const pulseRows = tbody?.querySelectorAll('tr.animate-pulse');
      expect(pulseRows?.length).toBe(3);
    });
  });

  describe('Test 6 - BankProfileDetailPage Risk Route Frame 0 Structure', () => {
    it('mounts RiskPage shell and 4-column skeleton table when accessing /bank/risk/:id', () => {
      render(
        <MemoryRouter initialEntries={['/bank/risk/105']}>
          <Routes>
            <Route path="/bank/risk/:id" element={<BankProfileDetailPage />} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText(/Phân tích rủi ro chi tiết/i)).not.toBeNull();
      const table = document.querySelector('table');
      expect(table).not.toBeNull();
      const headers = table?.querySelectorAll('thead th');
      expect(headers?.length).toBe(4);

      const tbody = table?.querySelector('tbody');
      expect(tbody?.getAttribute('aria-busy')).toBe('true');
      const pulseRows = tbody?.querySelectorAll('tr.animate-pulse');
      expect(pulseRows?.length).toBe(3);
    });
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FintechScoreMeter from '../../components/fintech/FintechScoreMeter';
import TaxStatsPage from '../tax/TaxStatsPage';
import TaxAnonymousPage from '../tax/TaxAnonymousPage';
import TaxDashboardPage from '../tax/TaxDashboardPage';
import TaxReportsPage from '../tax/TaxReportsPage';
import TaxCompliancePage from '../tax/TaxCompliancePage';
import { api } from '../../api/client';
import { clearCache } from '../../api/queryCache';

vi.mock('../../api/client', () => ({
  api: {
    taxDashboard: vi.fn(),
    taxReports: vi.fn(),
    taxAnonymousReport: vi.fn(),
    taxCompliance: vi.fn(),
  },
}));

describe('Empirical Verification: Tax Portal Normalization to Warm Amber / Imperial Ochre', () => {
  beforeEach(() => {
    clearCache();
    vi.clearAllMocks();
  });

  describe('FintechScoreMeter variant mapping', () => {
    it('variant="tax" renders warm amber / imperial ochre for tier-1, tier-2, tier-3 and zero teal', () => {
      // Tier 1 (Score >= 80)
      const { container: c1 } = render(
        <FintechScoreMeter label="Sẵn sàng thuế T1" value={85} variant="tax" />
      );
      const fill1 = c1.querySelector('[role="meter"] span');
      expect(fill1?.className).toContain('bg-amber-600');
      expect(c1.innerHTML).toContain('text-amber-800');
      expect(c1.innerHTML).not.toContain('teal');
      expect(c1.innerHTML).not.toContain('blue');

      // Tier 2 (Score 65-79)
      const { container: c2 } = render(
        <FintechScoreMeter label="Sẵn sàng thuế T2" value={72} variant="tax" />
      );
      const fill2 = c2.querySelector('[role="meter"] span');
      expect(fill2?.className).toContain('bg-amber-500');
      expect(c2.innerHTML).toContain('text-amber-700');
      expect(c2.innerHTML).not.toContain('teal');
      expect(c2.innerHTML).not.toContain('blue');

      // Tier 3 (Score 50-64)
      const { container: c3 } = render(
        <FintechScoreMeter label="Sẵn sàng thuế T3" value={55} variant="tax" />
      );
      const fill3 = c3.querySelector('[role="meter"] span');
      expect(fill3?.className).toContain('bg-amber-400');
      expect(c3.innerHTML).toContain('text-amber-600');
      expect(c3.innerHTML).not.toContain('teal');
      expect(c3.innerHTML).not.toContain('blue');
    });

    it('variant="bank" maps tier-2 to portal-primary and portal-text without teal', () => {
      const { container } = render(
        <FintechScoreMeter label="Điểm tín dụng" value={72} variant="bank" />
      );
      const fill = container.querySelector('[role="meter"] span');
      expect(fill?.className).toContain('bg-portal-primary');
      expect(container.innerHTML).toContain('text-portal-text');
      expect(container.innerHTML).not.toContain('teal');
    });

    it('default/hkd variant uses emerald without any teal leakage', () => {
      const { container } = render(
        <FintechScoreMeter label="Điểm HKD" value={72} variant="hkd" />
      );
      const fill = container.querySelector('[role="meter"] span');
      expect(fill?.className).toContain('bg-emerald-500');
      expect(container.innerHTML).toContain('text-emerald-600');
      expect(container.innerHTML).not.toContain('teal');
    });
  });

  describe('TaxStatsPage normalization', () => {
    it('renders amber tone distribution and stat cards with zero teal or raw blue', async () => {
      vi.mocked(api.taxDashboard).mockResolvedValue({
        total_transactions: 1250,
        anomaly_count: 2,
        by_region: { 'Hà Nội': 45, 'TP.HCM': 60 },
        by_industry: { 'Bán lẻ': 80, 'Dịch vụ': 25 },
      });

      let container: HTMLElement;
      await act(async () => {
        const res = render(
          <MemoryRouter>
            <TaxStatsPage />
          </MemoryRouter>
        );
        container = res.container;
      });

      // Assert data is rendered
      expect(screen.getByText('Thống kê giám sát vĩ mô')).not.toBeNull();
      expect(screen.getByText('Khu vực địa bàn')).not.toBeNull();
      expect(screen.getByText('Phân bố theo địa bàn')).not.toBeNull();

      // Assert badge uses portal tokens
      const badge = screen.getByText('Giám sát vĩ mô');
      expect(badge.className).toContain('border-portal-badge-border');
      expect(badge.className).toContain('bg-portal-badge-bg');
      expect(badge.className).toContain('text-portal-badge-text');

      // Assert zero teal or raw blue
      expect(container!.innerHTML).not.toMatch(/teal-/);
      expect(container!.innerHTML).not.toMatch(/\bteal\b/);
      expect(container!.innerHTML).not.toMatch(/blue-/);
    });
  });

  describe('TaxAnonymousPage normalization', () => {
    it('renders amber tone privacy metrics and protected distribution with zero teal or raw blue', async () => {
      vi.mocked(api.taxAnonymousReport).mockResolvedValue({
        aggregate_transactions: 3400,
        aggregate_anomalies: 6,
        by_region: { 'Hà Nội': 12, 'TP.HCM': 18 },
        by_industry: { 'Bán lẻ': 20, 'Ăn uống': 10 },
      });

      let container: HTMLElement;
      await act(async () => {
        const res = render(
          <MemoryRouter>
            <TaxAnonymousPage />
          </MemoryRouter>
        );
        container = res.container;
      });

      expect(screen.getByText('Phân tích dữ liệu khử định danh')).not.toBeNull();
      expect(screen.getByText('Bất thường tổng hợp')).not.toBeNull();
      expect(screen.getByText('Phân bố cụm khu vực địa lý')).not.toBeNull();

      // Zero teal or raw blue
      expect(container!.innerHTML).not.toMatch(/teal-/);
      expect(container!.innerHTML).not.toMatch(/\bteal\b/);
      expect(container!.innerHTML).not.toMatch(/blue-/);
    });
  });

  describe('TaxDashboardPage normalization', () => {
    it('renders dashboard with portal tokens and zero teal or raw blue', async () => {
      vi.mocked(api.taxDashboard).mockResolvedValue({
        total_transactions: 500,
        anomaly_count: 0,
        by_region: { 'Hà Nội': 30 },
      });
      vi.mocked(api.taxReports).mockResolvedValue([
        {
          owner_id: 1,
          business_name: 'Hộ KD Hoàng Mai',
          tax_code: '0109876543',
          region: 'Hà Nội',
          industry: 'Bán lẻ',
          tax_readiness_score: 85,
          s1a: {
            period: '2026-Q2',
            total_revenue: 1500000000,
            total_expense: 1100000000,
            exceeds_threshold: true,
          },
        },
      ]);

      let container: HTMLElement;
      await act(async () => {
        const res = render(
          <MemoryRouter>
            <TaxDashboardPage />
          </MemoryRouter>
        );
        container = res.container;
      });

      expect(screen.getByText('Tổng quan quản lý thuế')).not.toBeNull();

      // Eyebrow label uses portal-text
      const eyebrow = screen.getByText('Cơ quan quản lý thuế');
      expect(eyebrow.className).toContain('text-portal-text');

      // Search input focus ring uses portal-ring
      const searchInput = screen.getByPlaceholderText('Tìm theo tên hoặc MST');
      expect(searchInput.className).toContain('focus:border-portal-ring');

      // Link button uses portal tokens
      const linkBtn = screen.getByRole('link', { name: /Xem sổ/i });
      expect(linkBtn.className).toContain('border-portal-border-strong');
      expect(linkBtn.className).toContain('text-portal-text');

      // Zero teal or raw blue
      expect(container!.innerHTML).not.toMatch(/teal-/);
      expect(container!.innerHTML).not.toMatch(/blue-/);
    });
  });

  describe('TaxReportsPage and TaxCompliancePage normalization', () => {
    it('TaxReportsPage renders period filter and buttons without raw blue or teal', async () => {
      vi.mocked(api.taxReports).mockResolvedValue([
        {
          owner_id: 1,
          business_name: 'Hộ KD An Khánh',
          tax_code: '0101112223',
          region: 'Hà Nội',
          industry: 'Bán lẻ',
          tax_readiness_score: 78,
          s1a: {
            period: '2026-Q2',
            total_revenue: 1200000000,
            total_expense: 900000000,
            exceeds_threshold: true,
            monthly_breakdown: {
              '2026-04': { revenue: 400000000, expense: 300000000 },
            },
          },
        },
      ]);

      let container: HTMLElement;
      await act(async () => {
        const res = render(
          <MemoryRouter>
            <TaxReportsPage />
          </MemoryRouter>
        );
        container = res.container;
      });

      expect(screen.getByText('Sổ Kế Toán HKD (S1a / S2a)')).not.toBeNull();

      // Refresh button uses portal-primary
      const refreshBtn = screen.getByRole('button', { name: /Làm mới/i });
      expect(refreshBtn.className).toContain('bg-portal-primary');
      expect(refreshBtn.className).toContain('text-portal-primary-text');

      // Zero teal or raw blue
      expect(container!.innerHTML).not.toMatch(/teal-/);
      expect(container!.innerHTML).not.toMatch(/blue-/);
    });

    it('TaxCompliancePage renders compliance dashboard and callout with portal tokens and zero teal or raw blue', async () => {
      vi.mocked(api.taxReports).mockResolvedValue([
        {
          owner_id: 1,
          business_name: 'Hộ KD Thăng Long',
          tax_code: '0103334445',
          region: 'Hà Nội',
          industry: 'Bán lẻ',
          tax_readiness_score: 82,
          s1a: {
            period: '2026-Q2',
            total_revenue: 1800000000,
            total_expense: 1200000000,
            exceeds_threshold: true,
          },
        },
      ]);
      vi.mocked(api.taxCompliance).mockResolvedValue({
        owner: { id: 1, business_name: 'Hộ KD Thăng Long', tax_code: '0103334445' },
        tax_readiness_score: 82,
        data_completeness: 90,
        anomaly_count: 0,
        anomalies: [],
        reconciliation: {
          total_revenue: 1800000000,
          total_expense: 1200000000,
          transaction_count: 210,
        },
        s2a_report: {
          industry_group: 'retail',
          industry_group_label: 'Phân phối, cung cấp hàng hóa',
          tax_rates: { gtgt: 1, tncn: 0.5 },
          exceeds_threshold: true,
          estimated_tax: {
            tax_gtgt: 18000000,
            tax_tncn: 9000000,
            total_tax: 27000000,
          },
        },
      });

      let container: HTMLElement;
      await act(async () => {
        const res = render(
          <MemoryRouter>
            <TaxCompliancePage />
          </MemoryRouter>
        );
        container = res.container;
      });

      expect(screen.getByText('Giám sát tuân thủ thuế')).not.toBeNull();

      // Zero teal or raw blue
      expect(container!.innerHTML).not.toMatch(/teal-/);
      expect(container!.innerHTML).not.toMatch(/blue-/);
    });
  });
});

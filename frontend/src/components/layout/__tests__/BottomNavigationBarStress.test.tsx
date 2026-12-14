import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BottomNavigationBar from '../BottomNavigationBar';

describe('Empirical Boundary & Stress Testing: BottomNavigationBar', () => {
  describe('1. Route Matching Matrix & Subroute Activation', () => {
    // HKD Portal Route Tests
    const hkdRoutes = [
      { path: '/dashboard', activeLabel: 'Bàn làm việc' },
      { path: '/dashboard/stats', activeLabel: 'Bàn làm việc' },
      { path: '/books', activeLabel: 'Sổ sách' },
      { path: '/s1a', activeLabel: 'Sổ sách' },
      { path: '/s2a', activeLabel: 'Sổ sách' },
      { path: '/s1a/invoices/2026', activeLabel: 'Sổ sách' },
      { path: '/passport', activeLabel: 'Tín dụng' },
      { path: '/passport/seal', activeLabel: 'Tín dụng' },
      { path: '/inbox', activeLabel: 'Hộp thư' },
      { path: '/inbox/123', activeLabel: 'Hộp thư' },
    ];

    hkdRoutes.forEach(({ path, activeLabel }) => {
      it(`[HKD] activates "${activeLabel}" for path "${path}"`, () => {
        const { container } = render(
          <MemoryRouter initialEntries={[path]}>
            <BottomNavigationBar role="hkd" />
          </MemoryRouter>
        );

        const activeLinks = container.querySelectorAll('.text-portal-text');
        expect(activeLinks.length).toBe(1);
        expect(activeLinks[0].textContent).toContain(activeLabel);
      });
    });

    // Bank Portal Route Tests
    const bankRoutes = [
      { path: '/bank', activeLabel: 'Bàn làm việc' },
      { path: '/bank/', activeLabel: 'Bàn làm việc' },
      { path: '/bank/profiles', activeLabel: 'Hồ sơ' },
      { path: '/bank/profiles/99', activeLabel: 'Hồ sơ' },
      { path: '/bank/requests', activeLabel: 'Hàng đợi' },
      { path: '/bank/requests?filter=pending', activeLabel: 'Hàng đợi' },
      { path: '/bank/risk', activeLabel: 'Rủi ro' },
      { path: '/bank/risk/stress-analysis', activeLabel: 'Rủi ro' },
    ];

    bankRoutes.forEach(({ path, activeLabel }) => {
      it(`[Bank] activates "${activeLabel}" for path "${path}"`, () => {
        const { container } = render(
          <MemoryRouter initialEntries={[path]}>
            <BottomNavigationBar role="bank" />
          </MemoryRouter>
        );

        const activeLinks = container.querySelectorAll('.text-portal-text');
        expect(activeLinks.length).toBe(1);
        expect(activeLinks[0].textContent).toContain(activeLabel);
      });
    });

    it('[Bank Boundary] does NOT activate "Bàn làm việc" on non-exact subroutes like "/bank/pricing" or "/bank/handle"', () => {
      const { container: c1 } = render(
        <MemoryRouter initialEntries={['/bank/pricing']}>
          <BottomNavigationBar role="bank" />
        </MemoryRouter>
      );
      // Pricing is not on bottom bar, so "Bàn làm việc" (/bank) should NOT be active!
      const activeLinks1 = c1.querySelectorAll('.text-portal-text');
      expect(activeLinks1.length).toBe(0);

      const { container: c2 } = render(
        <MemoryRouter initialEntries={['/bank/handle']}>
          <BottomNavigationBar role="bank" />
        </MemoryRouter>
      );
      const activeLinks2 = c2.querySelectorAll('.text-portal-text');
      expect(activeLinks2.length).toBe(0);
    });

    // Tax Portal Route Tests
    const taxRoutes = [
      { path: '/tax', activeLabel: 'Bàn làm việc' },
      { path: '/tax/', activeLabel: 'Bàn làm việc' },
      { path: '/tax/reports', activeLabel: 'Sổ sách' },
      { path: '/tax/reports/q1', activeLabel: 'Sổ sách' },
      { path: '/tax/compliance', activeLabel: 'Tuân thủ' },
      { path: '/tax/compliance/audit', activeLabel: 'Tuân thủ' },
      { path: '/tax/stats', activeLabel: 'Thống kê' },
      { path: '/tax/anonymous', activeLabel: 'Thống kê' },
      { path: '/tax/stats/geography', activeLabel: 'Thống kê' },
    ];

    taxRoutes.forEach(({ path, activeLabel }) => {
      it(`[Tax] activates "${activeLabel}" for path "${path}"`, () => {
        const { container } = render(
          <MemoryRouter initialEntries={[path]}>
            <BottomNavigationBar role="tax" />
          </MemoryRouter>
        );

        const activeLinks = container.querySelectorAll('.text-portal-text');
        expect(activeLinks.length).toBe(1);
        expect(activeLinks[0].textContent).toContain(activeLabel);
      });
    });

    it('[Tax Boundary] does NOT activate "Bàn làm việc" on non-exact subroutes', () => {
      const { container } = render(
        <MemoryRouter initialEntries={['/tax/settings']}>
          <BottomNavigationBar role="tax" />
        </MemoryRouter>
      );
      const activeLinks = container.querySelectorAll('.text-portal-text');
      expect(activeLinks.length).toBe(0);
    });
  });

  describe('2. Mobile Ergonomics, Touch Targets & Accessibility Constraints', () => {
    it('enforces WCAG touch target minimums (min 48px by 48px) and flex-1 width sharing', () => {
      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <BottomNavigationBar role="hkd" />
        </MemoryRouter>
      );

      const nav = screen.getByRole('navigation', { name: 'Thanh điều hướng chính di động' });
      expect(nav).not.toBeNull();
      expect(nav.className).toContain('pb-[env(safe-area-inset-bottom)]');
      expect(nav.className).toContain('lg:hidden');
      expect(nav.className).toContain('print:hidden');

      const links = screen.getAllByRole('link');
      expect(links.length).toBe(4);

      links.forEach(link => {
        expect(link.className).toContain('min-h-[48px]');
        expect(link.className).toContain('min-w-[48px]');
        expect(link.className).toContain('flex-1');
      });
    });

    it('includes typography safeguards (truncate, tracking-tight) preventing mobile label wrapping', () => {
      const { container } = render(
        <MemoryRouter initialEntries={['/bank']}>
          <BottomNavigationBar role="bank" />
        </MemoryRouter>
      );

      const labelSpans = container.querySelectorAll('span.truncate');
      expect(labelSpans.length).toBe(4);
      labelSpans.forEach(span => {
        expect(span.className).toContain('tracking-tight');
      });
    });
  });

  describe('3. Strict Anti-Slop & Terminology Verification', () => {
    it('contains ZERO English or legacy bilingual slop across all roles', () => {
      ['hkd', 'bank', 'tax'].forEach(role => {
        const { unmount } = render(
          <MemoryRouter initialEntries={['/']}>
            <BottomNavigationBar role={role} />
          </MemoryRouter>
        );

        // Banned slop labels
        expect(screen.queryByText(/dashboard/i)).toBeNull();
        expect(screen.queryByText(/overview/i)).toBeNull();
        expect(screen.queryByText(/tổng quan/i)).toBeNull();
        expect(screen.queryByText(/vốn vay/i)).toBeNull();
        expect(screen.queryByText(/lịch sử/i)).toBeNull();
        expect(screen.queryByText(/^yêu cầu$/i)).toBeNull();
        expect(screen.queryByText(/^báo cáo$/i)).toBeNull();

        unmount();
      });
    });

    it('uses portal-scoped tokens (portal-text, portal-light) instead of hardcoded raw AI colors', () => {
      const { container } = render(
        <MemoryRouter initialEntries={['/tax/compliance']}>
          <BottomNavigationBar role="tax" />
        </MemoryRouter>
      );

      const html = container.innerHTML;
      expect(html).toContain('text-portal-text');
      expect(html).toContain('bg-portal-light');

      // Ban raw Tailwind default colors in BottomNavigationBar
      expect(html).not.toContain('bg-blue-600'); /* intentional-ai-blue: testing ban */
      expect(html).not.toContain('text-blue-600');
      expect(html).not.toContain('bg-teal-600');
      expect(html).not.toContain('text-teal-600');
    });
  });

  describe('4. Fallback Robustness', () => {
    it('safely falls back to HKD navigation items when role is undefined or unknown', () => {
      const { unmount: u1 } = render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <BottomNavigationBar role={undefined} />
        </MemoryRouter>
      );
      expect(screen.getByRole('link', { name: /Bàn làm việc/i })).not.toBeNull();
      expect(screen.getByRole('link', { name: /Sổ sách/i })).not.toBeNull();
      expect(screen.getByRole('link', { name: /Tín dụng/i })).not.toBeNull();
      expect(screen.getByRole('link', { name: /Hộp thư/i })).not.toBeNull();
      u1();

      const { unmount: u2 } = render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <BottomNavigationBar role="unknown_role" />
        </MemoryRouter>
      );
      expect(screen.getByRole('link', { name: /Bàn làm việc/i })).not.toBeNull();
      expect(screen.getByRole('link', { name: /Sổ sách/i })).not.toBeNull();
      expect(screen.getByRole('link', { name: /Tín dụng/i })).not.toBeNull();
      expect(screen.getByRole('link', { name: /Hộp thư/i })).not.toBeNull();
      u2();
    });
  });
});

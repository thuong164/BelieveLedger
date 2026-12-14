import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Layout from '../Layout';

// Dynamic mock user state for rapid switching
let currentUser: { id: number; email: string; full_name: string; role: string | undefined } | null = {
  id: 1,
  email: 'test@example.com',
  full_name: 'Nguyen Van Test',
  role: 'hkd',
};

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: currentUser,
    logout: vi.fn(),
  }),
}));

vi.mock('../../../hooks/useBankOrg', () => ({
  useBankOrg: () => ({
    activeOrg: { id: 1, name: 'Test Bank Org' },
    loading: false,
  }),
}));

vi.mock('../../../hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: vi.fn(),
  }),
}));

vi.mock('../DualModeToggle', () => ({
  PrivacyShieldToggle: () => <div data-testid="privacy-toggle" />,
}));

vi.mock('../BottomNavigationBar', () => ({
  default: ({ role }: { role?: string }) => <div data-testid="bottom-nav" data-nav-role={role} />,
}));

vi.mock('../../fintech/BankCommandPalette', () => ({
  BankCommandPalette: () => <div data-testid="bank-command-palette" />,
}));

describe('Empirical Stress Testing: Layout Portal-Scoped Theme Model', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-portal');
    currentUser = {
      id: 1,
      email: 'test@example.com',
      full_name: 'Nguyen Van Test',
      role: 'hkd',
    };
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-portal');
  });

  it('handles rapid sequential role switching across hkd, bank, tax, admin without desynchronization', () => {
    const { container, rerender } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    // Initial state: HKD
    let layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('hkd');
    expect(document.documentElement.getAttribute('data-portal')).toBe('hkd');

    // Switch to Bank
    act(() => {
      currentUser = { id: 1, email: 'bank@example.com', full_name: 'Bank Underwriter', role: 'bank' };
    });
    rerender(
      <MemoryRouter initialEntries={['/bank']}>
        <Layout />
      </MemoryRouter>
    );
    layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('bank');
    expect(document.documentElement.getAttribute('data-portal')).toBe('bank');

    // Switch to Tax
    act(() => {
      currentUser = { id: 1, email: 'tax@example.com', full_name: 'Tax Auditor', role: 'tax' };
    });
    rerender(
      <MemoryRouter initialEntries={['/tax']}>
        <Layout />
      </MemoryRouter>
    );
    layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('tax');
    expect(document.documentElement.getAttribute('data-portal')).toBe('tax');

    // Switch to Admin
    act(() => {
      currentUser = { id: 1, email: 'admin@example.com', full_name: 'Admin SysOps', role: 'admin' };
    });
    rerender(
      <MemoryRouter initialEntries={['/admin']}>
        <Layout />
      </MemoryRouter>
    );
    layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('admin');
    expect(document.documentElement.getAttribute('data-portal')).toBe('admin');

    // Switch back to HKD
    act(() => {
      currentUser = { id: 1, email: 'hkd@example.com', full_name: 'Merchant HKD', role: 'hkd' };
    });
    rerender(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );
    layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('hkd');
    expect(document.documentElement.getAttribute('data-portal')).toBe('hkd');
  });

  it('withstands 20 rapid role flip cycles and remains completely consistent', () => {
    const { container, rerender, unmount } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const roles = ['hkd', 'bank', 'tax', 'admin'] as const;

    for (let cycle = 0; cycle < 20; cycle++) {
      const role = roles[cycle % roles.length];
      act(() => {
        currentUser = { id: 1, email: `${role}@example.com`, full_name: `User ${role}`, role };
      });
      rerender(
        <MemoryRouter initialEntries={[`/${role}`]}>
          <Layout />
        </MemoryRouter>
      );
      const layoutRoot = container.querySelector('.layout-root');
      expect(layoutRoot?.getAttribute('data-portal')).toBe(role);
      expect(document.documentElement.getAttribute('data-portal')).toBe(role);
    }

    // Now unmount and verify clean removal
    unmount();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();
    expect(document.documentElement.hasAttribute('data-portal')).toBe(false);
  });

  it('guarantees complete unmount cleanup across multiple repeated mount/unmount cycles', () => {
    const roles = ['bank', 'tax', 'admin', 'hkd', 'bank', 'tax'];

    roles.forEach((role) => {
      act(() => {
        currentUser = { id: 1, email: `${role}@example.com`, full_name: `User ${role}`, role };
      });

      const { container, unmount } = render(
        <MemoryRouter initialEntries={[`/${role}`]}>
          <Layout />
        </MemoryRouter>
      );

      const layoutRoot = container.querySelector('.layout-root');
      expect(layoutRoot?.getAttribute('data-portal')).toBe(role);
      expect(document.documentElement.getAttribute('data-portal')).toBe(role);

      // Verify unmount cleanup removes data-portal
      unmount();
      expect(document.documentElement.getAttribute('data-portal')).toBeNull();
      expect(document.documentElement.hasAttribute('data-portal')).toBe(false);
    });
  });

  it('verifies sibling and external DOM isolation without attribute leakage', () => {
    // Create an external sibling element in document.body
    const externalSibling = document.createElement('div');
    externalSibling.id = 'external-sibling-widget';
    externalSibling.textContent = 'External App Shell Element';
    document.body.appendChild(externalSibling);

    currentUser = { id: 1, email: 'bank@example.com', full_name: 'Bank Underwriter', role: 'bank' };

    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/bank']}>
        <Layout />
      </MemoryRouter>
    );

    // Layout container has data-portal="bank"
    const layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('bank');

    // External sibling element does not have data-portal set directly on it
    expect(externalSibling.hasAttribute('data-portal')).toBe(false);

    // documentElement has data-portal="bank" to allow body modals access
    expect(document.documentElement.getAttribute('data-portal')).toBe('bank');

    // Clean unmount
    unmount();

    // After unmount, documentElement must NOT retain data-portal
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();
    expect(externalSibling.hasAttribute('data-portal')).toBe(false);

    // Cleanup external sibling
    document.body.removeChild(externalSibling);
  });

  it('handles edge cases: null user, empty role, and unknown roles with correct fallback', () => {
    // Case 1: user is null (fallback to 'hkd')
    act(() => {
      currentUser = null;
    });
    const { container: c1, unmount: u1 } = render(
      <MemoryRouter initialEntries={['/']}>
        <Layout />
      </MemoryRouter>
    );
    expect(c1.querySelector('.layout-root')?.getAttribute('data-portal')).toBe('hkd');
    expect(document.documentElement.getAttribute('data-portal')).toBe('hkd');
    u1();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();

    // Case 2: user role is empty string (fallback to 'hkd')
    act(() => {
      currentUser = { id: 2, email: 'empty@example.com', full_name: 'Empty Role', role: '' };
    });
    const { container: c2, unmount: u2 } = render(
      <MemoryRouter initialEntries={['/']}>
        <Layout />
      </MemoryRouter>
    );
    expect(c2.querySelector('.layout-root')?.getAttribute('data-portal')).toBe('hkd');
    expect(document.documentElement.getAttribute('data-portal')).toBe('hkd');
    u2();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();

    // Case 3: user role is custom/unknown role (e.g. 'auditor')
    act(() => {
      currentUser = { id: 3, email: 'auditor@example.com', full_name: 'Auditor', role: 'auditor' };
    });
    const { container: c3, unmount: u3 } = render(
      <MemoryRouter initialEntries={['/']}>
        <Layout />
      </MemoryRouter>
    );
    expect(c3.querySelector('.layout-root')?.getAttribute('data-portal')).toBe('auditor');
    expect(document.documentElement.getAttribute('data-portal')).toBe('auditor');
    u3();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();
  });
});

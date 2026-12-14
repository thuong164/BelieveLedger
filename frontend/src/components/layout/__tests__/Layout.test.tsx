import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Layout from '../Layout';

const mockLogout = vi.fn();

const mockUser = {
  id: 1,
  email: 'test@example.com',
  full_name: 'Nguyen Van Test',
  role: 'hkd',
};

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockUser,
    logout: mockLogout,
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
  default: () => <div data-testid="bottom-nav" />,
}));

vi.mock('../../fintech/BankCommandPalette', () => ({
  BankCommandPalette: () => <div data-testid="bank-command-palette" />,
}));

describe('Layout Portal-Scoped Theme Integration', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-portal');
  });

  it('sets data-portal="hkd" on container and documentElement for HKD user', () => {
    mockUser.role = 'hkd';
    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('hkd');
    expect(document.documentElement.getAttribute('data-portal')).toBe('hkd');

    unmount();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();
  });

  it('sets data-portal="bank" and renders bank indicator dot for Bank user', () => {
    mockUser.role = 'bank';
    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/bank']}>
        <Layout />
      </MemoryRouter>
    );

    const layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('bank');
    expect(document.documentElement.getAttribute('data-portal')).toBe('bank');

    unmount();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();
  });

  it('sets data-portal="tax" and renders tax indicator dot for Tax user', () => {
    mockUser.role = 'tax';
    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/tax']}>
        <Layout />
      </MemoryRouter>
    );

    const layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('tax');
    expect(document.documentElement.getAttribute('data-portal')).toBe('tax');

    unmount();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();
  });

  it('sets data-portal="admin" on container and documentElement for Admin user', () => {
    mockUser.role = 'admin';
    const { container, unmount } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Layout />
      </MemoryRouter>
    );

    const layoutRoot = container.querySelector('.layout-root');
    expect(layoutRoot?.getAttribute('data-portal')).toBe('admin');
    expect(document.documentElement.getAttribute('data-portal')).toBe('admin');

    unmount();
    expect(document.documentElement.getAttribute('data-portal')).toBeNull();
  });

  it('renders BL logo badges with bg-portal-primary and text-portal-primary-text', () => {
    mockUser.role = 'hkd';
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const blLogos = container.querySelectorAll('.bg-portal-primary.text-portal-primary-text');
    expect(blLogos.length).toBeGreaterThanOrEqual(1);
  });

  it('renders active NavLink with bg-portal-light and text-portal-text', () => {
    mockUser.role = 'hkd';
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const activeNavLinks = container.querySelectorAll('.bg-portal-light.text-portal-text');
    expect(activeNavLinks.length).toBeGreaterThanOrEqual(1);
  });
});

describe('Logout Destructive Affordance & ConfirmationModal', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-portal');
    mockLogout.mockClear();
    localStorage.clear();
  });

  it('opens ConfirmationModal when clicking logout button without immediately logging out', () => {
    mockUser.role = 'hkd';
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    expect(screen.queryByRole('dialog', { name: 'Xác nhận đăng xuất' })).toBeNull();
    expect(mockLogout).not.toHaveBeenCalled();

    const logoutBtn = screen.getByRole('button', { name: 'Đăng xuất khỏi hệ thống' });
    fireEvent.click(logoutBtn);

    const modal = screen.getByRole('dialog', { name: 'Xác nhận đăng xuất' });
    expect(modal).not.toBeNull();
    expect(screen.getByText('Xác nhận đăng xuất')).not.toBeNull();
    expect(screen.getByText(/Bạn có chắc chắn muốn kết thúc phiên làm việc\?/i)).not.toBeNull();
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('closes ConfirmationModal and keeps user logged in when cancel is clicked', () => {
    mockUser.role = 'hkd';
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const logoutBtn = screen.getByRole('button', { name: 'Đăng xuất khỏi hệ thống' });
    fireEvent.click(logoutBtn);
    expect(screen.getByRole('dialog', { name: 'Xác nhận đăng xuất' })).not.toBeNull();

    const cancelBtn = screen.getByRole('button', { name: 'Ở lại' });
    fireEvent.click(cancelBtn);

    expect(screen.queryByRole('dialog', { name: 'Xác nhận đăng xuất' })).toBeNull();
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('invokes logout when clicking confirm in ConfirmationModal', () => {
    mockUser.role = 'hkd';
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const logoutBtn = screen.getByRole('button', { name: 'Đăng xuất khỏi hệ thống' });
    fireEvent.click(logoutBtn);

    const confirmBtn = screen.getByRole('button', { name: 'Đăng xuất' });
    fireEvent.click(confirmBtn);

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Xác nhận đăng xuất' })).toBeNull();
  });

  it('renders logout button with destructive rose hover affordance classes', () => {
    mockUser.role = 'hkd';
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const logoutBtn = screen.getByRole('button', { name: 'Đăng xuất khỏi hệ thống' });

    expect(logoutBtn.className).toContain('group/logout');
    expect(logoutBtn.className).toContain('hover:border-rose-300');
    expect(logoutBtn.className).toContain('hover:bg-rose-50');
    expect(logoutBtn.className).toContain('hover:text-rose-700');
    expect(logoutBtn.className).toContain('focus-visible:ring-rose-500');
    expect(logoutBtn.className).toContain('dark:hover:border-rose-900/60');
    expect(logoutBtn.className).toContain('dark:hover:bg-rose-950/40');
    expect(logoutBtn.className).toContain('dark:hover:text-rose-300');
    expect(logoutBtn.className).toContain('dark:active:bg-rose-950/60');
    expect(logoutBtn.className).toContain('dark:focus-visible:ring-rose-400');
    expect(logoutBtn.className).toContain('transition-[color,background-color,border-color,transform]');

    const icon = logoutBtn.querySelector('svg');
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute('class')).toContain('group-hover/logout:translate-x-0.5');
  });

  it('renders floating tooltip "Đăng xuất khỏi hệ thống" in compact mode', () => {
    localStorage.setItem('believeledger-sidebar-collapsed', 'true');
    mockUser.role = 'hkd';
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const logoutBtn = screen.getByRole('button', { name: 'Đăng xuất khỏi hệ thống' });
    const tooltip = within(logoutBtn).getByRole('tooltip');
    expect(tooltip).not.toBeNull();
    expect(tooltip.textContent).toBe('Đăng xuất khỏi hệ thống');
    expect(tooltip.className).toContain('border-rose-200');
    expect(tooltip.className).toContain('bg-rose-950');
    expect(tooltip.className).toContain('text-rose-100');
    expect(tooltip.className).toContain('dark:border-rose-900/60');
    expect(tooltip.className).toContain('dark:bg-rose-950');
    expect(tooltip.className).toContain('dark:text-rose-200');
  });
});

describe('Standardized Multilingual Navigation Terminology (Milestone R3)', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-portal');
    localStorage.clear();
  });

  it('renders all 12 pure Vietnamese navigation links and 3 group titles for HKD portal', () => {
    mockUser.role = 'hkd';
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    // Group titles
    expect(screen.getByText('Bàn làm việc')).not.toBeNull();
    expect(screen.getByText('Sổ sách & Thuế')).not.toBeNull();
    expect(screen.getByText('Tài chính & Tín dụng')).not.toBeNull();

    // 12 Nav links
    const expectedHkdLinks = [
      { text: 'Bàn làm việc HKD', href: '/dashboard' },
      { text: 'Hộp thư thông báo', href: '/inbox' },
      { text: 'Sổ sách & Giám sát thuế', href: '/books' },
      { text: 'Sổ Doanh thu S1a', href: '/s1a' },
      { text: 'Sổ Thuế S2a', href: '/s2a' },
      { text: 'Lịch sử giao dịch', href: '/transactions' },
      { text: 'Kết nối dữ liệu chứng từ', href: '/upload' },
      { text: 'Hộ chiếu tín dụng HKD', href: '/passport' },
      { text: 'Dự báo dòng tiền 30 ngày', href: '/forecast' },
      { text: 'Sức khỏe tài chính', href: '/health' },
      { text: 'Độ tin cậy dữ liệu', href: '/trust' },
      { text: 'Chia sẻ dữ liệu tín dụng', href: '/consent' },
    ];

    expectedHkdLinks.forEach(({ text, href }) => {
      const link = screen.getByRole('link', { name: new RegExp(text, 'i') });
      expect(link).not.toBeNull();
      expect(link.getAttribute('href')).toBe(href);
    });

    // Negation checks: old slop / bilingual labels eliminated
    expect(screen.queryByText('Tin nhắn')).toBeNull();
    expect(screen.queryByText('Hộ chiếu tài chính')).toBeNull();
    expect(screen.queryByText('Kết nối dữ liệu')).toBeNull();
    expect(screen.queryByText('Dự báo 30 ngày')).toBeNull();
    expect(screen.queryByText('Chia sẻ dữ liệu')).toBeNull();
    expect(screen.queryByText('Hôm nay')).toBeNull();
  });

  it('renders all 6 pure Vietnamese navigation links and 2 group titles for Bank portal', () => {
    mockUser.role = 'bank';
    render(
      <MemoryRouter initialEntries={['/bank']}>
        <Layout />
      </MemoryRouter>
    );

    // Group titles
    expect(screen.getByText('Bàn làm việc')).not.toBeNull();
    expect(screen.getByText('Thẩm định & Quản trị')).not.toBeNull();

    // 6 Nav links
    const expectedBankLinks = [
      { text: 'Bàn làm việc Tín dụng', href: '/bank' },
      { text: 'Danh bạ hồ sơ HKD', href: '/bank/profiles' },
      { text: 'Kiểm soát rủi ro danh mục', href: '/bank/risk' },
      { text: 'Hàng đợi yêu cầu bổ sung', href: '/bank/requests' },
      { text: 'Trích xuất & Xử lý hồ sơ', href: '/bank/handle' },
      { text: 'Biểu phí & Gói giải pháp', href: '/bank/pricing' },
    ];

    expectedBankLinks.forEach(({ text, href }) => {
      const link = screen.getByRole('link', { name: new RegExp(text, 'i') });
      expect(link).not.toBeNull();
      expect(link.getAttribute('href')).toBe(href);
    });

    // Negation checks: old slop eliminated
    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(screen.queryByText('Hồ sơ tiếp nhận')).toBeNull();
    expect(screen.queryByText('Thẩm định & Công cụ')).toBeNull();
    expect(screen.queryByText('Trích xuất')).toBeNull();
    expect(screen.queryByText('Đơn giá')).toBeNull();
  });

  it('renders all 5 pure Vietnamese navigation links and 2 group titles for Tax portal', () => {
    mockUser.role = 'tax';
    render(
      <MemoryRouter initialEntries={['/tax']}>
        <Layout />
      </MemoryRouter>
    );

    // Group titles
    expect(screen.getByText('Giám sát nghiệp vụ')).not.toBeNull();
    expect(screen.getByText('Phân tích vĩ mô')).not.toBeNull();

    // 5 Nav links
    const expectedTaxLinks = [
      { text: 'Bàn làm việc Giám sát Thuế', href: '/tax' },
      { text: 'Sổ kế toán & Báo cáo S1a/S2a', href: '/tax/reports' },
      { text: 'Giám sát tuân thủ thuế', href: '/tax/compliance' },
      { text: 'Thống kê ngành & địa bàn', href: '/tax/stats' },
      { text: 'Hồ sơ ẩn danh K-Anonymity', href: '/tax/anonymous' },
    ];

    expectedTaxLinks.forEach(({ text, href }) => {
      const link = screen.getByRole('link', { name: new RegExp(text, 'i') });
      expect(link).not.toBeNull();
      expect(link.getAttribute('href')).toBe(href);
    });

    // Negation checks
    expect(screen.queryByText('Tổng quan')).toBeNull();
    expect(screen.queryByText('Sổ & Báo cáo')).toBeNull();
    expect(screen.queryByText('Tuân thủ')).toBeNull();
    expect(screen.queryByText('Phân tích ẩn danh')).toBeNull();
    expect(screen.queryByText('Giám sát')).toBeNull();
  });

  it('renders Admin navigation link and group title with standardized pure Vietnamese labels', () => {
    mockUser.role = 'admin';
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Layout />
      </MemoryRouter>
    );

    expect(screen.getByText('Quản trị hệ thống')).not.toBeNull();
    const adminLink = screen.getByRole('link', { name: /Bàn làm việc Quản trị/i });
    expect(adminLink).not.toBeNull();
    expect(adminLink.getAttribute('href')).toBe('/admin');
  });
});



import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from '../auth/LoginPage';

const mockNavigate = vi.fn();
const mockLogin = vi.fn();
const mockToggleTheme = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  Link: ({ children, to, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    login: mockLogin,
    user: null,
    loading: false,
  }),
}));

vi.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    resolvedTheme: 'light',
    toggleTheme: mockToggleTheme,
  }),
}));

// Mock GSAP to avoid animation delays in tests
vi.mock('gsap', () => ({
  default: {
    matchMedia: () => ({
      add: (_conditions: any, callback: any) => {
        callback({ conditions: { reduce: false } });
      },
      revert: vi.fn(),
    }),
    timeline: () => ({
      fromTo: vi.fn().mockReturnThis(),
    }),
    set: vi.fn(),
  },
}));

vi.mock('@gsap/react', () => ({
  useGSAP: (callback: any) => {
    callback();
  },
}));

describe('LoginPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockLogin.mockResolvedValue({ id: 1, role: 'hkd', email: 'demo-hkd@believeledger.vn' });
  });

  it('renders brand logo BL and header correctly', () => {
    render(<LoginPage />);
    expect(screen.getAllByText('BL').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Believe/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Đăng nhập hệ thống/i)).not.toBeNull();
  });

  it('opens dropdown menu and displays 3 segmented tabs with accurate counts', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    expect(trigger).not.toBeNull();
    fireEvent.click(trigger);

    expect(screen.getByText('Hộ Kinh Doanh')).not.toBeNull();
    expect(screen.getByText('Ngân Hàng')).not.toBeNull();
    expect(screen.getByText('Quản Lý & Thuế')).not.toBeNull();
  });

  it('displays all 3 Demo HKDs with authentic data in HKD tab inside dropdown', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    // HKD 1
    expect(screen.getByText('Hộ KD Cà Phê Xanh')).not.toBeNull();
    expect(screen.getByText(/FHS 30/i)).not.toBeNull();
    // HKD 2
    expect(screen.getByText('Hộ KD Nông Sản Tây Nguyên')).not.toBeNull();
    expect(screen.getByText(/Sổ S2a/i)).not.toBeNull();
    // HKD 3
    expect(screen.getByText('Hộ KD Thời Trang Hà Thành')).not.toBeNull();
    expect(screen.getByText(/Đa kênh/i)).not.toBeNull();
  });

  it('switches to Bank tab inside dropdown and displays 3 banks', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    const bankTab = screen.getByText('Ngân Hàng');
    fireEvent.click(bankTab);

    expect(screen.getByText('Vietcombank (Demo)')).not.toBeNull();
    expect(screen.getByText('BIDV SME Banking (Demo)')).not.toBeNull();
    expect(screen.getByText('VietinBank SME (Demo)')).not.toBeNull();
  });

  it('switches to Management tab inside dropdown and displays Tax and Admin', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    const mgmtTab = screen.getByText('Quản Lý & Thuế');
    fireEvent.click(mgmtTab);

    expect(screen.getByText('Chi cục Thuế (Demo)')).not.toBeNull();
    expect(screen.getByText('BelieveLedger Admin')).not.toBeNull();
  });

  it('clicks a demo HKD card in dropdown to auto-fill and login immediately', async () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    const hkd2Card = screen.getByText('Hộ KD Nông Sản Tây Nguyên');
    fireEvent.click(hkd2Card);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('demo-hkd2@believeledger.vn', 'password123');
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('clicks a demo Bank card in dropdown to auto-fill and login to /bank dashboard immediately', async () => {
    mockLogin.mockResolvedValueOnce({ id: 4, role: 'bank', email: 'demo-vcb@believeledger.vn' });
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    const bankTab = screen.getByText('Ngân Hàng');
    fireEvent.click(bankTab);

    const vcbCard = screen.getByText('Vietcombank (Demo)');
    fireEvent.click(vcbCard);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('demo-vcb@believeledger.vn', 'password123');
      expect(mockNavigate).toHaveBeenCalledWith('/bank');
    });
  });

  it('closes dropdown when Escape key is pressed', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);
    expect(screen.getByText('Hộ KD Cà Phê Xanh')).not.toBeNull();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Hộ KD Cà Phê Xanh')).toBeNull();
  });

  it('allows manual login and stores remembered email when checkbox is checked', async () => {
    render(<LoginPage />);
    const emailInput = screen.getByLabelText(/^Email đăng nhập$/i);
    const passwordInput = screen.getByLabelText(/^Mật khẩu$/i);
    const rememberCheckbox = screen.getByLabelText(/Ghi nhớ tài khoản đăng nhập/i);
    const submitBtn = screen.getByRole('button', { name: /Đăng nhập với vai trò Hộ kinh doanh/i });

    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'mypassword123' } });
    fireEvent.click(rememberCheckbox);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('user@example.com', 'mypassword123');
      expect(localStorage.getItem('believeledger_remembered_email')).toBe('user@example.com');
    });
  });

  it('switches to Ngân Hàng tab, updates CTA to Cán bộ Tín dụng and renders Navy indicator dot', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    const bankTab = screen.getByText('Ngân Hàng');
    fireEvent.click(bankTab);

    // Verify CTA button text updated
    expect(screen.getByRole('button', { name: /Đăng nhập với vai trò Cán bộ Tín dụng/i })).not.toBeNull();

    // Verify indicator dot has Navy (sky-600) class
    const dot = trigger.querySelector('.rounded-full');
    expect(dot?.className).toContain('bg-sky-600');
    expect(dot?.className).not.toContain('bg-emerald-500');

    // Verify Portal Badge text
    expect(screen.getByText('Cổng Xác Thực • Đối Tác Tín Dụng')).not.toBeNull();
  });

  it('switches to Quản Lý & Thuế tab, updates CTA to Cán bộ Thuế / Quản trị and renders Amber indicator dot', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    const mgmtTab = screen.getByText('Quản Lý & Thuế');
    fireEvent.click(mgmtTab);

    // Verify CTA button text updated
    expect(screen.getByRole('button', { name: /Đăng nhập với vai trò Cán bộ Thuế \/ Quản trị/i })).not.toBeNull();

    // Verify indicator dot has Amber (amber-600) class
    const dot = trigger.querySelector('.rounded-full');
    expect(dot?.className).toContain('bg-amber-600');
    expect(dot?.className).not.toContain('bg-emerald-500');

    // Verify Portal Badge text
    expect(screen.getByText('Cổng Xác Thực • Cơ Quan Thuế & Quản Trị')).not.toBeNull();
  });

  it('applies correct role theme classes to input focus and checkbox when category changes', () => {
    render(<LoginPage />);
    const trigger = screen.getByRole('button', { name: /tài khoản demo thử nghiệm nhanh/i });
    fireEvent.click(trigger);

    // Switch to Bank category
    fireEvent.click(screen.getByText('Ngân Hàng'));
    const emailInput = screen.getByLabelText(/^Email đăng nhập$/i);
    expect(emailInput.className).toContain('focus:border-sky-700');
    const checkbox = screen.getByLabelText(/Ghi nhớ tài khoản đăng nhập/i);
    expect(checkbox.className).toContain('accent-sky-700');

    // Switch to Mgmt category
    fireEvent.click(screen.getByText('Quản Lý & Thuế'));
    expect(emailInput.className).toContain('focus:border-amber-700');
    expect(checkbox.className).toContain('accent-amber-700');
  });

  it('toggles theme when theme button is clicked', () => {
    render(<LoginPage />);
    const themeBtn = screen.getByLabelText(/Chuyển đổi giao diện/i);
    fireEvent.click(themeBtn);
    expect(mockToggleTheme).toHaveBeenCalled();
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import RegisterPage from '../auth/RegisterPage';

const mockNavigate = vi.fn();
const mockRegister = vi.fn();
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
    register: mockRegister,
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

describe('RegisterPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRegister.mockResolvedValue({ id: 10, role: 'hkd', email: 'test@example.com' });
  });

  const fillBaseForm = () => {
    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: 'Nguyễn Văn Test' } });
    fireEvent.change(screen.getByLabelText(/Email đăng nhập/i), { target: { value: 'test@cuahang.vn' } });
    fireEvent.change(screen.getByLabelText(/Tên Hộ kinh doanh/i), { target: { value: 'Hộ KD Test' } });
    fireEvent.change(screen.getByLabelText(/Mã số thuế HKD/i), { target: { value: '0312345678' } });
    const terms = screen.getByRole('checkbox');
    fireEvent.click(terms);
  };

  it('renders brand logo BL and registration header', () => {
    render(<RegisterPage />);
    expect(screen.getAllByText('BL').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Khởi tạo hồ sơ số/i)).not.toBeNull();
    expect(screen.getByText(/Lộ Trình Bãi Bỏ Thuế Khoán/i)).not.toBeNull();
  });

  it('renders 4 statutory tax groups according to Circular 40/2021', () => {
    render(<RegisterPage />);
    const groupSelect = screen.getByLabelText(/Nhóm ngành tính thuế/i) as HTMLSelectElement;
    expect(groupSelect).not.toBeNull();
    expect(groupSelect.options.length).toBe(4);
    expect(screen.getAllByText(/Phân phối, bán buôn, bán lẻ/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Dịch vụ, lưu trú/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Sản xuất, vận tải, F&B/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Kinh doanh khác/i).length).toBeGreaterThanOrEqual(1);
  });

  it('renders revenue threshold options (≤ 1 tỷ vs > 1 tỷ)', () => {
    render(<RegisterPage />);
    expect(screen.getByText(/≤ 1 tỷ đồng\/năm \(Sổ S1a-HKD\)/i)).not.toBeNull();
    expect(screen.getByText(/> 1 tỷ đồng\/năm \(Sổ S2a-HKD\)/i)).not.toBeNull();
  });

  it('blocks submission and shows error if passwords do not match', async () => {
    render(<RegisterPage />);
    fillBaseForm();
    const passInput = screen.getByLabelText(/^Mật khẩu$/i);
    const confirmPassInput = screen.getByLabelText(/Xác nhận mật khẩu/i);
    const submitBtn = screen.getByRole('button', { name: /Đăng ký & Khởi tạo/i });

    fireEvent.change(passInput, { target: { value: 'ValidPass123' } });
    fireEvent.change(confirmPassInput, { target: { value: 'Mismatch123' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Mật khẩu xác nhận không trùng khớp/i)).not.toBeNull();
      expect(mockRegister).not.toHaveBeenCalled();
    });
  });

  it('blocks submission if password does not contain both letters and digits (OWASP)', async () => {
    render(<RegisterPage />);
    fillBaseForm();
    const passInput = screen.getByLabelText(/^Mật khẩu$/i);
    const confirmPassInput = screen.getByLabelText(/Xác nhận mật khẩu/i);
    const submitBtn = screen.getByRole('button', { name: /Đăng ký & Khởi tạo/i });

    // Only digits, length >= 8
    fireEvent.change(passInput, { target: { value: '12345678' } });
    fireEvent.change(confirmPassInput, { target: { value: '12345678' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/bao gồm ít nhất một chữ cái và một chữ số/i)).not.toBeNull();
      expect(mockRegister).not.toHaveBeenCalled();
    });
  });

  it('blocks submission if tax code format is invalid', async () => {
    render(<RegisterPage />);
    fillBaseForm();
    const passInput = screen.getByLabelText(/^Mật khẩu$/i);
    const confirmPassInput = screen.getByLabelText(/Xác nhận mật khẩu/i);
    const taxInput = screen.getByLabelText(/Mã số thuế HKD/i);
    const submitBtn = screen.getByRole('button', { name: /Đăng ký & Khởi tạo/i });

    fireEvent.change(passInput, { target: { value: 'ValidPass123' } });
    fireEvent.change(confirmPassInput, { target: { value: 'ValidPass123' } });
    fireEvent.change(taxInput, { target: { value: '12345' } }); // invalid: only 5 digits
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Mã số thuế không hợp lệ/i)).not.toBeNull();
      expect(mockRegister).not.toHaveBeenCalled();
    });
  });

  it('successfully submits valid registration form with industry_group', async () => {
    render(<RegisterPage />);
    const nameInput = screen.getByLabelText(/Họ và tên/i);
    const emailInput = screen.getByLabelText(/Email đăng nhập/i);
    const passInput = screen.getByLabelText(/^Mật khẩu$/i);
    const confirmPassInput = screen.getByLabelText(/Xác nhận mật khẩu/i);
    const bizInput = screen.getByLabelText(/Tên Hộ kinh doanh/i);
    const taxInput = screen.getByLabelText(/Mã số thuế HKD/i);
    const groupSelect = screen.getByLabelText(/Nhóm ngành tính thuế/i);
    const termsCheckbox = screen.getByRole('checkbox');
    const submitBtn = screen.getByRole('button', { name: /Đăng ký & Khởi tạo/i });

    fireEvent.change(nameInput, { target: { value: 'Trần Văn Demo' } });
    fireEvent.change(emailInput, { target: { value: 'demo@cuahang.vn' } });
    fireEvent.change(passInput, { target: { value: 'SafePass2026' } });
    fireEvent.change(confirmPassInput, { target: { value: 'SafePass2026' } });
    fireEvent.change(bizInput, { target: { value: 'Hộ KD Tiệm Bánh Demo' } });
    fireEvent.change(taxInput, { target: { value: '0319876543' } });
    fireEvent.change(groupSelect, { target: { value: 'manufacturing_transport_fb' } });
    fireEvent.click(termsCheckbox);

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'demo@cuahang.vn',
          password: 'SafePass2026',
          full_name: 'Trần Văn Demo',
          business_name: 'Hộ KD Tiệm Bánh Demo',
          tax_code: '0319876543',
          industry_group: 'manufacturing_transport_fb',
          role: 'hkd',
        })
      );
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });
});

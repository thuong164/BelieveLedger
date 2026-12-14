import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BankCommandPalette } from '../fintech/BankCommandPalette';
import type { BankProfile } from '../../pages/bank/shared';

const mockProfiles: BankProfile[] = [
  {
    owner: { id: 101, name: 'Nguyễn Văn An', business: 'Tạp Hóa An Phát', tax_code: '0101234567' },
    consent_id: 1,
    sharing_status: 'ACTIVE',
    shared_fields: {},
    passport: { safe_credit_limit: 50000000 },
    risk_alerts: [],
    review: { marked_missing_documents: false, note: null },
  },
  {
    owner: { id: 102, name: 'Trần Thị Bình', business: 'Cà Phê Bình Minh', tax_code: '0309876543' },
    consent_id: 2,
    sharing_status: 'ACTIVE',
    shared_fields: {},
    passport: { safe_credit_limit: 100000000 },
    risk_alerts: [{ alert_type: 'high_expense', severity: 'high', title: 'Chi phí cao' }],
    review: { marked_missing_documents: true, note: 'Thiếu sao kê quý 4' },
  },
];

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockAddRecentProfile = vi.fn();
vi.mock('../../hooks/useRecentProfiles', () => ({
  useRecentProfiles: () => ({
    addRecentProfile: mockAddRecentProfile,
    recentProfiles: [],
    clearRecentProfiles: vi.fn(),
  }),
}));

vi.mock('../../hooks/useBankProfiles', () => ({
  useBankProfiles: () => ({
    profiles: mockProfiles,
    loading: false,
    error: null,
    reload: vi.fn(),
  }),
}));

describe('BankCommandPalette (Ctrl+K & WCAG 2.1 Focus Trap)', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('không render gì khi isOpen = false', () => {
    const { container } = render(
      <MemoryRouter>
        <BankCommandPalette isOpen={false} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    expect(container.firstChild).toBeNull();
  });

  it('render danh sách hồ sơ khi isOpen = true và tự động focus vào input', async () => {
    render(
      <MemoryRouter>
        <BankCommandPalette isOpen={true} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    expect(screen.getByRole('dialog')).not.toBeNull();
    expect(screen.getByText('Tạp Hóa An Phát')).not.toBeNull();
    expect(screen.getByText('Cà Phê Bình Minh')).not.toBeNull();

    const input = screen.getByPlaceholderText(/Tìm hồ sơ theo tên chủ hộ/i);
    await waitFor(() => {
      expect(document.activeElement).toBe(input);
    });
  });

  it('lọc hồ sơ theo tên, tên HKD và mã số thuế', () => {
    render(
      <MemoryRouter>
        <BankCommandPalette isOpen={true} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    const input = screen.getByPlaceholderText(/Tìm hồ sơ theo tên chủ hộ/i);

    // Search by tax code
    fireEvent.change(input, { target: { value: '0309876543' } });
    expect(screen.getByText('Cà Phê Bình Minh')).not.toBeNull();
    expect(screen.queryByText('Tạp Hóa An Phát')).toBeNull();

    // Search by owner name
    fireEvent.change(input, { target: { value: 'Nguyễn Văn An' } });
    expect(screen.getByText('Tạp Hóa An Phát')).not.toBeNull();
    expect(screen.queryByText('Cà Phê Bình Minh')).toBeNull();
  });

  it('đóng palette khi nhấn Escape', () => {
    render(
      <MemoryRouter>
        <BankCommandPalette isOpen={true} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('chọn hồ sơ bằng phím Enter và điều hướng tới đúng URL kèm cập nhật recent profiles', () => {
    render(
      <MemoryRouter>
        <BankCommandPalette isOpen={true} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    // Press Enter to select first profile (selectedIndex = 0: id 101)
    const dialog = screen.getByRole('dialog').querySelector('.max-w-xl');
    expect(dialog).not.toBeNull();

    fireEvent.keyDown(dialog!, { key: 'Enter' });

    expect(mockAddRecentProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 101,
        name: 'Nguyễn Văn An',
        business: 'Tạp Hóa An Phát',
      })
    );
    expect(onClose).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/bank/profiles/101');
  });

  it('tuân thủ WCAG 2.1 Focus Trap: Tab ở phần tử cuối quay lại phần tử đầu, Shift+Tab ở phần tử đầu quay về phần tử cuối', () => {
    render(
      <MemoryRouter>
        <BankCommandPalette isOpen={true} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    const input = screen.getByPlaceholderText(/Tìm hồ sơ theo tên chủ hộ/i);
    const closeBtn = screen.getByRole('button', { name: /Đóng bảng tìm kiếm/i });

    // Focus on close button (last focusable element) and press Tab
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);

    const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    window.dispatchEvent(tabEvent);
    expect(document.activeElement).toBe(input);

    // Focus on input (first focusable element) and press Shift+Tab
    input.focus();
    expect(document.activeElement).toBe(input);

    const shiftTabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(shiftTabEvent);
    expect(document.activeElement).toBe(closeBtn);
  });

  it('tuân thủ WCAG 2.1 Return Focus: trả lại focus cho phần tử trước đó khi đóng palette', async () => {
    const triggerButton = document.createElement('button');
    triggerButton.textContent = 'Mở tìm kiếm';
    document.body.appendChild(triggerButton);
    triggerButton.focus();
    expect(document.activeElement).toBe(triggerButton);

    const { rerender } = render(
      <MemoryRouter>
        <BankCommandPalette isOpen={true} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    // Close palette
    rerender(
      <MemoryRouter>
        <BankCommandPalette isOpen={false} onClose={onClose} activeOrgId="org-1" />
      </MemoryRouter>
    );

    expect(document.activeElement).toBe(triggerButton);
    document.body.removeChild(triggerButton);
  });
});

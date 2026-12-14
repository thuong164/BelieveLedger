import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BottomNavigationBar from '../BottomNavigationBar';

describe('BottomNavigationBar Pure Vietnamese Mobile Navigation (Milestone R3)', () => {
  it('renders 4 pure Vietnamese navigation tabs for HKD role', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <BottomNavigationBar role="hkd" />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Bàn làm việc/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Sổ sách/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Tín dụng/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Hộp thư/i })).not.toBeNull();

    expect(screen.queryByText('Tổng quan')).toBeNull();
    expect(screen.queryByText('Vốn vay')).toBeNull();
    expect(screen.queryByText('Lịch sử')).toBeNull();
  });

  it('renders 4 pure Vietnamese navigation tabs for Bank role', () => {
    render(
      <MemoryRouter initialEntries={['/bank']}>
        <BottomNavigationBar role="bank" />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Bàn làm việc/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Hồ sơ/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Hàng đợi/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Rủi ro/i })).not.toBeNull();

    expect(screen.queryByText('Tổng quan')).toBeNull();
    expect(screen.queryByText('Yêu cầu')).toBeNull();
  });

  it('renders 4 pure Vietnamese navigation tabs for Tax role', () => {
    render(
      <MemoryRouter initialEntries={['/tax']}>
        <BottomNavigationBar role="tax" />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Bàn làm việc/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Sổ sách/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Tuân thủ/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /Thống kê/i })).not.toBeNull();

    expect(screen.queryByText('Tổng quan')).toBeNull();
    expect(screen.queryByText('Báo cáo')).toBeNull();
  });

  it('applies active styling to the current route', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/bank/risk']}>
        <BottomNavigationBar role="bank" />
      </MemoryRouter>
    );

    const activeLink = container.querySelector('.text-portal-text');
    expect(activeLink).not.toBeNull();
    expect(activeLink?.textContent).toContain('Rủi ro');
  });
});

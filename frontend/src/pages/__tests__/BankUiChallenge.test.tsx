import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import {
  BankBackLink,
  BankHeroHeader,
  BankPrimaryButton,
  BankStatCard,
  BankSearchInput,
  BankComplianceBadge,
  BankShowcaseBanner,
  BankDetailLink,
  BankPill,
} from '../bank/BankUi';
import { BankCompactScore } from '../bank/BankScoreMeter';

describe('Empirical Verification: BankUi Components Normalization to Deep Sapphire Navy Tokens', () => {
  it('BankBackLink renders with semantic portal tokens', () => {
    render(
      <MemoryRouter>
        <BankBackLink to="/bank/profiles" label="Quay lại danh sách hồ sơ" />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: /Quay lại danh sách hồ sơ/i });
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('/bank/profiles');
    expect(link.className).toContain('text-portal-text');
    expect(link.className).toContain('hover:text-portal-primary-hover');
    expect(link.className).not.toContain('teal');
  });

  it('BankHeroHeader renders eyebrow and title accent with portal-* classes', () => {
    render(
      <MemoryRouter>
        <BankHeroHeader
          eyebrow="Hồ sơ tín dụng"
          title="Thẩm định doanh nghiệp"
          titleAccent="An Phát"
          description="Đánh giá năng lực trả nợ theo Thông tư 02"
          backTo="/bank"
          backLabel="Quay lại"
          badge={<span data-testid="test-badge">Badge</span>}
          actions={<button data-testid="test-action">Hành động</button>}
        />
      </MemoryRouter>
    );

    const eyebrow = screen.getByText('Hồ sơ tín dụng');
    expect(eyebrow.className).toContain('border-portal-badge-border');
    expect(eyebrow.className).toContain('bg-portal-badge-bg');
    expect(eyebrow.className).toContain('text-portal-badge-text');

    const accent = screen.getByText('An Phát');
    expect(accent.className).toContain('text-portal-text');

    expect(screen.getByTestId('test-badge')).not.toBeNull();
    expect(screen.getByTestId('test-action')).not.toBeNull();
    expect(screen.getByText('Đánh giá năng lực trả nợ theo Thông tư 02')).not.toBeNull();
  });

  it('BankPrimaryButton renders with portal-primary and portal-primary-text classes', () => {
    const handleClick = vi.fn();
    render(
      <BankPrimaryButton onClick={handleClick} disabled={false}>
        Phê duyệt hồ sơ
      </BankPrimaryButton>
    );

    const button = screen.getByRole('button', { name: /Phê duyệt hồ sơ/i });
    expect(button).not.toBeNull();
    expect(button.className).toContain('bg-portal-primary');
    expect(button.className).toContain('text-portal-primary-text');
    expect(button.className).toContain('hover:bg-portal-primary-hover');
    expect(button.className).not.toContain('teal');

    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('BankStatCard renders with stat-card-bank and expected label and value', () => {
    render(
      <BankStatCard
        label="Dư nợ tín dụng"
        value="1.250.000.000 đ"
        hint="Tăng 12% so với tháng trước"
      />
    );

    const card = screen.getByRole('article', { name: /Dư nợ tín dụng/i });
    expect(card).not.toBeNull();
    expect(card.className).toContain('stat-card-bank');
    expect(screen.getByText('Dư nợ tín dụng')).not.toBeNull();
    expect(screen.getByText('1.250.000.000 đ')).not.toBeNull();
    expect(screen.getByText('Tăng 12% so với tháng trước')).not.toBeNull();
  });

  it('BankSearchInput renders with portal focus ring and border classes', () => {
    const handleChange = vi.fn();
    render(
      <BankSearchInput
        value="Hộ kinh doanh"
        onChange={handleChange}
        placeholder="Tìm kiếm MST..."
      />
    );

    const input = screen.getByPlaceholderText('Tìm kiếm MST...') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.value).toBe('Hộ kinh doanh');
    expect(input.className).toContain('focus:border-portal-primary');
    expect(input.className).toContain('focus:ring-portal-ring/20');
    expect(input.className).not.toContain('teal');

    fireEvent.change(input, { target: { value: '0101234567' } });
    expect(handleChange).toHaveBeenCalledWith('0101234567');
  });

  it('BankComplianceBadge renders with portal-badge tokens and portal-text shield icon', () => {
    render(<BankComplianceBadge label="Tuân thủ Luật TCTD 2024" />);

    const badge = screen.getByText('Tuân thủ Luật TCTD 2024').parentElement;
    expect(badge).not.toBeNull();
    expect(badge?.className).toContain('border-portal-badge-border');
    expect(badge?.className).toContain('bg-portal-badge-bg');
    expect(badge?.className).toContain('text-portal-badge-text');

    const svgIcon = badge?.querySelector('svg');
    expect(svgIcon?.getAttribute('class')).toContain('text-portal-text');
  });

  it('BankShowcaseBanner renders with portal-primary icon box and portal-text label', () => {
    render(
      <BankShowcaseBanner
        icon={Building2}
        label="Chỉ số trọng yếu"
        title="Trung tâm thẩm định chi nhánh"
        stats={<span data-testid="stats-content">Stats</span>}
      />
    );

    const banner = screen.getByLabelText('Chỉ số trọng yếu');
    expect(banner).not.toBeNull();

    const label = screen.getByText('Chỉ số trọng yếu');
    expect(label.className).toContain('text-portal-text');

    const iconBox = banner.querySelector('[aria-hidden="true"]');
    expect(iconBox?.className).toContain('bg-portal-primary');
    expect(iconBox?.className).toContain('text-portal-primary-text');
  });

  it('BankDetailLink renders with portal-badge classes and hover:bg-portal-primary', () => {
    render(
      <MemoryRouter>
        <BankDetailLink to="/bank/profiles/101">Xem chi tiết</BankDetailLink>
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: /Xem chi tiết/i });
    expect(link.className).toContain('border-portal-badge-border');
    expect(link.className).toContain('bg-portal-badge-bg');
    expect(link.className).toContain('text-portal-badge-text');
    expect(link.className).toContain('hover:bg-portal-primary');
    expect(link.className).toContain('hover:text-portal-primary-text');
  });

  it('BankPill maps bank and portal tones to portal badge tokens', () => {
    const { rerender } = render(<BankPill tone="bank">Hạng B</BankPill>);
    let pill = screen.getByText('Hạng B');
    expect(pill.className).toContain('border-portal-badge-border');
    expect(pill.className).toContain('bg-portal-badge-bg');
    expect(pill.className).toContain('text-portal-badge-text');

    rerender(<BankPill tone="portal">Cổng Ngân hàng</BankPill>);
    pill = screen.getByText('Cổng Ngân hàng');
    expect(pill.className).toContain('border-portal-badge-border');
    expect(pill.className).toContain('bg-portal-badge-bg');
    expect(pill.className).toContain('text-portal-badge-text');

    rerender(<BankPill tone="teal">Di sản Teal</BankPill>);
    pill = screen.getByText('Di sản Teal');
    expect(pill.className).toContain('border-portal-badge-border');
    expect(pill.className).toContain('bg-portal-badge-bg');
    expect(pill.className).toContain('text-portal-badge-text');
  });

  it('BankCompactScore renders Hạng B with portal tokens for Bank Portal', () => {
    render(<BankCompactScore label="Điểm tín nhiệm" value={72} max={100} />);

    const meter = screen.getByRole('meter', { name: /Điểm tín nhiệm/i });
    expect(meter).not.toBeNull();
    expect(meter.getAttribute('aria-valuenow')).toBe('72');

    const gradeText = screen.getByText('Hạng B');
    expect(gradeText.className).toContain('text-portal-text');

    const bar = meter.querySelector('.bg-portal-primary');
    expect(bar).not.toBeNull();
  });
});

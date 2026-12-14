import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import HealthPage from '../hkd/HealthPage';
import { api } from '../../api/client';
import { invalidateFinancialCache } from '../../api/queryCache';

vi.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

let mockIsPro = false;
let mockIsPrivacyMasked = false;

vi.mock('../../contexts/DualModeContext', () => ({
  useDualMode: () => ({
    mode: mockIsPro ? 'pro' : 'merchant',
    isPro: mockIsPro,
    isMerchant: !mockIsPro,
    setMode: vi.fn(),
    toggleMode: vi.fn(),
    isPrivacyMasked: mockIsPrivacyMasked,
    togglePrivacyMask: vi.fn(),
    setPrivacyMask: vi.fn(),
  }),
}));

vi.mock('../../hooks/useDualMode', () => ({
  useDualMode: () => ({
    mode: mockIsPro ? 'pro' : 'merchant',
    isPro: mockIsPro,
    isMerchant: !mockIsPro,
    setMode: vi.fn(),
    toggleMode: vi.fn(),
    isPrivacyMasked: mockIsPrivacyMasked,
    togglePrivacyMask: vi.fn(),
    setPrivacyMask: vi.fn(),
  }),
}));

vi.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'light',
    resolvedTheme: 'light',
    setTheme: vi.fn(),
  }),
}));

vi.mock('../../api/client', () => ({
  api: {
    getHealth: vi.fn(),
  },
}));

const mockHealthDataFhs30 = {
  score: 30,
  has_data: true,
  profit_margin_pct: -37.8,
  expense_ratio_pct: 137.8,
  net_cash_flow: -738739310,
  indicators: {
    revenue_stability: { score: 47, weight: 25 },
    liquidity: { score: 0, weight: 25 },
    business_efficiency: { score: 0, weight: 20 },
    financial_discipline: { score: 55, weight: 15 },
    data_quality: { score: 69, weight: 15 },
  },
};

describe('HealthPage Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateFinancialCache();
    mockIsPro = false;
    mockIsPrivacyMasked = false;
  });

  it('renders FHS score and grade correctly, without blacklisted AI slop phrase', async () => {
    vi.mocked(api.getHealth).mockResolvedValue(mockHealthDataFhs30 as any);

    const { container } = render(<HealthPage />);

    await waitFor(() => {
      expect(screen.getByText('Sức khỏe tài chính')).not.toBeNull();
      expect(screen.getByText('30')).not.toBeNull();
      expect(screen.getAllByText(/Rủi ro tài chính cao/).length).toBeGreaterThan(0);
    });

    // Anti-slop check: MUST NOT contain "Điều đáng chú ý" or "đáng chú ý"
    const textContent = container.textContent || '';
    expect(textContent).not.toContain('Điều đáng chú ý');
    expect(textContent).not.toContain('đáng chú ý');

    // Must contain refined title
    expect(screen.getByText('Phát hiện tài chính & Cảnh báo trọng yếu')).not.toBeNull();
  });

  it('calculates next goal step-by-step according to SSOT (30 -> 50 points, needs 20 points)', async () => {
    vi.mocked(api.getHealth).mockResolvedValue(mockHealthDataFhs30 as any);

    render(<HealthPage />);

    await waitFor(() => {
      // With score 30, it needs 50 - 30 = 20 points to reach Grade C
      expect(
        screen.getByText('Cần thêm 20 điểm để đạt Hạng C (Cần chú ý cải thiện).')
      ).not.toBeNull();
    });
  });

  it('classifies red alerts (< 50) and warnings (50 - 64) with proper tone', async () => {
    vi.mocked(api.getHealth).mockResolvedValue(mockHealthDataFhs30 as any);

    const { container } = render(<HealthPage />);

    await waitFor(() => {
      expect(screen.getByText('30')).not.toBeNull();
    });

    // 3 indicators at < 50 should be in Red alert
    expect(container.textContent).toContain('Báo động đỏ');
    // 1 indicator at 55 should be in Cần theo dõi
    expect(container.textContent).toContain('Cần theo dõi');
    // 1 indicator at 69 should be in Điểm tốt
    expect(container.textContent).toContain('Điểm tốt');
  });

  it('masks net cash flow when Privacy Shield is enabled', async () => {
    mockIsPrivacyMasked = true;
    vi.mocked(api.getHealth).mockResolvedValue(mockHealthDataFhs30 as any);

    const { container } = render(<HealthPage />);

    await waitFor(() => {
      expect(screen.getByText('Dòng tiền ròng')).not.toBeNull();
    });

    // When masked, raw formatted number "-738.739.310" should NOT be visible in text
    const text = container.textContent || '';
    expect(text).not.toContain('-738.739.310');
    expect(text).toContain('••••••');
  });

  it('places "Việc nên làm tiếp" before "Chia sẻ với ngân hàng" in DOM order', async () => {
    vi.mocked(api.getHealth).mockResolvedValue(mockHealthDataFhs30 as any);

    const { container } = render(<HealthPage />);

    await waitFor(() => {
      const adviceIndex = container.innerHTML.indexOf('Việc nên làm tiếp');
      const shareIndex = container.innerHTML.indexOf('Chia sẻ với ngân hàng');

      expect(adviceIndex).toBeGreaterThan(-1);
      expect(shareIndex).toBeGreaterThan(-1);
      // "Việc nên làm tiếp" MUST come before "Chia sẻ với ngân hàng"
      expect(adviceIndex).toBeLessThan(shareIndex);
    });
  });

  it('renders formula, key metrics in left card, and action links in unified view', async () => {
    vi.mocked(api.getHealth).mockResolvedValue(mockHealthDataFhs30 as any);

    const { container } = render(<HealthPage />);

    await waitFor(() => {
      // Formula is visible for all users
      expect(screen.getByText(/Công thức tổng hợp FHS/)).not.toBeNull();
      expect(container.textContent).toContain('25%');
      // 3 Key metrics integrated in Left Card
      expect(screen.getByText('Biên lợi nhuận')).not.toBeNull();
      expect(screen.getByText('Tỷ lệ chi phí')).not.toBeNull();
      expect(screen.getByText('Dòng tiền ròng')).not.toBeNull();
      // Action links visible for all users for pillars needing improvement (< 65)
      expect(screen.getByText('Kiểm tra dòng tiền ra')).not.toBeNull();
      expect(screen.getByText('Rà soát chi phí S2a')).not.toBeNull();
      // data_quality has score 69 (>= 65), so it is not in the improvement list
      expect(screen.queryByText('Bổ sung XML hóa đơn')).toBeNull();
      expect(screen.getByText(/Xem tờ trình thẩm định Hộ chiếu tín dụng/)).not.toBeNull();
    });
  });

  it('renders Shell-Intact EmptyState when has_data is false', async () => {
    vi.mocked(api.getHealth).mockResolvedValue({
      score: 0,
      has_data: false,
    } as any);

    render(<HealthPage />);

    await waitFor(() => {
      expect(screen.getByText('Chưa có dữ liệu giao dịch')).not.toBeNull();
      expect(screen.getByText('Kết nối dữ liệu')).not.toBeNull();
    });
  });
});

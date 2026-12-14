import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MaskableAmount } from '../ui/MaskableAmount';
import { DualModeProvider, useDualMode } from '../../contexts/DualModeContext';

// Helper component to toggle privacy mask in tests
const TestHarness: React.FC<{ value: number; maskInitially?: boolean }> = ({
  value,
  maskInitially = false,
}) => {
  const { togglePrivacyMask, isPrivacyMasked } = useDualMode();

  React.useEffect(() => {
    if (maskInitially && !isPrivacyMasked) {
      togglePrivacyMask();
    }
  }, [maskInitially, isPrivacyMasked, togglePrivacyMask]);

  return (
    <div>
      <button onClick={togglePrivacyMask}>Toggle Privacy</button>
      <MaskableAmount value={value} />
    </div>
  );
};

describe('MaskableAmount', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  it('hiển thị số tiền bình thường khi không bật Privacy Mask', () => {
    render(
      <DualModeProvider>
        <MaskableAmount value={150000000} />
      </DualModeProvider>
    );

    expect(screen.getByText('150.000.000 đ')).not.toBeNull();
  });

  it('ẩn số tiền thành chuỗi chấm bảo mật khi bật Privacy Mask', () => {
    render(
      <DualModeProvider>
        <TestHarness value={150000000} maskInitially={true} />
      </DualModeProvider>
    );

    expect(screen.getByText('•••••••• đ')).not.toBeNull();
    expect(screen.queryByText('150.000.000 đ')).toBeNull();
  });

  it('hiển thị số thực khi nhấn giữ (Peek) và che lại khi thả tay', () => {
    vi.useFakeTimers();

    render(
      <DualModeProvider>
        <TestHarness value={250000000} maskInitially={true} />
      </DualModeProvider>
    );

    const amountEl = screen.getByText('•••••••• đ');
    expect(amountEl).not.toBeNull();

    // Nhấn chuột / chạm
    fireEvent.pointerDown(amountEl);

    // Tua thời gian 500ms
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Lúc này đã peek -> hiện số thực
    expect(screen.getByText('250.000.000 đ')).not.toBeNull();

    // Thả chuột
    fireEvent.pointerUp(amountEl);

    // Che lại ngay lập tức
    expect(screen.getByText('•••••••• đ')).not.toBeNull();
  });

  it('hủy timer peek khi vuốt cuộn màn hình (di chuyển con trỏ > 8px)', () => {
    vi.useFakeTimers();

    render(
      <DualModeProvider>
        <TestHarness value={300000000} maskInitially={true} />
      </DualModeProvider>
    );

    const amountEl = screen.getByText('•••••••• đ');
    expect(amountEl).not.toBeNull();

    // Nhấn giữ ở tọa độ (100, 100)
    fireEvent.pointerDown(amountEl, { clientX: 100, clientY: 100 });

    // Tua 200ms (chưa đủ 450ms)
    act(() => {
      vi.advanceTimersByTime(200);
    });

    // Vuốt tay di chuyển đến (100, 120) -> dy = 20 > 8px
    fireEvent.pointerMove(amountEl, { clientX: 100, clientY: 120 });

    // Tua tiếp 300ms (tổng 500ms)
    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Do bị hủy bởi cử chỉ vuốt, số tiền vẫn được che bảo mật
    expect(screen.getByText('•••••••• đ')).not.toBeNull();
    expect(screen.queryByText('300.000.000 đ')).toBeNull();
  });
});

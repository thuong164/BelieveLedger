import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { useToast } from '../ui/Toast';

function ToastTestHarness() {
  const { showToast, ToastContainer } = useToast();

  return (
    <div>
      <button
        onClick={() => showToast({ message: 'Thành công rồi!', variant: 'success' })}
      >
        Trigger Success
      </button>
      <button
        onClick={() => showToast({ message: 'Có lỗi xảy ra!', variant: 'error' })}
      >
        Trigger Error
      </button>
      <button
        onClick={() => showToast({ message: 'Cảnh báo rủi ro!', variant: 'warning' })}
      >
        Trigger Warning
      </button>
      <button
        onClick={() => showToast('Chuỗi đơn giản')}
      >
        Trigger String
      </button>
      <ToastContainer />
    </div>
  );
}

describe('Toast and useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders and displays toast on trigger', () => {
    render(<ToastTestHarness />);

    fireEvent.click(screen.getByText('Trigger Success'));
    expect(screen.getByText('Thành công rồi!')).toBeDefined();

    fireEvent.click(screen.getByText('Trigger Error'));
    expect(screen.getByText('Có lỗi xảy ra!')).toBeDefined();

    fireEvent.click(screen.getByText('Trigger Warning'));
    expect(screen.getByText('Cảnh báo rủi ro!')).toBeDefined();

    fireEvent.click(screen.getByText('Trigger String'));
    expect(screen.getByText('Chuỗi đơn giản')).toBeDefined();
  });

  it('auto-dismisses after 4 seconds', () => {
    render(<ToastTestHarness />);

    fireEvent.click(screen.getByText('Trigger Success'));
    expect(screen.getByText('Thành công rồi!')).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(4100);
    });

    expect(screen.queryByText('Thành công rồi!')).toBeNull();
  });

  it('dismisses when close button clicked', () => {
    render(<ToastTestHarness />);

    fireEvent.click(screen.getByText('Trigger Error'));
    expect(screen.getByText('Có lỗi xảy ra!')).toBeDefined();

    const closeBtn = screen.getByLabelText('Đóng thông báo');
    fireEvent.click(closeBtn);

    expect(screen.queryByText('Có lỗi xảy ra!')).toBeNull();
  });
});

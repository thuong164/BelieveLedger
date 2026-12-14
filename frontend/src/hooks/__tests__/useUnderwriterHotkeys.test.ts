import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useUnderwriterHotkeys } from '../useUnderwriterHotkeys';

describe('useUnderwriterHotkeys', () => {
  const onApprove = vi.fn();
  const onReject = vi.fn();
  const onMarkMissing = vi.fn();
  const onPrevProfile = vi.fn();
  const onNextProfile = vi.fn();
  const onPrint = vi.fn();
  const onCloseModal = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('kích hoạt Alt+A khi gọi onApprove', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onApprove,
        onReject,
        onMarkMissing,
      })
    );

    const event = new KeyboardEvent('keydown', {
      key: 'a',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);

    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onReject).not.toHaveBeenCalled();
  });

  it('kích hoạt Alt+R khi gọi onReject và Alt+M khi gọi onMarkMissing', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onApprove,
        onReject,
        onMarkMissing,
      })
    );

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'r', altKey: true, bubbles: true, cancelable: true })
    );
    expect(onReject).toHaveBeenCalledTimes(1);

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'm', altKey: true, bubbles: true, cancelable: true })
    );
    expect(onMarkMissing).toHaveBeenCalledTimes(1);
  });

  it('kích hoạt [ và ] cho điều hướng hồ sơ', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onPrevProfile,
        onNextProfile,
      })
    );

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: '[', bubbles: true, cancelable: true })
    );
    expect(onPrevProfile).toHaveBeenCalledTimes(1);

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: ']', bubbles: true, cancelable: true })
    );
    expect(onNextProfile).toHaveBeenCalledTimes(1);
  });

  it('kích hoạt Ctrl+P để gọi onPrint', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onPrint,
      })
    );

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, bubbles: true, cancelable: true })
    );
    expect(onPrint).toHaveBeenCalledTimes(1);
  });

  it('bảo vệ IME tiếng Việt: không kích hoạt khi e.isComposing = true', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onApprove,
      })
    );

    const event = new KeyboardEvent('keydown', {
      key: 'a',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, 'isComposing', { value: true });
    window.dispatchEvent(event);

    expect(onApprove).not.toHaveBeenCalled();
  });

  it('bỏ qua phím tắt khi người dùng đang nhập liệu trong input hoặc textarea', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onApprove,
        onPrevProfile,
      })
    );

    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();

    const event = new KeyboardEvent('keydown', {
      key: 'a',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(event);

    expect(onApprove).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });

  it('bỏ qua phím tắt khi người dùng đang nhập liệu trong phần tử con của contenteditable hoặc role=textbox', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onApprove,
        onPrevProfile,
      })
    );

    const editor = document.createElement('div');
    editor.setAttribute('contenteditable', 'true');
    const childSpan = document.createElement('span');
    editor.appendChild(childSpan);
    document.body.appendChild(editor);

    const event = new KeyboardEvent('keydown', {
      key: 'a',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    childSpan.dispatchEvent(event);

    expect(onApprove).not.toHaveBeenCalled();
    document.body.removeChild(editor);
  });

  it('hỗ trợ macOS Option modifier khi hệ điều hành đổi key thành ký tự đặc biệt (dựa trên e.code)', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onApprove,
        onReject,
        onPrevProfile,
      })
    );

    // On macOS, Option+A produces 'å' with code 'KeyA'
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'å',
        code: 'KeyA',
        altKey: true,
        bubbles: true,
        cancelable: true,
      })
    );
    expect(onApprove).toHaveBeenCalledTimes(1);

    // On macOS, Option+R produces '®' with code 'KeyR'
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: '®',
        code: 'KeyR',
        altKey: true,
        bubbles: true,
        cancelable: true,
      })
    );
    expect(onReject).toHaveBeenCalledTimes(1);

    // BracketLeft with code
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: '[',
        code: 'BracketLeft',
        bubbles: true,
        cancelable: true,
      })
    );
    expect(onPrevProfile).toHaveBeenCalledTimes(1);
  });

  it('bỏ qua phím tắt khi modal đang mở, ngoại trừ phím Escape để đóng modal', () => {
    renderHook(() =>
      useUnderwriterHotkeys({
        onApprove,
        onCloseModal,
        isModalOpen: true,
      })
    );

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'a', altKey: true, bubbles: true, cancelable: true })
    );
    expect(onApprove).not.toHaveBeenCalled();

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    );
    expect(onCloseModal).toHaveBeenCalledTimes(1);
  });
});

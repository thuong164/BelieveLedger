import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { renderHook, act } from '@testing-library/react';
import {
  DualModeProvider,
  useDualMode,
  STORAGE_KEY_MODE,
  STORAGE_KEY_TIMESTAMP,
  STORAGE_KEY_PRIVACY,
  PRO_TIMEOUT_MS,
} from '../DualModeContext';

describe('DualModeContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('khởi tạo mặc định ở merchant mode và privacy không che', () => {
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <DualModeProvider>{children}</DualModeProvider>
    );

    const { result } = renderHook(() => useDualMode(), { wrapper });

    expect(result.current.mode).toBe('merchant');
    expect(result.current.isMerchant).toBe(true);
    expect(result.current.isPro).toBe(false);
    expect(result.current.isPrivacyMasked).toBe(false);
  });

  it('chuyển đổi qua lại giữa merchant và pro mode và lưu vào localStorage', () => {
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <DualModeProvider>{children}</DualModeProvider>
    );

    const { result } = renderHook(() => useDualMode(), { wrapper });

    act(() => {
      result.current.toggleMode();
    });

    expect(result.current.mode).toBe('pro');
    expect(result.current.isPro).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY_MODE)).toBe('pro');
    expect(localStorage.getItem(STORAGE_KEY_TIMESTAMP)).toBeTruthy();

    act(() => {
      result.current.toggleMode();
    });

    expect(result.current.mode).toBe('merchant');
    expect(result.current.isMerchant).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY_MODE)).toBe('merchant');
    expect(localStorage.getItem(STORAGE_KEY_TIMESTAMP)).toBeNull();
  });

  it('tự động hoàn nguyên về merchant mode nếu pro mode đã mở quá 30 phút', () => {
    const pastTimestamp = Date.now() - (PRO_TIMEOUT_MS + 60000); // 31 phút trước
    localStorage.setItem(STORAGE_KEY_MODE, 'pro');
    localStorage.setItem(STORAGE_KEY_TIMESTAMP, pastTimestamp.toString());

    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <DualModeProvider>{children}</DualModeProvider>
    );

    const { result } = renderHook(() => useDualMode(), { wrapper });

    expect(result.current.mode).toBe('merchant');
    expect(result.current.isMerchant).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY_MODE)).toBe('merchant');
    expect(localStorage.getItem(STORAGE_KEY_TIMESTAMP)).toBeNull();
  });

  it('bật tắt Khiên Riêng Tư Toàn Cục và lưu vào localStorage', () => {
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <DualModeProvider>{children}</DualModeProvider>
    );

    const { result } = renderHook(() => useDualMode(), { wrapper });

    act(() => {
      result.current.togglePrivacyMask();
    });

    expect(result.current.isPrivacyMasked).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY_PRIVACY)).toBe('true');

    act(() => {
      result.current.togglePrivacyMask();
    });

    expect(result.current.isPrivacyMasked).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY_PRIVACY)).toBe('false');
  });

  it('test_pro_mode_broadcast_channel_sync: đồng bộ trạng thái chế độ và khiên riêng tư từ tab khác', () => {
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <DualModeProvider>{children}</DualModeProvider>
    );

    const { result } = renderHook(() => useDualMode(), { wrapper });
    expect(result.current.mode).toBe('merchant');
    expect(result.current.isPrivacyMasked).toBe(false);

    // Kiểm tra đồng bộ đa tab qua StorageEvent
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: STORAGE_KEY_MODE,
          newValue: 'pro',
        })
      );
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: STORAGE_KEY_PRIVACY,
          newValue: 'true',
        })
      );
    });

    expect(result.current.mode).toBe('pro');
    expect(result.current.isPro).toBe(true);
    expect(result.current.isPrivacyMasked).toBe(true);

    // Đồng bộ hoàn nguyên về merchant mode
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: STORAGE_KEY_MODE,
          newValue: 'merchant',
        })
      );
    });

    expect(result.current.mode).toBe('merchant');
    expect(result.current.isMerchant).toBe(true);
  });

  it('kiểm chứng nhận tin nhắn trực tiếp qua BroadcastChannel.onmessage', () => {
    const channelEvents = {
      onmessage: null as ((ev: any) => void) | null,
    };
    class MockBroadcastChannel {
      name: string;
      set onmessage(handler: ((ev: any) => void) | null) {
        channelEvents.onmessage = handler;
      }
      get onmessage() {
        return channelEvents.onmessage;
      }
      constructor(name: string) {
        this.name = name;
      }
      close() {}
      postMessage() {}
    }
    const originalBC = (window as any).BroadcastChannel;
    (window as any).BroadcastChannel = MockBroadcastChannel;

    try {
      const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
        <DualModeProvider>{children}</DualModeProvider>
      );

      const { result } = renderHook(() => useDualMode(), { wrapper });
      expect(result.current.mode).toBe('merchant');

      // Giả lập tab khác phát message MODE_CHANGE qua BroadcastChannel
      act(() => {
        channelEvents.onmessage?.({
          data: { type: 'MODE_CHANGE', mode: 'pro' },
        });
      });
      expect(result.current.mode).toBe('pro');

      // Giả lập tab khác phát message PRIVACY_CHANGE qua BroadcastChannel
      act(() => {
        channelEvents.onmessage?.({
          data: { type: 'PRIVACY_CHANGE', isMasked: true },
        });
      });
      expect(result.current.isPrivacyMasked).toBe(true);
    } finally {
      (window as any).BroadcastChannel = originalBC;
    }
  });
});


import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';

export type ViewMode = 'merchant' | 'pro';

export interface DualModeContextType {
  mode: ViewMode;
  isPro: boolean;
  isMerchant: boolean;
  setMode: (mode: ViewMode) => void;
  toggleMode: () => void;
  isPrivacyMasked: boolean;
  togglePrivacyMask: () => void;
  setPrivacyMask: (masked: boolean) => void;
}

export const STORAGE_KEY_MODE = 'believeledger_hkd_view_mode';
export const STORAGE_KEY_TIMESTAMP = 'believeledger_hkd_pro_timestamp';
export const STORAGE_KEY_PRIVACY = 'believeledger_privacy_shield';
export const PRO_TIMEOUT_MS = 30 * 60 * 1000; // 30 phút tự động hoàn nguyên về Merchant Mode
export const SYNC_CHANNEL_NAME = 'believeledger_hkd_mode_channel';

const DualModeContext = createContext<DualModeContextType | undefined>(undefined);

export const DualModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Khởi tạo trạng thái Chế độ hiển thị kèm kiểm tra timeout 30 phút
  const [mode, setModeState] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MODE);
      const lastActive = localStorage.getItem(STORAGE_KEY_TIMESTAMP);
      if (saved === 'pro' && lastActive) {
        if (Date.now() - parseInt(lastActive, 10) > PRO_TIMEOUT_MS) {
          localStorage.setItem(STORAGE_KEY_MODE, 'merchant');
          localStorage.removeItem(STORAGE_KEY_TIMESTAMP);
          return 'merchant';
        }
      }
      return saved === 'pro' ? 'pro' : 'merchant';
    } catch {
      return 'merchant';
    }
  });

  // 2. Khởi tạo trạng thái Khiên Riêng Tư Toàn Cục (Privacy Shield)
  const [isPrivacyMasked, setIsPrivacyMasked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PRIVACY) === 'true';
    } catch {
      return false;
    }
  });

  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  // 3. Thiết lập BroadcastChannel & Đồng bộ đa Tab
  useEffect(() => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      broadcastChannelRef.current = channel;
      channel.onmessage = (event) => {
        if (event.data?.type === 'MODE_CHANGE') {
          setModeState(event.data.mode);
        } else if (event.data?.type === 'PRIVACY_CHANGE') {
          setIsPrivacyMasked(event.data.isMasked);
        }
      };
      return () => {
        channel.close();
      };
    }
  }, []);

  // 4. Lắng nghe Storage Event dự phòng khi trình duyệt không hỗ trợ BroadcastChannel
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_MODE && (e.newValue === 'merchant' || e.newValue === 'pro')) {
        setModeState(e.newValue);
      }
      if (e.key === STORAGE_KEY_PRIVACY) {
        setIsPrivacyMasked(e.newValue === 'true');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // 5. Timer tự động chuyển về 'merchant' sau 30 phút không thao tác khi ở Pro Mode
  useEffect(() => {
    if (mode !== 'pro') return;

    const checkTimeout = () => {
      try {
        const lastActive = localStorage.getItem(STORAGE_KEY_TIMESTAMP);
        if (lastActive && Date.now() - parseInt(lastActive, 10) >= PRO_TIMEOUT_MS) {
          setModeState('merchant');
          localStorage.setItem(STORAGE_KEY_MODE, 'merchant');
          localStorage.removeItem(STORAGE_KEY_TIMESTAMP);
          broadcastChannelRef.current?.postMessage({ type: 'MODE_CHANGE', mode: 'merchant' });
        }
      } catch {}
    };

    const intervalId = setInterval(checkTimeout, 30000); // Quét mỗi 30s
    return () => clearInterval(intervalId);
  }, [mode]);

  // Cập nhật timestamp hoạt động khi có tương tác người dùng trong Pro mode
  useEffect(() => {
    if (mode !== 'pro') return;

    const refreshTimestamp = () => {
      try {
        localStorage.setItem(STORAGE_KEY_TIMESTAMP, Date.now().toString());
      } catch {}
    };

    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, refreshTimestamp, { passive: true }));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, refreshTimestamp));
    };
  }, [mode]);

  const setMode = useCallback((newMode: ViewMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem(STORAGE_KEY_MODE, newMode);
      if (newMode === 'pro') {
        localStorage.setItem(STORAGE_KEY_TIMESTAMP, Date.now().toString());
      } else {
        localStorage.removeItem(STORAGE_KEY_TIMESTAMP);
      }
      broadcastChannelRef.current?.postMessage({ type: 'MODE_CHANGE', mode: newMode });
    } catch {}
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === 'merchant' ? 'pro' : 'merchant');
  }, [mode, setMode]);

  const setPrivacyMask = useCallback((masked: boolean) => {
    setIsPrivacyMasked(masked);
    try {
      localStorage.setItem(STORAGE_KEY_PRIVACY, masked ? 'true' : 'false');
      broadcastChannelRef.current?.postMessage({ type: 'PRIVACY_CHANGE', isMasked: masked });
    } catch {}
  }, []);

  const togglePrivacyMask = useCallback(() => {
    setPrivacyMask(!isPrivacyMasked);
  }, [isPrivacyMasked, setPrivacyMask]);

  const value = useMemo(
    () => ({
      mode,
      isPro: mode === 'pro',
      isMerchant: mode === 'merchant',
      setMode,
      toggleMode,
      isPrivacyMasked,
      togglePrivacyMask,
      setPrivacyMask,
    }),
    [mode, setMode, toggleMode, isPrivacyMasked, togglePrivacyMask, setPrivacyMask]
  );

  return <DualModeContext.Provider value={value}>{children}</DualModeContext.Provider>;
};

export const useDualMode = (): DualModeContextType => {
  const context = useContext(DualModeContext);
  if (!context) {
    throw new Error('useDualMode must be used within a DualModeProvider');
  }
  return context;
};

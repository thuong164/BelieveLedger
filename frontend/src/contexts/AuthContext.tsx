import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, AUTH_EXPIRED_EVENT, type User } from '../api/client';
import { clearAllCache } from '../api/queryCache';

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: Record<string, string>) => Promise<User>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

const USER_STORAGE_KEY = 'believeledger_user';

function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  if (!api.getToken()) return null;
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getStoredUser);
  const [loading, setLoading] = useState(() => {
    const token = api.getToken();
    const stored = getStoredUser();
    // Nếu có token VÀ đã có stored user -> render ngay lập tức, không đợi mạng
    return Boolean(token && !stored);
  });

  useEffect(() => {
    // Token hết hạn giữa phiên → xóa cache và logout tập trung (xem client.ts request())
    const onExpired = () => {
      clearAllCache();
      try { sessionStorage.removeItem(USER_STORAGE_KEY); } catch {}
      setUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  useEffect(() => {
    const token = api.getToken();
    if (!token) {
      setLoading(false);
      setUser(null);
      try { sessionStorage.removeItem(USER_STORAGE_KEY); } catch {}
      return;
    }

    // Stale-While-Revalidate: Kiểm tra api.me() ngầm để cập nhật dữ liệu mới nhất hoặc phát hiện token hết hạn
    api.me()
      .then((freshUser) => {
        setUser(freshUser);
        try { sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(freshUser)); } catch {}
      })
      .catch(() => {
        clearAllCache();
        api.setToken(null);
        try { sessionStorage.removeItem(USER_STORAGE_KEY); } catch {}
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    clearAllCache();
    const res = await api.login(email, password);
    api.setToken(res.access_token);
    try { sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user)); } catch {}
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (data: Record<string, string>) => {
    clearAllCache();
    const res = await api.register(data);
    api.setToken(res.access_token);
    try { sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user)); } catch {}
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    clearAllCache();
    api.setToken(null);
    try { sessionStorage.removeItem(USER_STORAGE_KEY); } catch {}
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}


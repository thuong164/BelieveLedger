import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, type BankOrg } from '../api/client';
import { fetchCached, getCachedData } from '../api/queryCache';
import { useAuth } from '../hooks/useAuth';

const STORAGE_KEY = 'believeledger:bank-org-id';

interface BankOrgContextValue {
  orgs: BankOrg[];
  activeOrg: BankOrg | null;
  loading: boolean;
  setActiveOrgId: (id: number) => void;
  reloadOrgs: (force?: boolean) => Promise<void>;
}

export const BankOrgContext = createContext<BankOrgContextValue | null>(null);

export function BankOrgProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const initialCached = getCachedData<BankOrg[]>('bank-organizations');
  const [orgs, setOrgs] = useState<BankOrg[]>(() => initialCached ?? []);
  const [activeOrgId, setActiveOrgIdState] = useState<number | null>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? Number(raw) : null;
  });
  const [loading, setLoading] = useState(() => {
    if (initialCached && initialCached.length > 0) return false;
    return Boolean(!user || user.role === 'bank');
  });

  const applyActiveOrg = useCallback((list: BankOrg[]) => {
    if (!list.length) {
      api.setBankOrgId(null);
      setActiveOrgIdState(null);
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const savedId = localStorage.getItem(STORAGE_KEY);
    const existing = savedId ? list.find(o => o.id === Number(savedId)) : null;
    const next = existing || list[0];
    api.setBankOrgId(next.id);
    setActiveOrgIdState(next.id);
    localStorage.setItem(STORAGE_KEY, String(next.id));
  }, []);

  const reloadOrgs = useCallback(async (force = false) => {
    if (user?.role !== 'bank') {
      setOrgs([]);
      api.setBankOrgId(null);
      setActiveOrgIdState(null);
      setLoading(false);
      return;
    }
    const cached = getCachedData<BankOrg[]>('bank-organizations');
    if (cached && cached.length > 0 && !force) {
      setOrgs(cached);
      applyActiveOrg(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const list = await fetchCached('bank-organizations', () => api.bankOrganizations(), { force });
      setOrgs(list);
      applyActiveOrg(list);
    } catch {
      if (!cached) setOrgs([]);
    } finally {
      setLoading(false);
    }
  }, [user?.role, applyActiveOrg]);

  const lastUserKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const userKey = user ? `${user.id}:${user.role}` : 'no-user';
    const isFirstRun = lastUserKeyRef.current === null;
    const hasUserChanged = lastUserKeyRef.current !== userKey;
    lastUserKeyRef.current = userKey;

    if (isFirstRun) {
      reloadOrgs(false);
    } else if (hasUserChanged) {
      reloadOrgs(true);
    }
  }, [user?.id, user?.role, reloadOrgs]);

  const setActiveOrgId = useCallback((id: number) => {
    const org = orgs.find(o => o.id === id);
    if (!org) return;
    api.setBankOrgId(id);
    setActiveOrgIdState(id);
    localStorage.setItem(STORAGE_KEY, String(id));
  }, [orgs]);

  const activeOrg = orgs.find(o => o.id === activeOrgId) ?? null;

  const value = useMemo(
    () => ({ orgs, activeOrg, loading, setActiveOrgId, reloadOrgs }),
    [orgs, activeOrg, loading, setActiveOrgId, reloadOrgs]
  );

  return (
    <BankOrgContext.Provider value={value}>
      {children}
    </BankOrgContext.Provider>
  );
}

export function useBankOrg() {
  const ctx = useContext(BankOrgContext);
  if (!ctx) throw new Error('useBankOrg must be used within BankOrgProvider');
  return ctx;
}

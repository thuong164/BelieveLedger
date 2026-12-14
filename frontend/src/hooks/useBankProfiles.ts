import { useState, useEffect, useCallback, useRef, useContext } from 'react';
import { api } from '../api/client';
import { fetchCached, getCachedData } from '../api/queryCache';
import { BankOrgContext } from '../contexts/BankOrgContext';
import { dedupeProfilesByOwner, type BankProfile } from '../pages/bank/shared';

export function useBankProfiles(
  activeOrgId?: string | number,
  options?: { orgLoading?: boolean; enabled?: boolean }
) {
  const orgCtx = typeof BankOrgContext !== 'undefined' && BankOrgContext ? useContext(BankOrgContext) : null;
  const isOrgLoading = options?.orgLoading ?? orgCtx?.loading ?? false;
  const isEnabled = options?.enabled !== false;

  const cacheKey = activeOrgId ? `bank-profiles:${activeOrgId}` : null;
  const initialCached = cacheKey ? getCachedData<BankProfile[]>(cacheKey) : undefined;
  const hasWarmCache = Boolean(initialCached && initialCached.length > 0);

  const [profiles, setProfiles] = useState<BankProfile[]>(() =>
    initialCached ? dedupeProfilesByOwner(initialCached) : []
  );
  const [loading, setLoading] = useState(() => {
    if (hasWarmCache) return false;
    if (!activeOrgId) return Boolean(isOrgLoading);
    return isEnabled;
  });
  const [error, setError] = useState<Error | null>(null);
  const activeRequestRef = useRef(0);
  const isOrgLoadingRef = useRef(isOrgLoading);
  isOrgLoadingRef.current = isOrgLoading;

  // Sync state when activeOrgId is unset
  useEffect(() => {
    if (!activeOrgId) {
      setProfiles([]);
      setLoading(Boolean(isOrgLoading));
    }
  }, [activeOrgId, isOrgLoading]);

  const load = useCallback((force = false) => {
    if (!activeOrgId) {
      setLoading(Boolean(isOrgLoadingRef.current));
      return;
    }
    if (!isEnabled) {
      // If disabled but cached data exists, populate it without network fetch
      const key = `bank-profiles:${activeOrgId}`;
      const cached = getCachedData<BankProfile[]>(key);
      if (cached && cached.length > 0) {
        setProfiles(dedupeProfilesByOwner(cached));
      }
      setLoading(false);
      return;
    }

    const reqId = ++activeRequestRef.current;
    const key = `bank-profiles:${activeOrgId}`;
    const cached = getCachedData<BankProfile[]>(key);
    if (!cached || force) {
      setLoading(true);
    } else {
      setProfiles(dedupeProfilesByOwner(cached));
      setLoading(false);
    }
    setError(null);
    fetchCached(key, () => api.bankProfiles(), { force })
      .then((p) => {
        if (reqId !== activeRequestRef.current) return;
        setProfiles(dedupeProfilesByOwner(p));
      })
      .catch((err) => {
        if (reqId !== activeRequestRef.current) return;
        setError(err instanceof Error ? err : new Error(String(err)));
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) {
          setLoading(false);
        }
      });
  }, [activeOrgId, isEnabled]);

  const reload = useCallback(() => {
    load(true);
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  return { profiles, loading, error, reload };
}

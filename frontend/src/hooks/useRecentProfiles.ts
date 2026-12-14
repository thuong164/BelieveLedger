import { useState, useEffect, useCallback } from 'react';

export interface RecentProfileItem {
  id: number;
  name: string;
  business?: string;
  taxCode?: string;
  hasRiskAlert?: boolean;
  missingDocs?: boolean;
  viewedAt: number;
}

const STORAGE_PREFIX = 'believeledger:bank_recent_profiles:';
const MAX_RECENT = 6;

function getStorageKey(activeOrgId?: string | number): string | null {
  return activeOrgId ? `${STORAGE_PREFIX}${activeOrgId}` : null;
}

function loadRecent(storageKey: string | null): RecentProfileItem[] {
  if (!storageKey || typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function useRecentProfiles(activeOrgId?: string | number) {
  const [recentProfiles, setRecentProfiles] = useState<RecentProfileItem[]>(() => {
    return loadRecent(getStorageKey(activeOrgId));
  });

  useEffect(() => {
    setRecentProfiles(loadRecent(getStorageKey(activeOrgId)));
  }, [activeOrgId]);

  const addRecentProfile = useCallback(
    (profile: Omit<RecentProfileItem, 'viewedAt'>) => {
      const storageKey = getStorageKey(activeOrgId);
      if (!storageKey || typeof window === 'undefined') return;

      setRecentProfiles((prev) => {
        const filtered = prev.filter((p) => p.id !== profile.id);
        const next: RecentProfileItem[] = [
          { ...profile, viewedAt: Date.now() },
          ...filtered,
        ].slice(0, MAX_RECENT);

        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore quota error
        }

        return next;
      });
    },
    [activeOrgId]
  );

  const clearRecentProfiles = useCallback(() => {
    const storageKey = getStorageKey(activeOrgId);
    if (storageKey && typeof window !== 'undefined') {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
    }
    setRecentProfiles([]);
  }, [activeOrgId]);

  return { recentProfiles, addRecentProfile, clearRecentProfiles };
}

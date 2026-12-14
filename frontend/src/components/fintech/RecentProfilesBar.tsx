import { Link } from 'react-router-dom';
import { Clock, AlertTriangle, FileWarning, CheckCircle2 } from 'lucide-react';
import { useRecentProfiles } from '../../hooks/useRecentProfiles';
import { initials } from '../../pages/bank/shared';

export interface RecentProfilesBarProps {
  activeOrgId?: string | number;
  currentOwnerId?: number;
}

export function RecentProfilesBar({ activeOrgId, currentOwnerId }: RecentProfilesBarProps) {
  const { recentProfiles } = useRecentProfiles(activeOrgId);

  if (!recentProfiles.length) return null;

  return (
    <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none text-xs">
      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-semibold shrink-0 pl-0.5">
        <Clock size={13} className="text-portal-text" />
        <span className="text-[0.6875rem] uppercase tracking-wider">Gần đây:</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {recentProfiles.map((p) => {
          const isCurrent = currentOwnerId === p.id;
          const label = p.business || p.name;
          return (
            <Link
              key={p.id}
              to={`/bank/profiles/${p.id}`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs no-underline transition-colors ${
                isCurrent
                  ? 'bg-portal-light border-portal-border-strong text-portal-text font-bold shadow-2xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-portal-border-strong hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
              title={`${label} ${p.taxCode ? `(MST: ${p.taxCode})` : ''}`}
            >
              <span className="w-4 h-4 rounded-full bg-portal-badge-bg border border-portal-badge-border text-portal-badge-text text-[0.625rem] font-bold flex items-center justify-center shrink-0">
                {initials(p.name)}
              </span>
              <span className="max-w-[120px] truncate">{label}</span>
              {p.taxCode && (
                <span className="text-[0.625rem] font-mono text-slate-400 dark:text-slate-500 hidden sm:inline">
                  {p.taxCode}
                </span>
              )}
              {p.hasRiskAlert ? (
                <span title="Có cảnh báo" className="inline-flex"><AlertTriangle size={11} className="text-red-500 shrink-0" /></span>
              ) : p.missingDocs ? (
                <span title="Thiếu hồ sơ" className="inline-flex"><FileWarning size={11} className="text-amber-500 shrink-0" /></span>
              ) : (
                <span title="Sẵn sàng" className="inline-flex"><CheckCircle2 size={11} className="text-emerald-500 shrink-0" /></span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default RecentProfilesBar;

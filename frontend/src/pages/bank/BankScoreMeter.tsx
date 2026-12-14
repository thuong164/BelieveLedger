import FintechScoreMeter from '../../components/fintech/FintechScoreMeter';

export default function BankScoreMeter({
  label,
  value,
  suffix = '',
  showTiers = true,
}: {
  label: string;
  value: number;
  suffix?: string;
  showTiers?: boolean;
}) {
  return <FintechScoreMeter label={label} value={value} suffix={suffix} variant="bank" showTiers={showTiers} />;
}

/** Compact meter for dense appraisal headers - tránh nhãn hạng chen cùng một hàng. */
export function BankCompactScore({
  label,
  value,
  max = 100,
}: {
  label: string;
  value: number;
  max?: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const rounded = Math.round(value);
  const grade =
    value >= 80 ? { text: 'Hạng A', tone: 'text-emerald-700 dark:text-emerald-400' }
    : value >= 65 ? { text: 'Hạng B', tone: 'text-portal-text' }
    : value >= 45 ? { text: 'Hạng C', tone: 'text-amber-700 dark:text-amber-400' }
    : { text: 'Hạng D', tone: 'text-red-700 dark:text-red-400' };
  const bar =
    value >= 80 ? 'bg-emerald-600'
    : value >= 65 ? 'bg-portal-primary'
    : value >= 45 ? 'bg-amber-500'
    : 'bg-red-500';

  return (
    <div className="w-full space-y-2" role="meter" aria-label={label} aria-valuenow={rounded} aria-valuemin={0} aria-valuemax={max}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <span className={`text-[0.6875rem] font-bold ${grade.tone}`}>{grade.text}</span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <strong className={`text-2xl font-mono font-bold tabular-nums leading-none ${grade.tone}`}>
          {rounded}
          <span className="text-sm font-semibold text-slate-400">/{max}</span>
        </strong>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

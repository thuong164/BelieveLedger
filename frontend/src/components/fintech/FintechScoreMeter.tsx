import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { getCreditRatingTier } from '../../constants/labels';

interface Props {
  label: string;
  value: number;
  max?: number;
  suffix?: string;
  variant?: 'bank' | 'tax' | 'hkd';
  showTiers?: boolean;
}

export default function FintechScoreMeter({
  label,
  value,
  max = 100,
  suffix = '',
  variant = 'bank',
  showTiers = true,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLElement>(null);
  const [isTableView, setIsTableView] = useState(false);

  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const tierMeta = getCreditRatingTier(value);
  const tone =
    tierMeta.grade === 'A' ? 'tier-1' : tierMeta.grade === 'B' ? 'tier-2' : tierMeta.grade === 'C' ? 'tier-3' : 'tier-4';
  const tierLabel = tierMeta.meterLabel;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          noReduce: '(prefers-reduced-motion: no-preference)',
          reduce: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { reduce } = context.conditions!;

          if (reduce) {
            if (fillRef.current) fillRef.current.style.width = `${pct}%`;
            if (numRef.current) {
              numRef.current.textContent = `${value.toFixed(value % 1 === 0 ? 0 : 1)}${suffix}`;
            }
            return;
          }

          // 1. Animate Width
          gsap.fromTo(
            fillRef.current,
            { width: '0%' },
            { width: `${pct}%`, duration: 0.85, ease: 'power2.out' }
          );
          // 2. Animate Numeric Counter
          const counterObj = { val: 0 };
          gsap.to(counterObj, {
            val: value,
            duration: 0.85,
            ease: 'power2.out',
            onUpdate: () => {
              if (numRef.current) {
                numRef.current.textContent = `${counterObj.val.toFixed(
                  value % 1 === 0 ? 0 : 1
                )}${suffix}`;
              }
            },
          });
        }
      );

      return () => mm.revert();
    },
    { dependencies: [value, pct], scope: containerRef }
  );

  const fillBg =
    variant === 'tax'
      ? tone === 'tier-1'
        ? 'bg-amber-600 dark:bg-amber-500'
        : tone === 'tier-2'
        ? 'bg-amber-500 dark:bg-amber-400'
        : tone === 'tier-3'
        ? 'bg-amber-400'
        : 'bg-red-500'
      : variant === 'bank'
      ? tone === 'tier-1'
        ? 'bg-emerald-600'
        : tone === 'tier-2'
        ? 'bg-portal-primary'
        : tone === 'tier-3'
        ? 'bg-amber-500'
        : 'bg-red-500'
      : tone === 'tier-1'
      ? 'bg-emerald-600'
      : tone === 'tier-2'
      ? 'bg-emerald-500'
      : tone === 'tier-3'
      ? 'bg-amber-500'
      : 'bg-red-500';

  const textTone =
    variant === 'tax'
      ? tone === 'tier-1'
        ? 'text-amber-800 dark:text-amber-300'
        : tone === 'tier-2'
        ? 'text-amber-700 dark:text-amber-400'
        : tone === 'tier-3'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400'
      : variant === 'bank'
      ? tone === 'tier-1'
        ? 'text-emerald-700 dark:text-emerald-400'
        : tone === 'tier-2'
        ? 'text-portal-text'
        : tone === 'tier-3'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-red-700 dark:text-red-400'
      : tone === 'tier-1'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'tier-2'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'tier-3'
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-red-700 dark:text-red-400';

  return (
    <div
      ref={containerRef}
      className="w-full space-y-1.5"
    >
      <div className="flex justify-between items-center text-xs">
        <span className="font-semibold text-ink-secondary">{label}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsTableView(!isTableView)}
            className="text-[0.625rem] underline text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none focus:ring-1 focus:ring-portal-ring rounded"
          >
            {isTableView ? 'Ẩn bảng' : 'Xem bảng dữ liệu'}
          </button>
          {!isTableView && (
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {showTiers && (
                <span className="text-[0.6875rem] text-muted font-medium">[{tierLabel}]</span>
              )}
              <strong ref={numRef} className={`font-mono text-sm font-bold tracking-tight ${textTone}`}>
                {value}{suffix}
              </strong>
            </div>
          )}
        </div>
      </div>
      
      {isTableView ? (
        <table className="w-full text-left text-xs border border-slate-200 dark:border-slate-800 rounded mt-2">
          <thead className="bg-slate-50 dark:bg-slate-900/50">
            <tr>
              <th scope="col" className="p-2 border-b border-slate-200 dark:border-slate-800">Chỉ số</th>
              <th scope="col" className="p-2 border-b border-slate-200 dark:border-slate-800 text-right">Giá trị</th>
              {showTiers && <th scope="col" className="p-2 border-b border-slate-200 dark:border-slate-800 text-right">Mức/Tier</th>}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="p-2">{label}</td>
              <td className="p-2 text-right font-mono font-bold">{value}{suffix}</td>
              {showTiers && <td className="p-2 text-right">{tierLabel}</td>}
            </tr>
          </tbody>
        </table>
      ) : (
        <div 
          className="h-2 rounded-full bg-surface-sunken overflow-hidden border border-border"
          role="meter"
          aria-label={label}
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        >
          <span ref={fillRef} className={`block h-full rounded-full transition-colors ${fillBg}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}


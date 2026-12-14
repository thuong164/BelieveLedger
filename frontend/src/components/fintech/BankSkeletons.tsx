/**
 * BelieveLedger - Standard Micro-Skeletons for Slot-Based Progressive Loading (Zero CLS).
 * Card bezels are mounted at Tier 0; internal skeletons maintain rigid min-heights.
 */

export interface SlotMetricSkeletonProps {
  size?: 'sm' | 'md' | 'lg' | 'inline';
  className?: string;
  'aria-label'?: string;
}

export function SlotMetricSkeleton({
  size = 'md',
  className = '',
  'aria-label': ariaLabel = 'Đang tải...',
}: SlotMetricSkeletonProps) {
  const sizeClasses = {
    sm: 'h-4 w-12 rounded',
    md: 'h-6 w-20 rounded-md',
    lg: 'h-8 w-24 rounded-lg',
    inline: 'h-[1.15em] w-14 rounded align-middle',
  };

  return (
    <span
      role="status"
      aria-label={ariaLabel}
      className={`inline-block animate-pulse bg-slate-200 dark:bg-slate-700 ${sizeClasses[size]} ${className}`}
    />
  );
}

export const SlotValueSkeleton = SlotMetricSkeleton;

export function SlotHeroHeaderSkeleton() {
  return (
    <div className="inline-block h-8 sm:h-9 w-64 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
  );
}

export function SlotKpiCardSkeleton() {
  return (
    <div className="min-h-[140px] flex flex-col justify-between p-4 sm:p-5">
      <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
      <div className="h-8 w-36 rounded bg-slate-200 dark:bg-slate-800 animate-pulse my-2" />
      <div className="h-3 w-44 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
    </div>
  );
}

export function SlotRiskSignalSkeleton() {
  return (
    <div
      className="min-h-[96px] flex flex-col justify-between p-4"
      style={{ contain: 'layout' }}
    >
      <div className="flex items-center justify-between">
        <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-4 w-12 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
      <div className="h-3 w-48 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
    </div>
  );
}

export function SlotFinancialTableSkeleton() {
  return (
    <div className="min-h-[480px] p-6 space-y-4">
      <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
      <div className="space-y-3 pt-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/60">
            <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SlotProfileHeroSkeleton() {
  return (
    <div className="min-h-[160px] p-5 sm:p-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="flex gap-4 lg:col-span-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-6 w-44 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
      <div className="lg:col-span-5 flex flex-col justify-center space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div className="h-14 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-14 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="h-10 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
      <div className="lg:col-span-3 flex flex-col justify-between space-y-2">
        <div className="h-12 w-24 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-10 w-full rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    </div>
  );
}

export interface SlotTableRowsSkeletonProps {
  cols: number;
  rows?: number;
  alignConfig?: Array<'left' | 'center' | 'right'>;
  className?: string;
}

export function SlotTableRowsSkeleton({
  cols,
  rows = 5,
  alignConfig,
  className,
}: SlotTableRowsSkeletonProps) {
  return (
    <tbody aria-busy="true" className={className}>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="animate-pulse border-b border-slate-100 dark:border-slate-800/60">
          {Array.from({ length: cols }).map((_, cIdx) => {
            const align = alignConfig?.[cIdx] || (cIdx === 0 ? 'left' : cIdx === cols - 1 ? 'right' : 'center');
            const alignClass =
              align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';
            const barClass =
              align === 'center'
                ? 'mx-auto'
                : align === 'right'
                  ? 'ml-auto'
                  : '';
            const widthClass =
              cIdx === 0 ? 'w-36 sm:w-44' : cIdx === cols - 1 ? 'w-20' : 'w-16 sm:w-24';
            return (
              <td key={cIdx} className={`p-4 ${alignClass}`}>
                <div className={`h-4.5 rounded bg-slate-200 dark:bg-slate-800 ${barClass} ${widthClass}`} />
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  );
}

export function SlotFinancePanelSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="rounded-[1.75rem] border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#0c111c] p-5 sm:p-6 shadow-xs animate-pulse">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-24 h-24 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="space-y-2">
              <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-32 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
          <div className="w-full sm:w-64 space-y-2">
            <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-10 w-full rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800/80 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/60 space-y-2">
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

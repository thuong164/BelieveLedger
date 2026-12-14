import { Link } from 'react-router-dom';
import { Upload } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  actionOnClick?: () => void;
  icon?: LucideIcon;
}

export default function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  actionOnClick,
  icon: Icon = Upload,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center bg-surface-sunken border border-dashed border-border rounded-2xl w-full">
      <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-3.5 shadow-xs" aria-hidden>
        <Icon size={24} strokeWidth={1.75} />
      </div>
      <p className="text-sm sm:text-base font-semibold text-ink font-display">{title}</p>
      {description && <p className="text-xs sm:text-sm text-muted max-w-sm mt-1 mb-4">{description}</p>}
      {actionLabel && (actionTo ? (
        <Link
          to={actionTo}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors active:scale-[0.98] shadow-xs no-underline cursor-pointer"
        >
          {actionLabel}
        </Link>
      ) : actionOnClick ? (
        <button
          type="button"
          onClick={actionOnClick}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors active:scale-[0.98] shadow-xs cursor-pointer border-none"
        >
          {actionLabel}
        </button>
      ) : null)}
    </div>
  );
}


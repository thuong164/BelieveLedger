import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEGAL_REFS } from '../../constants/legal';
import { SlotValueSkeleton } from '../../components/fintech/BankSkeletons';

const BEZEL_OUTER =
  'p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md';
const BEZEL_INNER =
  'rounded-[calc(1.75rem-0.375rem)] border border-slate-200/90 bg-white dark:bg-[#0c111c] dark:border-slate-800/80';
const TABLE_BEZEL_OUTER =
  'p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg';
const TABLE_BEZEL_INNER =
  'rounded-[calc(2rem-0.5rem)] border border-slate-200/90 bg-white dark:bg-[#0c111c] dark:border-slate-800/80 overflow-hidden shadow-xs';

export function BankBackLink({ to, label = 'Quay lại danh sách' }: { to: string; label?: string }) {
  return (
    <Link
      to={to}
      className="flex w-fit max-w-full items-center gap-1.5 text-xs font-bold text-portal-text no-underline transition-colors hover:text-portal-primary-hover"
    >
      <ArrowLeft size={14} className="shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export function BankHeroHeader({
  eyebrow,
  title,
  titleAccent,
  description,
  backTo,
  backLabel,
  badge,
  actions,
}: {
  eyebrow: string;
  title: string;
  titleAccent?: string;
  description?: string;
  backTo?: string;
  backLabel?: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex min-w-0 flex-col gap-2.5">
        {backTo && <BankBackLink to={backTo} label={backLabel} />}
        <div className="flex w-fit max-w-full items-center rounded-md border border-portal-badge-border bg-portal-badge-bg px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide text-portal-badge-text">
          {eyebrow}
        </div>
        <h1 className="m-0 text-2xl font-bold font-display tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl text-balance">
          {titleAccent ? (
            <>
              {title}. <br className="hidden sm:inline" />
              <span className="text-portal-text">{titleAccent}</span>
            </>
          ) : (
            title
          )}
        </h1>
        {description && (
          <p className="mt-1 mb-0 max-w-3xl text-xs leading-5 text-slate-500 dark:text-slate-400 sm:text-sm">
            {description}
          </p>
        )}
      </div>
      {(badge || actions) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:max-w-[min(100%,28rem)] lg:justify-end">
          {badge}
          {actions}
        </div>
      )}
    </header>
  );
}

export function BankComplianceBadge({ label = `Tuân thủ ${LEGAL_REFS.BANKING_CREDIT_LAW}` }: { label?: string }) {
  return (
    <div className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-portal-badge-border bg-portal-badge-bg px-3 py-1.5 text-xs font-semibold text-portal-badge-text shadow-xs">
      <ShieldCheck size={16} className="shrink-0 text-portal-text" />
      <span>{label}</span>
    </div>
  );
}

export function BankShowcaseBanner({
  icon: Icon,
  label,
  title,
  stats,
}: {
  icon: LucideIcon;
  label: string;
  title: ReactNode;
  stats?: ReactNode;
}) {
  return (
    <section aria-label={label} className={BEZEL_OUTER}>
      <div className={`${BEZEL_INNER} flex flex-col gap-4 p-5 sm:p-6 md:flex-row md:items-center md:justify-between`}>
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-portal-primary text-portal-primary-text shadow-xs"
            aria-hidden
          >
            <Icon size={22} />
          </div>
          <div>
            <span className="block text-[0.6875rem] font-bold uppercase tracking-wider text-portal-text">
              {label}
            </span>
            <strong className="block text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">{title}</strong>
          </div>
        </div>
        {stats && <div className="flex flex-wrap gap-4 text-xs">{stats}</div>}
      </div>
    </section>
  );
}

export function BankStatCard({
  label,
  value,
  hint,
  valueClassName = 'text-slate-900 dark:text-slate-100',
  className = 'stat-card-bank',
  loading = false,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  valueClassName?: string;
  className?: string;
  loading?: boolean;
}) {
  return (
    <article aria-label={label} className={`${BEZEL_OUTER} ${className}`}>
      <div className={`${BEZEL_INNER} flex h-full flex-col justify-between p-4 sm:p-5`}>
        <div className="mb-1 text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </div>
        <div className={`text-2xl font-bold font-mono tabular-nums ${valueClassName}`}>
          {loading ? <SlotValueSkeleton size="lg" /> : value}
        </div>
        {hint && <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
      </div>
    </article>
  );
}

export function BankStatGrid({ children, cols = 4 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  const gridClass =
    cols === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : cols === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return <section aria-label="Thống kê tổng quan ngân hàng" className={`grid gap-4 ${gridClass}`}>{children}</section>;
}

export function BankToolbarSurface({ children }: { children: ReactNode }) {
  return (
    <nav aria-label="Thanh công cụ và bộ lọc" className={BEZEL_OUTER}>
      <div className={`${BEZEL_INNER} flex flex-col items-center justify-between gap-4 p-4 sm:p-5 md:flex-row`}>
        {children}
      </div>
    </nav>
  );
}

export function BankSearchInput({
  value,
  onChange,
  placeholder,
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2 pl-10 pr-4 text-xs font-medium outline-none transition-colors placeholder:text-slate-400 focus:border-portal-primary focus:bg-white focus:ring-3 focus:ring-portal-ring/20 dark:border-slate-700 dark:bg-slate-900 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 sm:text-sm ${className}`}
    />
  );
}

export function BankTableSurface({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className={TABLE_BEZEL_OUTER}>
      <div className={TABLE_BEZEL_INNER}>
        <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800/80 sm:p-5">
          <h2 className="m-0 text-base font-bold font-display text-slate-900 dark:text-slate-100 [text-wrap:balance]">{title}</h2>
          {subtitle && <span className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</span>}
        </div>
        {children}
      </div>
    </section>
  );
}

export function BankPrimaryButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-portal-primary px-3.5 py-2 text-xs font-bold text-portal-primary-text shadow-xs transition-colors hover:bg-portal-primary-hover disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function BankSecondaryButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function BankLinkButton({ to, children, primary = false }: { to: string; children: ReactNode; primary?: boolean }) {
  const base = primary
    ? 'bg-portal-primary hover:bg-portal-primary-hover text-portal-primary-text'
    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300';
  return (
    <Link
      to={to}
      className={`group inline-flex min-h-[40px] items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs font-bold no-underline shadow-xs transition-colors ${base}`}
    >
      {children}
    </Link>
  );
}

export function BankDetailLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 rounded-xl border border-portal-badge-border bg-portal-badge-bg px-3 py-1.5 text-xs font-bold text-portal-badge-text no-underline transition-colors hover:bg-portal-primary hover:text-portal-primary-text"
    >
      {children}
    </Link>
  );
}

export function BankStatusBadge({
  tone,
  children,
  icon: Icon,
}: {
  tone: 'red' | 'amber' | 'emerald' | 'slate';
  children: ReactNode;
  icon?: LucideIcon;
}) {
  const tones = {
    red: 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
    amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    slate: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-bold ${tones[tone]}`}
    >
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** @deprecated Use BankHeroHeader instead */
export function BankPageHeader({
  eyebrow,
  title,
  description,
  backTo,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  backTo?: string;
  actions?: ReactNode;
}) {
  return (
    <BankHeroHeader
      eyebrow={eyebrow}
      title={title}
      description={description}
      backTo={backTo}
      actions={actions}
    />
  );
}

export function BankSection({
  title,
  description,
  children,
  className = '',
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`border-b border-slate-200 py-6 last:border-b-0 dark:border-slate-800 ${className}`}>
      <div className="mb-4">
        <h2 className="m-0 text-base font-bold font-display text-slate-950 dark:text-white">{title}</h2>
        {description && <p className="mt-1 mb-0 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function BankSurface({ children, className = '', large = false }: { children: ReactNode; className?: string; large?: boolean }) {
  const outer = large ? TABLE_BEZEL_OUTER : BEZEL_OUTER;
  const inner = large
    ? `${TABLE_BEZEL_INNER} h-full px-5 sm:px-6`
    : `${BEZEL_INNER} h-full px-5 py-5 sm:px-6`;
  return (
    <div className={`${outer} h-full ${className}`}>
      <div className={inner}>{children}</div>
    </div>
  );
}

export function BankPill({
  children,
  tone = 'slate',
}: {
  children: ReactNode;
  tone?: 'slate' | 'teal' | 'bank' | 'portal' | 'amber' | 'red' | 'emerald';
}) {
  const tones = {
    slate: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
    bank: 'border-portal-badge-border bg-portal-badge-bg text-portal-badge-text',
    portal: 'border-portal-badge-border bg-portal-badge-bg text-portal-badge-text',
    teal: 'border-portal-badge-border bg-portal-badge-bg text-portal-badge-text',
    amber: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    red: 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function BankSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="mb-6 space-y-1">
        <div className="inline-flex items-center gap-2 rounded-md border border-portal-badge-border bg-portal-badge-bg px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide text-portal-badge-text">
          Cổng Thẩm Định Ngân Hàng
        </div>
        <div className="skeleton h-9 w-72 rounded" />
        <div className="skeleton mt-2 h-4 w-96 max-w-full rounded" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className={`${BEZEL_OUTER} skeleton h-28 bg-slate-200/50 dark:bg-slate-800/30`} />
        ))}
      </div>
      <div className={`${TABLE_BEZEL_OUTER} skeleton h-64`} />
    </div>
  );
}

export const bankTableClasses = {
  table: 'w-full min-w-[700px] border-collapse text-left text-xs',
  thead: 'border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400',
  tbody: 'divide-y divide-slate-100 dark:divide-slate-800/80',
  row: 'transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/60',
};

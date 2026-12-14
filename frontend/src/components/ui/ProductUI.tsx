import type { ReactNode } from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PageHeader({
  title,
  eyebrow,
  action,
}: {
  title: string;
  eyebrow?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-semibold text-accent">{eyebrow}</p>}
        <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = '',
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-surface shadow-sm ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle px-4 py-4 sm:px-5">
          <div>
            {title && <h2 className="m-0 text-base font-semibold">{title}</h2>}
            {description && <p className="mt-1 text-xs text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: 'neutral' | 'success' | 'danger' | 'warning' | 'info';
}) {
  const tones = {
    neutral: 'bg-surface-sunken text-ink-secondary',
    success: 'bg-success-light text-success',
    danger: 'bg-danger-light text-danger',
    warning: 'bg-warning-light text-warning',
    info: 'bg-info-light text-info',
  };
  return (
    <div className="product-reveal rounded-xl border border-border bg-surface p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted">{label}</p>
        {Icon && <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tones[tone]}`}><Icon size={16} /></span>}
      </div>
      <div className="mt-3 text-xl font-bold tracking-tight text-ink sm:text-2xl">{value}</div>
      {hint && <div className="mt-2 text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function StatusPill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}) {
  const tones = {
    neutral: 'border-border bg-surface-sunken text-ink-secondary',
    success: 'border-success-border bg-success-light text-success',
    warning: 'border-warning-border bg-warning-light text-warning',
    danger: 'border-danger-border bg-danger-light text-danger',
    info: 'border-info-border bg-info-light text-info',
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${tones[tone]}`}>{children}</span>;
}

export function ActionItem({
  title,
  detail,
  to,
  icon: Icon,
  tone = 'neutral',
}: {
  title: string;
  detail?: string;
  to: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'warning' | 'danger' | 'success';
}) {
  const tones = {
    neutral: 'bg-surface-sunken text-ink-secondary',
    warning: 'bg-warning-light text-warning',
    danger: 'bg-danger-light text-danger',
    success: 'bg-success-light text-success',
  };
  return (
    <Link to={to} className="group flex items-center gap-3 rounded-xl border border-border p-3 no-underline transition-colors hover:bg-surface-hover">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}><Icon size={18} /></span>
      <span className="min-w-0 flex-1">
        <strong className="block text-sm font-semibold text-ink">{title}</strong>
        {detail && <span className="mt-0.5 block text-xs text-muted">{detail}</span>}
      </span>
      <ChevronRight size={17} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function EmptyPanel({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
      <h2 className="m-0 text-base font-semibold">{title}</h2>
      {description && <p className="mt-2 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

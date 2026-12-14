import { ArrowRight } from 'lucide-react';
import { StatusPill } from '../ui/ProductUI';
import type { TrustMetricViewModel } from './types';

export default function TrustMetricCard({ data, onOpen }: { data: TrustMetricViewModel; onOpen: () => void }) {
  const tone = data.status === 'Đã xác minh' ? 'success' : data.status === 'Một phần' ? 'warning' : 'neutral';
  return (
    <article className="product-reveal flex min-w-0 flex-col rounded-xl border border-border bg-surface p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <h3 className="m-0 text-sm font-semibold text-ink">{data.label}</h3>
        <StatusPill tone={tone}>{data.status}</StatusPill>
      </div>
      <dl className="mt-4 space-y-2 text-xs">
        <div className="flex justify-between gap-3"><dt className="text-muted">Nguồn chính</dt><dd className="m-0 truncate text-right font-medium text-ink-secondary" title={data.primarySource}>{data.primarySource}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Dữ liệu đã kiểm chứng</dt><dd className="m-0 font-semibold tabular-nums text-ink">{data.verifiedCoverage == null ? '-' : `${data.verifiedCoverage}%`}</dd></div>
      </dl>
      <button
        type="button"
        data-testid={`trust-metric-card-${data.metric}`}
        onClick={onOpen}
        className="mt-4 inline-flex items-center gap-1 self-start border-none bg-transparent p-0 text-sm font-semibold text-accent cursor-pointer"
      >
        Xem chi tiết <ArrowRight size={14} />
      </button>
    </article>
  );
}

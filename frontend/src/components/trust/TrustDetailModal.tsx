import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, Download, X } from 'lucide-react';
import { StatusPill } from '../ui/ProductUI';
import MaskableAmount from '../ui/MaskableAmount';
import type { TrustMetricViewModel } from './types';

type Tab = 'overview' | 'sources' | 'verification';

function formatDate(value?: string) {
  if (!value) return 'Chưa có dữ liệu';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function reasonFor(data: TrustMetricViewModel) {
  if (data.status === 'Đã xác minh') return 'Phần lớn số liệu đến từ nguồn độc lập và đã được đối soát.';
  if (data.status === 'Một phần') return 'Một phần số liệu chưa có đủ nguồn độc lập hoặc chứng từ để kiểm chứng.';
  return 'Chưa có đủ dữ liệu để đánh giá độ tin cậy của chỉ số này.';
}

export default function TrustDetailModal({
  isOpen,
  onClose,
  data,
  loading = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  data: TrustMetricViewModel | null;
  loading?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) setActiveTab('overview');
  }, [isOpen, data?.metric]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', closeOnEscape); };
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const audit = data?.audit;
  const nonPassedRules = audit?.rulesExecuted.filter(rule => rule.status !== 'passed') || [];
  const statusTone = data?.status === 'Đã xác minh' ? 'success' : data?.status === 'Một phần' ? 'warning' : 'neutral';

  const download = () => {
    if (!data) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `BelieveLedger_${data.metric}_verification.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyHash = async () => {
    if (!audit?.sha256Hash) return;
    await navigator.clipboard.writeText(audit.sha256Hash);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="trust-detail-title" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl" onClick={event => event.stopPropagation()}>
        <header className="flex items-start justify-between gap-4 border-b border-border px-4 py-4 sm:px-6">
          <div>
            <p className="m-0 text-xs font-semibold text-accent">Độ tin cậy của số liệu</p>
            <h2 id="trust-detail-title" className="m-0 mt-1 text-xl font-bold text-ink">{data?.label || 'Đang tải…'}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border-none bg-transparent p-2 text-muted hover:bg-surface-hover cursor-pointer" aria-label="Đóng"><X size={20} /></button>
        </header>

        <nav className="grid grid-cols-3 gap-1 border-b border-border bg-surface-sunken p-2" aria-label="Chi tiết độ tin cậy">
          {([['overview', 'Tổng quan'], ['sources', 'Nguồn dữ liệu'], ['verification', 'Kiểm chứng']] as const).map(([key, label]) => (
            <button key={key} type="button" onClick={() => setActiveTab(key)} className={`rounded-lg border-none px-2 py-2 text-xs font-semibold sm:text-sm ${activeTab === key ? 'bg-surface text-accent shadow-xs' : 'bg-transparent text-muted hover:text-ink'} cursor-pointer`}>{label}</button>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading || !data ? <div className="skeleton h-56 rounded-xl" /> : activeTab === 'overview' ? (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-surface-sunken p-4"><span className="text-xs text-muted">Giá trị chỉ số</span><strong className="mt-2 block text-xl text-ink">{data.amount !== undefined ? <MaskableAmount amount={data.amount} /> : data.value}</strong></div>
                <div className="rounded-xl bg-surface-sunken p-4"><span className="text-xs text-muted">Trạng thái</span><div className="mt-2"><StatusPill tone={statusTone}>{data.status}</StatusPill></div></div>
                <div className="rounded-xl bg-surface-sunken p-4"><span className="text-xs text-muted">Tỷ lệ dữ liệu đã xác thực</span><strong className="mt-2 block text-xl tabular-nums text-ink">{data.verifiedCoverage == null ? '-' : `${data.verifiedCoverage}%`}</strong></div>
              </div>
              {data.summaryRows?.length ? <dl className="divide-y divide-border-subtle rounded-xl border border-border">{data.summaryRows.map(row => <div key={row.label} className="flex justify-between gap-4 p-3 text-sm"><dt className="text-muted">{row.label}</dt><dd className="m-0 text-right font-semibold text-ink">{row.amount !== undefined ? <MaskableAmount amount={row.amount} /> : row.value}</dd></div>)}</dl> : null}
              <div className="rounded-xl border border-border p-4">
                <h3 className="m-0 text-sm font-semibold text-ink">Kết luận ngắn</h3>
                <p className="m-0 mt-2 text-sm leading-6 text-ink-secondary">{reasonFor(data)}</p>
                {nonPassedRules.length > 0 && <p className="m-0 mt-2 text-xs text-warning">{nonPassedRules.length} điểm cần kiểm tra thêm trong dữ liệu {data.label.toLowerCase()}.</p>}
              </div>
              {data.dataLimitation && <div className="rounded-xl bg-warning-light p-3 text-xs text-warning">{data.dataLimitation}</div>}
            </div>
          ) : activeTab === 'sources' ? (
            <div className="space-y-3">
              {data.sources.length ? data.sources.map((source, index) => (
                <article key={`${source.sourceName}-${index}`} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="m-0 text-sm font-semibold text-ink">{source.sourceName}</h3><p className="m-0 mt-1 text-xs text-muted">{source.verifiedBy || 'Chưa có thông tin kiểm chứng'}</p></div><StatusPill tone={source.tier === '1A' || source.tier === '1B' ? 'success' : source.tier === '2' ? 'warning' : 'neutral'}>{source.tier === '1A' || source.tier === '1B' ? 'Đã xác minh' : source.tier === '2' ? 'Một phần' : 'Chưa đánh giá'}</StatusPill></div>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-xs"><div><span className="text-muted">Số tiền</span><strong className="mt-1 block text-ink">{source.amount.toLocaleString('vi-VN')} ₫</strong></div><div><span className="text-muted">Tỷ trọng</span><strong className="mt-1 block text-ink">{source.percentage}%</strong></div><div><span className="text-muted">Trust tier</span><strong className="mt-1 block text-ink">Tier {source.tier}</strong></div></div>
                </article>
              )) : <p className="text-sm text-muted">Chưa có dữ liệu nguồn cho chỉ số này.</p>}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl border border-border p-4"><span className="text-xs text-muted">Đối soát gần nhất</span><strong className="mt-1 block text-sm text-ink">{formatDate(audit?.ingestionTimestamp)}</strong>{data.period && <p className="m-0 mt-2 text-xs text-muted">Khoảng dữ liệu: {data.period}</p>}</div>
              <section><h3 className="m-0 text-sm font-semibold text-ink">Quy tắc đã chạy</h3><div className="mt-3 space-y-2">{audit?.rulesExecuted.length ? audit.rulesExecuted.map(rule => <article key={rule.ruleId} className="flex items-start gap-3 rounded-xl border border-border p-3">{rule.status === 'passed' ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success" /> : <AlertCircle size={17} className="mt-0.5 shrink-0 text-warning" />}<div><strong className="text-sm text-ink">{rule.ruleName}</strong><p className="m-0 mt-1 text-xs leading-5 text-muted">{rule.details || rule.description}</p></div></article>) : <p className="text-sm text-muted">Backend chưa cung cấp quy tắc kiểm chứng riêng cho chỉ số này.</p>}</div></section>
              <details className="rounded-xl border border-border p-4"><summary className="cursor-pointer text-sm font-semibold text-ink">Chi tiết kỹ thuật</summary><div className="mt-4 space-y-4 text-xs"><div><span className="text-muted">Session ID</span><code className="mt-1 block break-all text-ink">{audit?.sessionId || 'Chưa có'}</code></div><div><span className="text-muted">SHA-256</span><div className="mt-1 flex items-start gap-2"><code className="min-w-0 flex-1 break-all text-ink">{audit?.sha256Hash || 'Chưa có hash riêng cho chỉ số này'}</code>{audit?.sha256Hash && <button type="button" onClick={copyHash} className="border-none bg-transparent text-accent cursor-pointer"><Copy size={14} />{copied && <span className="sr-only">Đã sao chép</span>}</button>}</div></div><div><span className="text-muted">Merkle Root</span><code className="mt-1 block break-all text-ink">{audit?.merkleRootHash || 'Chưa có'}</code></div><div><span className="text-muted">Công thức</span><code className="mt-1 block break-words text-ink">{audit?.formula.expression || 'Chưa có công thức kiểm chứng riêng'}</code></div></div></details>
            </div>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t border-border bg-surface-sunken p-4"><button type="button" onClick={download} disabled={!data} className="btn-secondary"><Download size={14} /> Tải bằng chứng</button><button type="button" onClick={onClose} className="btn-primary">Đóng</button></footer>
      </div>
    </div>
  );
}

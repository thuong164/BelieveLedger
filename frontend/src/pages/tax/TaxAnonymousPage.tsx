import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import { LEGAL_REFS } from '../../constants/legal';

const K_THRESHOLD = 5;
const numberFormatter = new Intl.NumberFormat('vi-VN');

import { SlotValueSkeleton } from '../../components/fintech/BankSkeletons';

interface PrivacyMetricProps {
  label: string;
  value: string;
  description: string;
  icon: LucideIcon;
  tone: 'emerald' | 'amber' | 'slate';
  loading?: boolean;
}

const metricToneClasses = {
  emerald: {
    icon: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    value: 'text-emerald-700 dark:text-emerald-400',
  },
  amber: {
    icon: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300',
    value: 'text-amber-700 dark:text-amber-300',
  },
  slate: {
    icon: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
    value: 'text-slate-900 dark:text-slate-100',
  },
} as const;

function PrivacyMetric({ label, value, description, icon: Icon, tone, loading }: PrivacyMetricProps) {
  const classes = metricToneClasses[tone];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${classes.icon}`}>
          <Icon size={16} aria-hidden="true" />
        </span>
      </div>
      <strong className={`block font-mono text-2xl font-bold tabular-nums ${classes.value}`}>
        {loading ? <SlotValueSkeleton size="lg" /> : value}
      </strong>
      <p className="mb-0 mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
    </article>
  );
}

interface ProtectedDistributionProps {
  title: string;
  entries: Array<[string, number]>;
  suppressedCount: number;
  icon: LucideIcon;
  tone: 'amber' | 'emerald';
}

function ProtectedDistribution({ title, entries, suppressedCount, icon: Icon, tone }: ProtectedDistributionProps) {
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  const colorClasses = tone === 'amber'
    ? {
      icon: 'border-portal-badge-border bg-portal-badge-bg text-portal-badge-text',
      bar: 'bg-portal-primary',
    }
    : {
      icon: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      bar: 'bg-emerald-600',
    };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] sm:p-5" aria-label={title}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${colorClasses.icon}`}>
            <Icon size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="m-0 truncate text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">{title}</h2>
            <p className="mb-0 mt-0.5 text-[0.6875rem] text-slate-500 dark:text-slate-400">Chỉ hiển thị nhóm có ít nhất {K_THRESHOLD} HKD</p>
          </div>
        </div>
        {suppressedCount > 0 && (
          <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[0.625rem] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            Ẩn {suppressedCount} nhóm
          </span>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="flex min-h-32 flex-col items-center justify-center gap-2 py-6 text-center">
          <EyeOff size={22} className="text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <strong className="text-xs text-slate-800 dark:text-slate-200">Không đủ ngưỡng công bố</strong>
          <p className="m-0 max-w-sm text-[0.6875rem] leading-5 text-slate-500 dark:text-slate-400">
            Các nhóm hiện có dưới {K_THRESHOLD} hộ kinh doanh nên số lượng và tỷ lệ đã được ẩn.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {entries.map(([label, count]) => {
            const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

            return (
              <div key={label}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                  <strong className="min-w-0 truncate text-slate-800 dark:text-slate-200" title={label}>{label || 'Nhóm khác'}</strong>
                  <span className="shrink-0 font-mono font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {numberFormatter.format(count)} HKD · {percentage}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${label || 'Nhóm khác'}: ${percentage}%`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentage}
                  className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                >
                  <div className={`h-full rounded-full ${colorClasses.bar}`} style={{ width: `${percentage}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function TaxAnonymousPage() {
  const [anonymous, setAnonymous] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const activeRequestRef = useRef(0);

  const loadData = useCallback(async () => {
    const reqId = ++activeRequestRef.current;
    setLoading(true);
    setError(null);

    try {
      const data = await fetchCached('tax-anonymous-report', () => api.taxAnonymousReport());
      if (reqId !== activeRequestRef.current) return;
      setAnonymous(data);
      setLastUpdated(new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      }));
    } catch {
      if (reqId !== activeRequestRef.current) return;
      setError('Không thể tải dữ liệu khử định danh. Vui lòng thử lại.');
    } finally {
      if (reqId === activeRequestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const byRegion = useMemo(() => (anonymous.by_region as Record<string, number>) || {}, [anonymous]);
  const byIndustry = useMemo(() => (anonymous.by_industry as Record<string, number>) || {}, [anonymous]);
  const regionEntries = useMemo(() => Object.entries(byRegion).sort((a, b) => b[1] - a[1]), [byRegion]);
  const industryEntries = useMemo(() => Object.entries(byIndustry).sort((a, b) => b[1] - a[1]), [byIndustry]);
  const safeRegionEntries = useMemo(() => regionEntries.filter(([, count]) => count >= K_THRESHOLD), [regionEntries]);
  const safeIndustryEntries = useMemo(() => industryEntries.filter(([, count]) => count >= K_THRESHOLD), [industryEntries]);
  const suppressedRegionCount = regionEntries.length - safeRegionEntries.length;
  const suppressedIndustryCount = industryEntries.length - safeIndustryEntries.length;
  const totalSubjects = Math.max(
    Object.values(byRegion).reduce((sum, count) => sum + count, 0),
    Object.values(byIndustry).reduce((sum, count) => sum + count, 0),
  );
  const txCount = Number(anonymous.aggregate_transactions) || 0;
  const anomalyCount = Number(anonymous.aggregate_anomalies) || 0;
  const hasData = txCount > 0 || anomalyCount > 0 || regionEntries.length > 0 || industryEntries.length > 0;
  const datasetMeetsThreshold = totalSubjects >= K_THRESHOLD;
  const suppressedGroupCount = suppressedRegionCount + suppressedIndustryCount;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-4xl">
          <div className="mb-2 inline-flex items-center gap-2 rounded-md border border-portal-badge-border bg-portal-badge-bg px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide text-portal-badge-text">
            Bảo mật dữ liệu • {LEGAL_REFS.DATA_PROTECTION}
          </div>
          <h1 className="m-0 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl [text-wrap:balance]">
            Phân tích dữ liệu khử định danh
          </h1>
          <p className="mb-0 mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400 [text-wrap:pretty]">
            Thống kê tổng hợp phục vụ nghiên cứu và hoạch định chính sách, áp dụng ngưỡng công bố K-anonymity.
          </p>
        </div>

        <div
          data-testid="tax-k-badge"
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-portal-badge-border bg-portal-badge-bg px-3 py-2 text-xs font-semibold text-portal-badge-text"
        >
          <Lock size={15} aria-hidden="true" />
          <span>K ≥ {K_THRESHOLD} • L-Diversity</span>
        </div>
      </header>

      <section className={`rounded-xl border p-4 shadow-sm sm:p-5 ${datasetMeetsThreshold && suppressedGroupCount === 0 ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20' : 'border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20'}`} aria-label="Trạng thái bảo vệ dữ liệu">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${datasetMeetsThreshold && suppressedGroupCount === 0 ? 'border-emerald-200 bg-white text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'border-amber-200 bg-white text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'}`}>
              {datasetMeetsThreshold && suppressedGroupCount === 0 ? <ShieldCheck size={20} aria-hidden="true" /> : <EyeOff size={20} aria-hidden="true" />}
            </span>
            <div>
              <strong className="block text-sm text-slate-900 dark:text-slate-100">
                {datasetMeetsThreshold && suppressedGroupCount === 0 ? 'Dữ liệu đủ điều kiện công bố' : 'Đang bảo vệ nhóm dưới ngưỡng công bố'}
              </strong>
              <p className="mb-0 mt-1 max-w-4xl text-xs leading-5 text-slate-600 dark:text-slate-400">
                MST, tên hộ và số tài khoản không được hiển thị. Mọi nhóm có dưới {K_THRESHOLD} hộ kinh doanh sẽ được ẩn khỏi kết quả phân tích.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
            {lastUpdated && <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">Cập nhật lúc {lastUpdated}</span>}
            <button type="button" disabled={loading} onClick={() => void loadData()} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 transition-colors hover:border-portal-border-strong hover:bg-portal-light hover:text-portal-text disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-portal-border-strong dark:hover:bg-portal-light dark:hover:text-portal-text">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
              Làm mới
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" disabled={loading} onClick={() => void loadData()} className="inline-flex min-h-9 items-center justify-center rounded-lg border border-red-300 bg-white px-4 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
            Thử lại
          </button>
        </div>
      ) : !loading && !hasData ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] sm:p-8">
          <EmptyState title="Chưa có dữ liệu tổng hợp" description={`Cần tối thiểu ${K_THRESHOLD} hộ kinh doanh trong mỗi nhóm trước khi công bố dữ liệu.`} />
        </div>
      ) : (
        <>
          <section aria-label="Chỉ số dữ liệu khử định danh" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <PrivacyMetric
              label="Giao dịch tổng hợp"
              value={datasetMeetsThreshold ? numberFormatter.format(txCount) : 'Đã ẩn'}
              description={datasetMeetsThreshold ? `Đạt ngưỡng K ≥ ${K_THRESHOLD}` : `Chưa đạt ngưỡng K ≥ ${K_THRESHOLD}`}
              icon={Layers}
              tone={datasetMeetsThreshold ? 'emerald' : 'amber'}
              loading={loading}
            />
            <PrivacyMetric
              label="Bất thường tổng hợp"
              value={datasetMeetsThreshold ? numberFormatter.format(anomalyCount) : 'Đã ẩn'}
              description="Chỉ công bố ở mức tổng hợp"
              icon={AlertTriangle}
              tone="amber"
              loading={loading}
            />
            <PrivacyMetric
              label="Cụm khu vực đạt chuẩn"
              value={numberFormatter.format(safeRegionEntries.length)}
              description={`${suppressedRegionCount} nhóm dưới ngưỡng đã ẩn`}
              icon={CheckCircle2}
              tone="amber"
              loading={loading}
            />
            <PrivacyMetric
              label="Nhóm ngành đạt chuẩn"
              value={numberFormatter.format(safeIndustryEntries.length)}
              description={`${suppressedIndustryCount} nhóm dưới ngưỡng đã ẩn`}
              icon={EyeOff}
              tone="slate"
              loading={loading}
            />
          </section>

          <section aria-label="Phân bố dữ liệu đã bảo vệ" className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <ProtectedDistribution
              title="Phân bố cụm khu vực địa lý"
              entries={safeRegionEntries}
              suppressedCount={suppressedRegionCount}
              icon={Layers}
              tone="amber"
            />
            <ProtectedDistribution
              title="Phân bố nhóm ngành nghề"
              entries={safeIndustryEntries}
              suppressedCount={suppressedIndustryCount}
              icon={Layers}
              tone="emerald"
            />
          </section>

          <p className="m-0 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Giao diện chỉ hiển thị các nhóm đạt ngưỡng công bố. Việc kiểm soát khử định danh vẫn cần được thực thi tại API và tầng dữ liệu nguồn.
          </p>
        </>
      )}
    </div>
  );
}

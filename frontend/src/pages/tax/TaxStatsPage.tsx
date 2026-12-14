import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  FileText,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';

const numberFormatter = new Intl.NumberFormat('vi-VN');

const toneClasses = {
  amber: {
    icon: 'border-portal-badge-border bg-portal-badge-bg text-portal-badge-text',
    value: 'text-portal-text',
    bar: 'bg-portal-primary',
  },
  emerald: {
    icon: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    value: 'text-emerald-700 dark:text-emerald-400',
    bar: 'bg-emerald-600',
  },
  red: {
    icon: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300',
    value: 'text-red-600 dark:text-red-400',
    bar: 'bg-red-600',
  },
  slate: {
    icon: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
    value: 'text-slate-900 dark:text-slate-100',
    bar: 'bg-slate-600',
  },
} as const;

type Tone = keyof typeof toneClasses;

import { SlotValueSkeleton } from '../../components/fintech/BankSkeletons';

interface StatCardProps {
  label: string;
  value: string;
  description: string;
  icon: LucideIcon;
  tone: Tone;
  loading?: boolean;
}

function StatCard({ label, value, description, icon: Icon, tone, loading }: StatCardProps) {
  const classes = toneClasses[tone];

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

interface DistributionCardProps {
  title: string;
  emptyMessage: string;
  entries: Array<[string, number]>;
  total: number;
  icon: LucideIcon;
  tone: 'amber' | 'emerald';
  loading?: boolean;
}

function DistributionCard({ title, emptyMessage, entries, total, icon: Icon, tone, loading }: DistributionCardProps) {
  const classes = toneClasses[tone];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] sm:p-5" aria-label={title}>
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${classes.icon}`}>
          <Icon size={16} aria-hidden="true" />
        </span>
        <div>
          <h2 className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base [text-wrap:balance]">{title}</h2>
          <p className="mb-0 mt-0.5 text-[0.6875rem] text-slate-500 dark:text-slate-400">
            {loading ? 'Đang tổng hợp...' : `${entries.length} nhóm dữ liệu`}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-4 animate-pulse">
          {[1, 2, 3].map(i => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between">
                <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <p className="mb-0 py-8 text-center text-xs text-slate-500 dark:text-slate-400">{emptyMessage}</p>
      ) : (
        <div className="mt-4 space-y-4">
          {entries.map(([label, count]) => {
            const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

            return (
              <div key={label}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                  <strong className="min-w-0 truncate text-slate-800 dark:text-slate-200" title={label}>{label}</strong>
                  <span className="shrink-0 font-mono font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {numberFormatter.format(count)} HKD · {percentage}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${label}: ${percentage}%`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentage}
                  className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                >
                  <div className={`stat-progress-fill h-full rounded-full ${classes.bar}`} style={{ width: `${percentage}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function TaxStatsPage() {
  const [dashboard, setDashboard] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(0);

  const loadData = useCallback(async () => {
    const reqId = ++activeRequestRef.current;
    setLoading(true);
    setError(null);

    try {
      const data = await fetchCached('tax-dashboard', () => api.taxDashboard());
      if (reqId !== activeRequestRef.current) return;
      setDashboard(data);
      setLastUpdated(new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      }));
    } catch {
      if (reqId !== activeRequestRef.current) return;
      setError('Không thể tải dữ liệu thống kê. Vui lòng thử lại.');
    } finally {
      if (reqId === activeRequestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const byRegion = useMemo(() => (dashboard.by_region as Record<string, number>) || {}, [dashboard]);
  const byIndustry = useMemo(() => (dashboard.by_industry as Record<string, number>) || {}, [dashboard]);
  const regionEntries = useMemo(
    () => Object.entries(byRegion).sort((a, b) => b[1] - a[1]),
    [byRegion],
  );
  const industryEntries = useMemo(
    () => Object.entries(byIndustry).sort((a, b) => b[1] - a[1]),
    [byIndustry],
  );
  const totalRegionCount = useMemo(() => Object.values(byRegion).reduce((sum, count) => sum + count, 0), [byRegion]);
  const totalIndustryCount = useMemo(() => Object.values(byIndustry).reduce((sum, count) => sum + count, 0), [byIndustry]);
  const totalTransactions = Number(dashboard.total_transactions) || 0;
  const anomalyCount = Number(dashboard.anomaly_count) || 0;
  const hasData = totalTransactions > 0 || anomalyCount > 0 || regionEntries.length > 0 || industryEntries.length > 0;

  useGSAP(
    () => {
      if (!hasData) return;

      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.stat-progress-fill',
          { scaleX: 0, transformOrigin: 'left' },
          {
            scaleX: 1,
            duration: 0.65,
            stagger: 0.04,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      });

      return () => media.revert();
    },
    { dependencies: [hasData, byRegion, byIndustry], scope: containerRef },
  );

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-4xl">
          <div className="mb-2 inline-flex items-center gap-2 rounded-md border border-portal-badge-border bg-portal-badge-bg px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide text-portal-badge-text">
            Giám sát vĩ mô
          </div>
          <h1 className="m-0 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl [text-wrap:balance]">
            Thống kê giám sát vĩ mô
          </h1>
          <p className="mb-0 mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400 [text-wrap:pretty]">
            Tổng hợp quy mô giao dịch và phân bố hộ kinh doanh theo địa bàn, nhóm ngành nghề.
          </p>
        </div>

        <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-portal-badge-border bg-portal-badge-bg px-3 py-2 text-xs font-semibold text-portal-badge-text">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{loading ? 'Đang đồng bộ...' : 'Dữ liệu tổng hợp đa địa bàn'}</span>
        </div>
      </header>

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
          <EmptyState title="Chưa có dữ liệu thống kê" description="Cần hộ kinh doanh cấp quyền chia sẻ và có giao dịch được nhập vào hệ thống." />
        </div>
      ) : (
        <>
          <section aria-labelledby="macro-overview-title" className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="macro-overview-title" className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100 [text-wrap:balance]">Tổng quan dữ liệu</h2>
                {lastUpdated && <p className="mb-0 mt-0.5 text-xs text-slate-500 dark:text-slate-400">Cập nhật lúc {lastUpdated}</p>}
              </div>
              <button type="button" disabled={loading} onClick={() => void loadData()} className="inline-flex min-h-9 w-fit items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 transition-colors hover:border-portal-border-strong hover:bg-portal-light hover:text-portal-text disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-portal-border-strong dark:hover:bg-portal-light dark:hover:text-portal-text">
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
                Làm mới
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Tổng giao dịch"
                value={numberFormatter.format(totalTransactions)}
                description="Đã đối soát vào sổ S1a"
                icon={FileText}
                tone="emerald"
                loading={loading}
              />
              <StatCard
                label="Cảnh báo bất thường"
                value={numberFormatter.format(anomalyCount)}
                description="Giao dịch cần rà soát"
                icon={AlertTriangle}
                tone={anomalyCount > 0 ? 'red' : 'emerald'}
                loading={loading}
              />
              <StatCard
                label="Khu vực địa bàn"
                value={`${numberFormatter.format(regionEntries.length)} tỉnh thành`}
                description="Phạm vi dữ liệu được chia sẻ"
                icon={MapPin}
                tone="amber"
                loading={loading}
              />
              <StatCard
                label="Ngành nghề chính"
                value={`${numberFormatter.format(industryEntries.length)} nhóm ngành`}
                description="Phân loại hoạt động kinh doanh"
                icon={Briefcase}
                tone="slate"
                loading={loading}
              />
            </div>
          </section>

          <section aria-label="Phân bố dữ liệu" className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <DistributionCard
              title="Phân bố theo địa bàn"
              emptyMessage="Chưa có thông tin khu vực."
              entries={regionEntries}
              total={totalRegionCount}
              icon={MapPin}
              tone="amber"
              loading={loading}
            />
            <DistributionCard
              title="Phân bố theo nhóm ngành nghề"
              emptyMessage="Chưa có thông tin ngành nghề."
              entries={industryEntries}
              total={totalIndustryCount}
              icon={Briefcase}
              tone="emerald"
              loading={loading}
            />
          </section>

          <p className="m-0 text-xs text-slate-500 dark:text-slate-400 [text-wrap:pretty]">
            Số liệu được tổng hợp từ các hồ sơ hộ kinh doanh đã cấp quyền chia sẻ dữ liệu cho cơ quan thuế.
          </p>
        </>
      )}
    </div>
  );
}

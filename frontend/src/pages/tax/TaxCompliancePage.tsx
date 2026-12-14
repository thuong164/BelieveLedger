import { useEffect, useState, useMemo, useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Search,
  ShieldCheck,
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import type { S2aExportData } from '../../api/client';
import EmptyState from '../../components/ui/EmptyState';
import FintechScoreMeter from '../../components/fintech/FintechScoreMeter';
import type { TaxReport } from './shared';
import { fmtVND, fmtDate } from '../../utils/format';
import { TAX_COMPLIANCE_STATUS_LABELS } from '../../constants/labels';

interface AnomalyItem {
  id: number;
  transaction_date: string;
  amount: number;
  description: string;
  anomaly_explanation?: {
    reasons?: Array<{ title: string; detail: string }>;
  };
}

interface ComplianceDetail {
  tax_readiness_score: number | null;
  data_completeness: number;
  anomaly_count: number;
  anomalies: AnomalyItem[];
  reconciliation: {
    total_revenue?: number;
    total_expense?: number;
    net_cash_flow?: number;
    transaction_count?: number;
  };
  owner?: { business_name: string; tax_code?: string };
}

const PERIODS = ['2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4', '2026-Q1', '2026-Q2', '2026-Q3'];

export default function TaxCompliancePage() {
  const [period, setPeriod] = useState('2026-Q3');
  const [reports, setReports] = useState<TaxReport[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ComplianceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [s2aReport, setS2aReport] = useState<S2aExportData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const detailPanelRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(0);
  const activeDetailRequestRef = useRef(0);

  useEffect(() => {
    const reqId = ++activeRequestRef.current;
    setLoadError(null);

    fetchCached(`tax-reports:all:${period}`, () => api.taxReports(period))
      .then(r => {
        if (reqId !== activeRequestRef.current) return;
        const list = r as TaxReport[];
        setReports(list);
        if (list.length) setSelectedId(list[0].owner_id);
      })
      .catch(() => {
        if (reqId !== activeRequestRef.current) return;
        setLoadError('Không thể tải danh sách hộ kinh doanh. Vui lòng tải lại trang.');
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) setLoading(false);
      });
  }, [period]);

  useEffect(() => {
    if (selectedId == null) return;

    const reqId = ++activeDetailRequestRef.current;
    const report = reports.find(item => item.owner_id === selectedId);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    setS2aReport(null);

    fetchCached(`tax-compliance:${selectedId}:${period}`, () => api.taxCompliance(selectedId, period))
      .then(d => {
        if (reqId !== activeDetailRequestRef.current) return;
        setDetail({
          ...(d as ComplianceDetail),
          owner: report ? { business_name: report.business_name, tax_code: report.tax_code } : undefined,
        });
      })
      .catch(() => {
        if (reqId !== activeDetailRequestRef.current) return;
        setDetailError('Không thể tải kết quả đối soát của hộ kinh doanh này.');
      })
      .finally(() => {
        if (reqId === activeDetailRequestRef.current) setDetailLoading(false);
      });

    fetchCached(`tax-s2a:${selectedId}:${period}`, () => api.taxS2a(selectedId, period))
      .then(data => {
        if (reqId !== activeDetailRequestRef.current) return;
        setS2aReport(data);
      })
      .catch(() => {
        if (reqId !== activeDetailRequestRef.current) return;
        setS2aReport(null);
      });
  }, [selectedId, reports, period]);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(r =>
      r.business_name.toLowerCase().includes(q) ||
      (r.tax_code || '').toLowerCase().includes(q)
    );
  }, [reports, search]);

  // GSAP Crossfade Detail Transition
  useGSAP(
    () => {
      if (detail && !detailLoading && detailPanelRef.current) {
        const mm = gsap.matchMedia();

        mm.add(
          {
            noReduce: '(prefers-reduced-motion: no-preference)',
            reduce: '(prefers-reduced-motion: reduce)',
          },
          (context) => {
            const { reduce } = context.conditions!;

            if (reduce) {
              gsap.set(detailPanelRef.current, { opacity: 1, y: 0 });
              return;
            }

            gsap.fromTo(detailPanelRef.current,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' }
            );
          }
        );

        return () => mm.revert();
      }
    },
    { dependencies: [selectedId, detail, detailLoading], scope: containerRef }
  );

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-4xl">
          <div className="mb-2 inline-flex items-center gap-2 rounded-md border border-portal-badge-border bg-portal-badge-bg px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide text-portal-badge-text">
            Giám Sát Tuân Thủ Thuế
          </div>
          <h1 className="m-0 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl [text-wrap:balance]">
            Giám sát tuân thủ thuế
          </h1>
          <p className="mb-0 mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400 [text-wrap:pretty]">
            Đối soát hóa đơn, dòng tiền và các giao dịch cần rà soát của hộ kinh doanh theo ngưỡng quản lý.
          </p>
        </div>

        <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-portal-badge-border bg-portal-badge-bg px-3 py-2 text-xs font-semibold text-portal-badge-text">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{loading ? 'Đang đồng bộ...' : TAX_COMPLIANCE_STATUS_LABELS.MONITORING_THRESHOLD_BADGE}</span>
        </div>
      </header>

      {loadError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        </div>
      )}

      {!loading && !loadError && reports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] sm:p-8">
          <EmptyState title="Chưa có hồ sơ" description="Cần hộ kinh doanh cấp quyền chia sẻ trước khi kiểm tra tuân thủ." />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Kỳ đối soát:</span>
            {PERIODS.map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  period === p
                    ? 'bg-portal-primary text-portal-primary-text shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] lg:sticky lg:top-4 lg:col-span-4" aria-label="Danh sách hộ kinh doanh">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">Hộ kinh doanh</h2>
                    <p className="mb-0 mt-0.5 text-xs text-slate-500 dark:text-slate-400">{filteredReports.length} trên {reports.length} hồ sơ</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-600 dark:bg-slate-900 dark:text-slate-300">{reports.length}</span>
                </div>

                <div className="relative">
                  <label htmlFor="compliance-search" className="sr-only">Tìm theo tên hộ kinh doanh hoặc mã số thuế</label>
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                  <input
                    id="compliance-search"
                    type="search"
                    placeholder="Tìm HKD, MST..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="min-h-10 w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs font-medium text-slate-900 outline-none transition focus:border-portal-ring focus:ring-2 focus:ring-portal-ring/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

            <div className="max-h-[550px] space-y-2 overflow-y-auto pr-1">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="w-full rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/30 animate-pulse space-y-2">
                    <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-2.5 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                ))
              ) : filteredReports.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 px-3 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Không tìm thấy hồ sơ phù hợp.
                </div>
              ) : filteredReports.map(r => {
                const isSelected = selectedId === r.owner_id;
                const reportScore = typeof r.tax_readiness_score === 'number' ? r.tax_readiness_score : null;
                const selectedScore = isSelected && detail && !detailLoading
                  ? detail.tax_readiness_score
                  : reportScore;
                const exceedsThreshold = (r.s1a?.total_revenue || 0) >= 1_000_000_000;
                const selectedAnomalies = isSelected && detail ? detail.anomaly_count : 0;

                return (
                  <button
                    key={r.owner_id}
                    type="button"
                    data-testid={
                      /cà phê xanh/i.test(r.business_name) ? 'tax-hkd-caphe' : undefined
                    }
                    onClick={() => setSelectedId(r.owner_id)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-portal-border-strong bg-portal-light shadow-sm dark:border-portal-border-strong dark:bg-portal-light'
                        : 'border-slate-200 bg-white hover:border-portal-border-strong hover:bg-portal-light/50 dark:border-slate-800 dark:bg-slate-900/30 dark:hover:border-portal-border-strong dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <strong className="block truncate text-xs font-bold text-slate-900 dark:text-slate-100">{r.business_name}</strong>
                        <span className="mt-1 block font-mono text-[0.6875rem] tabular-nums text-slate-500 dark:text-slate-400">MST: {r.tax_code || 'Chưa đăng ký'}</span>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-portal-text">
                        {typeof selectedScore === 'number' ? `${selectedScore}/100` : 'Chưa đánh giá'}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedAnomalies > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[0.625rem] font-bold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                          <AlertTriangle size={12} aria-hidden="true" />
                          {TAX_COMPLIANCE_STATUS_LABELS.REVIEW_NEEDED_BADGE(selectedAnomalies)}
                        </span>
                      ) : exceedsThreshold ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[0.625rem] font-bold text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                          <AlertTriangle size={12} aria-hidden="true" />
                          {TAX_COMPLIANCE_STATUS_LABELS.EXCEEDS_THRESHOLD_BADGE}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[0.625rem] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                          <CheckCircle2 size={12} aria-hidden="true" />
                          {TAX_COMPLIANCE_STATUS_LABELS.MONITORING_BADGE}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
        </aside>

        <section ref={detailPanelRef} className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] sm:p-5 lg:col-span-8" aria-label="Chi tiết đối soát">
            {detailLoading ? (
              <div className="space-y-4 py-4">
                <div className="skeleton h-14 rounded-lg" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="skeleton h-24 rounded-lg" />
                  <div className="skeleton h-24 rounded-lg" />
                </div>
                <div className="skeleton h-20 rounded-lg" />
              </div>
            ) : detailError ? (
              <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
                <AlertCircle size={28} className="text-red-600 dark:text-red-400" aria-hidden="true" />
                <strong className="text-sm text-slate-900 dark:text-slate-100">Không thể tải kết quả đối soát</strong>
                <p className="m-0 max-w-md text-xs text-slate-500 dark:text-slate-400">{detailError}</p>
              </div>
            ) : !detail ? (
              <div className="flex min-h-64 items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">Chọn hộ kinh doanh để xem chi tiết.</div>
            ) : (
              <>
                <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="m-0 font-display text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                      {detail.owner?.business_name || 'Hộ kinh doanh'}
                    </h2>
                    <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                      MST: {detail.owner?.tax_code || 'Chưa đăng ký'} • Đối soát doanh thu {(detail.reconciliation?.total_revenue || 0) >= 1_000_000_000 ? 'Mẫu S2a-HKD' : 'Mẫu S1a-HKD'}
                    </span>
                  </div>
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-portal-badge-border bg-portal-badge-bg px-3 py-1 text-xs font-bold text-portal-badge-text">
                    <CheckCircle2 size={13} aria-hidden="true" /> Kết quả hỗ trợ rà soát
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div
                    data-testid="tax-readiness-meter"
                    className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                  >
                    {typeof detail.tax_readiness_score === 'number' ? (
                      <FintechScoreMeter
                        label="Sẵn sàng quyết toán thuế"
                        value={Math.min(100, Math.max(0, detail.tax_readiness_score))}
                        variant="tax"
                      />
                    ) : (
                      <div className="space-y-1">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Sẵn sàng quyết toán thuế</span>
                        <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Chưa đánh giá</div>
                      </div>
                    )}
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <FintechScoreMeter
                      label="Độ đầy đủ hồ sơ đối soát"
                      value={
                        typeof detail.data_completeness === 'number'
                          ? Math.min(100, Math.max(0, detail.data_completeness))
                          : 0
                      }
                      variant="hkd"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900 sm:grid-cols-3">
                  <div className="min-w-0">
                    <span className="mb-1 block text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Doanh thu chịu thuế</span>
                    <strong className="block truncate font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      <span aria-live="polite">{fmtVND(detail.reconciliation?.total_revenue || 0)}</span>
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="mb-1 block text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Chi phí hợp lệ</span>
                    <strong className="block truncate font-mono text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">
                      <span aria-live="polite">{fmtVND(detail.reconciliation?.total_expense || 0)}</span>
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="mb-1 block text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Tổng số giao dịch</span>
                    <strong className="block font-mono text-sm font-bold tabular-nums text-portal-text">
                      <span aria-live="polite">{detail.reconciliation?.transaction_count || 0} GD</span>
                    </strong>
                  </div>
                </div>

                {s2aReport?.estimated_tax && (
                  <div
                    data-testid="tax-s2a-estimate"
                    className="space-y-3 rounded-lg border border-portal-border-strong bg-portal-light p-4"
                  >
                    <div className="flex items-start gap-2">
                      <FileText size={15} className="mt-0.5 shrink-0 text-portal-text" aria-hidden="true" />
                      <div>
                        <strong className="block text-xs text-portal-text">Thuế ước tính theo S2a-HKD</strong>
                        <span className="mt-0.5 block text-[0.6875rem] text-slate-600 dark:text-slate-400">
                          {s2aReport.industry_group_label || s2aReport.industry_group}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                      <div>
                        <span className="block text-[0.6875rem] text-slate-500 dark:text-slate-400">GTGT ({s2aReport.tax_rates?.gtgt}%)</span>
                        <strong className="mt-0.5 block font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{fmtVND(s2aReport.estimated_tax.tax_gtgt)}</strong>
                      </div>
                      <div>
                        <span className="block text-[0.6875rem] text-slate-500 dark:text-slate-400">TNCN ({s2aReport.tax_rates?.tncn}%)</span>
                        <strong className="mt-0.5 block font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">{fmtVND(s2aReport.estimated_tax.tax_tncn)}</strong>
                      </div>
                      <div>
                        <span className="block text-[0.6875rem] text-slate-500 dark:text-slate-400">Nghĩa vụ thuế GTGT & TNCN</span>
                        {!s2aReport.exceeds_threshold ? (
                          <>
                            <strong className="mt-0.5 block font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{TAX_COMPLIANCE_STATUS_LABELS.EXEMPTION_NOTICE_TITLE}</strong>
                            <span className="block text-[0.625rem] text-slate-400 dark:text-slate-500">Mô phỏng nếu vượt: {fmtVND(s2aReport.estimated_tax.total_tax)}</span>
                          </>
                        ) : (
                          <strong className="mt-0.5 block font-mono font-bold tabular-nums text-portal-text">{fmtVND(s2aReport.estimated_tax.total_tax)}</strong>
                        )}
                      </div>
                    </div>
                    {!s2aReport.exceeds_threshold && (
                      <p className="m-0 rounded-md bg-emerald-50 px-3 py-2 text-[0.6875rem] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {TAX_COMPLIANCE_STATUS_LABELS.EXEMPTION_NOTICE_DESC}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="m-0 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">Giao dịch cần rà soát</h3>
                    <span className={`rounded-full px-2.5 py-1 font-mono text-xs font-bold ${detail.anomaly_count > 0 ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'}`}>
                      <span aria-live="polite">{detail.anomaly_count || 0}</span>
                    </span>
                  </div>

                  {(!detail.anomalies || detail.anomalies.length === 0) ? (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-300">
                      <CheckCircle2 size={15} className="shrink-0" aria-hidden="true" /> {TAX_COMPLIANCE_STATUS_LABELS.NO_ANOMALY_CLEAN}
                    </div>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                      {detail.anomalies.map(a => (
                        <article key={a.id} className="space-y-3 rounded-lg border border-red-200 bg-red-50/40 p-3 text-xs dark:border-red-900 dark:bg-red-950/20">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex min-w-0 items-start gap-2">
                              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                              <div className="min-w-0">
                                <strong className="block text-red-900 dark:text-red-200">{a.description}</strong>
                                <span className="mt-1 block text-[0.6875rem] text-slate-500 dark:text-slate-400">Ngày giao dịch: {fmtDate(a.transaction_date)}</span>
                              </div>
                            </div>
                            <span className="shrink-0 font-mono font-bold tabular-nums text-red-700 dark:text-red-300">{fmtVND(a.amount)}</span>
                          </div>

                          <div className="border-t border-red-200 pt-2 dark:border-red-900">
                            <span className="mb-1.5 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-red-700 dark:bg-red-950/60 dark:text-red-300">Cần kiểm tra</span>
                            <ul className="m-0 space-y-1 pl-4 text-[0.6875rem] leading-5 text-slate-700 dark:text-slate-300">
                              {a.anomaly_explanation?.reasons?.map((reason, index) => (
                                <li key={index}><strong>{reason.title}:</strong> {reason.detail}</li>
                              ))}
                            </ul>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
        </section>
      </div>
      </>
      )}
    </div>
  );
}

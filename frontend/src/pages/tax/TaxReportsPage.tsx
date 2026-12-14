import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import FintechScoreMeter from '../../components/fintech/FintechScoreMeter';
import { currentQuarterPeriod } from '../../utils/period';
import { initials, type TaxReport } from './shared';
import { fmtVND } from '../../utils/format';
import { LEGAL_REFS } from '../../constants/legal';

const currentYear = new Date().getFullYear();

const QUARTER_PERIODS = [
  `${currentYear}-Q1`,
  `${currentYear}-Q2`,
  `${currentYear}-Q3`,
  `${currentYear}-Q4`,
];

const YEAR_PERIODS = [
  String(currentYear),
  String(currentYear - 1),
];

export default function TaxReportsPage() {
  const [period, setPeriod] = useState(currentQuarterPeriod());
  const [reports, setReports] = useState<TaxReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const activeRequestRef = useRef(0);

  const load = useCallback(async () => {
    const reqId = ++activeRequestRef.current;
    setLoading(true);
    setError(null);

    try {
      const data = await fetchCached(`tax-reports:${period}`, () => api.taxReports(period));
      if (reqId !== activeRequestRef.current) return;
      setReports(data);
      setExpandedId(null);
      setLastUpdated(new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      }));
    } catch {
      if (reqId !== activeRequestRef.current) return;
      setError('Không thể tải báo cáo S1a. Vui lòng thử lại.');
    } finally {
      if (reqId === activeRequestRef.current) setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDownload = (r: TaxReport) => {
    const blob = new Blob([JSON.stringify(r.s1a, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `s1a-${period}-hkd-${r.owner_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-4xl">
          <div className="mb-2 inline-flex items-center gap-2 rounded-md border border-portal-badge-border bg-portal-badge-bg px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wide text-portal-badge-text">
            {LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR}
          </div>
          <h1 className="m-0 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl [text-wrap:balance]">
            Sổ Kế Toán HKD (S1a / S2a)
          </h1>
          <p className="mb-0 mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400 [text-wrap:pretty]">
            Theo dõi doanh thu, chi phí và mức độ sẵn sàng quyết toán của các hộ kinh doanh theo {LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR} và {LEGAL_REFS.TAX_THRESHOLD_1B}.
          </p>
        </div>

        <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-portal-badge-border bg-portal-badge-bg px-3 py-2 text-xs font-semibold text-portal-badge-text">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>{loading ? 'Đang đồng bộ...' : `${reports.length} báo cáo đã nộp`}</span>
        </div>
      </header>

      <section aria-label="Chọn kỳ báo cáo" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c111c]">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-6">
            <div>
              <span className="mb-2 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Theo quý</span>
              <div className="flex flex-wrap gap-2">
                {QUARTER_PERIODS.map(q => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={period === q}
                    className={`min-h-9 rounded-lg border px-3 text-xs font-bold transition-colors ${period === q ? 'border-portal-primary bg-portal-primary text-portal-primary-text shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-portal-border-strong hover:bg-portal-light hover:text-portal-text dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-portal-border-strong dark:hover:bg-portal-light dark:hover:text-portal-text'}`}
                    onClick={() => setPeriod(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Theo năm</span>
              <div className="flex flex-wrap gap-2">
                {YEAR_PERIODS.map(q => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={period === q}
                  className={`min-h-9 rounded-lg border px-3 text-xs font-bold transition-colors ${period === q ? 'border-portal-primary bg-portal-primary text-portal-primary-text shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-portal-border-strong hover:bg-portal-light hover:text-portal-text dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-portal-border-strong dark:hover:bg-portal-light dark:hover:text-portal-text'}`}
                  onClick={() => setPeriod(q)}
                >
                  {q}
                </button>
              ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-slate-500 dark:text-slate-400">Cập nhật lúc {lastUpdated}</span>
            )}
            <button
              type="button"
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-portal-primary bg-portal-primary px-4 text-xs font-bold text-portal-primary-text transition-colors hover:bg-portal-primary-hover"
              onClick={() => void load()}
            >
              <RefreshCw size={14} aria-hidden="true" />
              Làm mới
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => void load()} className="inline-flex min-h-9 items-center justify-center rounded-lg border border-red-300 bg-white px-4 text-xs font-bold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
            Thử lại
          </button>
        </div>
      )}

      {!error && (loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="min-h-[160px] rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] animate-pulse">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="h-12 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-12 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-12 rounded-lg bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0c111c] sm:p-8">
            <EmptyState
              title="Chưa có báo cáo nào cho kỳ này"
              description={`Không có hộ kinh doanh nào gửi báo cáo S1a cho kỳ ${period}.`}
            />
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map(r => {
            const monthly = r.s1a?.monthly_breakdown || {};
            const isExpanded = expandedId === r.owner_id;
            const revenue = r.s1a?.total_revenue;
            const expense = r.s1a?.total_expense;
            const taxableIncome = typeof revenue === 'number' && typeof expense === 'number'
              ? revenue - expense
              : null;

            return (
              <article key={r.owner_id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-[#0c111c]">
                <header className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-portal-badge-border bg-portal-badge-bg font-display text-sm font-bold text-portal-badge-text">
                        {initials(r.business_name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="m-0 truncate font-display text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base [text-wrap:balance]">{r.business_name}</h2>
                          <span className="inline-flex rounded-full border border-portal-badge-border bg-portal-badge-bg px-2 py-0.5 text-[0.6875rem] font-bold text-portal-badge-text">Kỳ {r.s1a?.period || period}</span>
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[0.6875rem] font-bold ${
                            r.s1a?.exceeds_threshold
                              ? 'border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}>
                            {r.s1a?.exceeds_threshold ? 'Mẫu S2a-HKD (> 1 tỷ)' : 'Mẫu S1a-HKD (≤ 1 tỷ)'}
                          </span>
                        </div>
                        <p className="m-0 mt-1 text-xs text-slate-500 dark:text-slate-400">
                          MST: <span className="font-mono tabular-nums">{r.tax_code || '-'}</span> · {r.region || 'Toàn quốc'} · {r.industry || 'Chưa phân loại'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={`monthly-${r.owner_id}`}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-portal-border-strong bg-portal-light px-3.5 text-xs font-bold text-portal-text transition-colors hover:border-portal-primary hover:bg-portal-primary hover:text-portal-primary-text dark:border-portal-border-strong dark:bg-portal-light dark:text-portal-text dark:hover:bg-portal-primary dark:hover:text-portal-primary-text"
                        onClick={() => setExpandedId(isExpanded ? null : r.owner_id)}
                      >
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        {isExpanded ? 'Ẩn chi tiết tháng' : 'Xem chi tiết tháng'}
                      </button>
                      <button
                        type="button"
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 transition-colors hover:border-portal-border-strong hover:bg-portal-light hover:text-portal-text dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-portal-border-strong dark:hover:bg-portal-light dark:hover:text-portal-text"
                        onClick={() => handleDownload(r)}
                      >
                        <Download size={15} /> Tải {r.s1a?.exceeds_threshold ? 'S2a' : 'S1a'} JSON
                      </button>
                    </div>
                  </header>

                  <div className="grid grid-cols-1 gap-4 border-t border-slate-100 px-4 py-4 dark:border-slate-800 md:grid-cols-2 sm:px-5">
                    <FintechScoreMeter
                      label="Chỉ số sẵn sàng quyết toán thuế"
                      value={typeof r.tax_readiness_score === 'number' ? r.tax_readiness_score : 0}
                      variant="tax"
                    />

                    <div className="grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900 sm:grid-cols-3">
                      <div className="min-w-0">
                        <span className="mb-1 block text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Doanh thu chịu thuế</span>
                        <strong className="block truncate font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400" title={typeof revenue === 'number' ? fmtVND(revenue) : undefined}>
                          {typeof revenue === 'number' ? fmtVND(revenue) : '-'}
                        </strong>
                      </div>
                      <div className="min-w-0">
                        <span className="mb-1 block text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Chi phí hợp lệ</span>
                        <strong className="block truncate font-mono text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200" title={typeof expense === 'number' ? fmtVND(expense) : undefined}>
                          {typeof expense === 'number' ? fmtVND(expense) : '-'}
                        </strong>
                      </div>
                      <div className="min-w-0">
                        <span className="mb-1 block text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Thu nhập chịu thuế</span>
                        <strong className={`block truncate font-mono text-sm font-bold tabular-nums ${taxableIncome !== null && taxableIncome < 0 ? 'text-red-600 dark:text-red-400' : 'text-portal-text'}`} title={taxableIncome !== null ? fmtVND(taxableIncome) : undefined}>
                          {taxableIncome !== null ? fmtVND(taxableIncome) : '-'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div id={`monthly-${r.owner_id}`} className="space-y-3 border-t border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">
                      <span className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                        Chi tiết từng tháng trong kỳ ({r.s1a?.period || period})
                      </span>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                              <th className="p-3 pl-4">Tháng</th>
                              <th className="p-3 text-right">Doanh thu chịu thuế</th>
                              <th className="p-3 text-right">Chi phí hợp lệ</th>
                              <th className="p-3 text-right pr-4">Thu nhập chịu thuế</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {Object.entries(monthly).length > 0 ? Object.entries(monthly).map(([m, val]) => {
                              const monthlyIncome = val.revenue - val.expense;
                              return (
                                <tr key={m} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60">
                                  <td className="p-3 pl-4 font-mono font-bold text-slate-900 dark:text-slate-100">{m}</td>
                                  <td className="p-3 text-right font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{fmtVND(val.revenue)}</td>
                                  <td className="p-3 text-right font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">{fmtVND(val.expense)}</td>
                                  <td className={`p-3 pr-4 text-right font-mono font-bold tabular-nums ${monthlyIncome < 0 ? 'text-red-600 dark:text-red-400' : 'text-portal-text'}`}>{fmtVND(monthlyIncome)}</td>
                                </tr>
                              );
                            }) : (
                              <tr>
                                <td colSpan={4} className="p-6 text-center text-slate-500 dark:text-slate-400">Chưa có dữ liệu chi tiết theo tháng.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
              </article>
            );
          })}
        </div>
      ))}
    </div>
  );
}

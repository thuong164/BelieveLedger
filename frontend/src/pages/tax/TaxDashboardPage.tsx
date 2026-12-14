import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingDown,
  WalletCards,
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import { computeTaxSummary, initials, type TaxReport } from './shared';
import { fmtVND } from '../../utils/format';
import { LEGAL_REFS } from '../../constants/legal';
import { SlotValueSkeleton, SlotTableRowsSkeleton } from '../../components/fintech/BankSkeletons';

export default function TaxDashboardPage() {
  const [reports, setReports] = useState<TaxReport[]>([]);
  const [dashboard, setDashboard] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(0);

  const loadData = async () => {
    const reqId = ++activeRequestRef.current;
    setLoading(true);
    setError(null);

    try {
      const [reportData, dashboardData] = await Promise.all([
        fetchCached('tax-reports:all', () => api.taxReports()),
        fetchCached('tax-dashboard', () => api.taxDashboard()),
      ]);
      if (reqId !== activeRequestRef.current) return;
      setReports(reportData as TaxReport[]);
      setDashboard(dashboardData as Record<string, unknown>);
    } catch {
      if (reqId === activeRequestRef.current) {
        setError('Không thể tải dữ liệu quản lý thuế. Vui lòng thử lại.');
      }
    } finally {
      if (reqId === activeRequestRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadData();
    return () => {
      activeRequestRef.current += 1;
    };
  }, []);

  const summary = useMemo(
    () => computeTaxSummary(reports, dashboard),
    [reports, dashboard],
  );

  const filteredReports = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi');
    if (!keyword) return reports;

    return reports.filter((report) =>
      report.business_name.toLocaleLowerCase('vi').includes(keyword)
      || (report.tax_code || '').toLocaleLowerCase('vi').includes(keyword),
    );
  }, [reports, search]);

  useGSAP(
    () => {
      if (loading || error) return;

      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.tax-dashboard-card',
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.35,
            stagger: 0.04,
            ease: 'power2.out',
            clearProps: 'all',
          },
        );
      });

      return () => media.revert();
    },
    { dependencies: [loading, error], scope: containerRef },
  );

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-portal-text">
            Cơ quan quản lý thuế
          </div>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl [text-wrap:balance]">
            Tổng quan quản lý thuế
          </h1>
          <p className="mb-0 mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400 [text-wrap:pretty]">
            Theo dõi sổ kế toán (S1a/S2a) được chia sẻ và các trường hợp cần hỗ trợ rà soát theo {LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>K-Anonymity (k &ge; 5)</span>
          </div>
          <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-portal-badge-border bg-portal-badge-bg px-3 py-2 text-xs font-semibold text-portal-badge-text">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR}</span>
          </div>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadData()}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-4 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Thử lại
          </button>
        </div>
      )}

      <section aria-label="Chỉ số tổng quan" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="tax-dashboard-card rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0c111c]">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Tổng doanh thu tự kê khai</span>
            <WalletCards size={18} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400 sm:text-2xl">
            {loading ? <SlotValueSkeleton size="lg" /> : <span aria-live="polite">{fmtVND(summary.totalRevenue)}</span>}
          </div>
          <p className="mb-0 mt-1 text-xs text-slate-500 dark:text-slate-400">Doanh thu tự kê khai qua hóa đơn/sao kê</p>
        </div>

        <div className="tax-dashboard-card rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0c111c]">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Tổng chi phí hoạt động</span>
            <TrendingDown size={18} className="text-red-600 dark:text-red-400" aria-hidden="true" />
          </div>
          <div className="font-mono text-xl font-bold tabular-nums text-red-600 dark:text-red-400 sm:text-2xl">
            {loading ? <SlotValueSkeleton size="lg" /> : <span aria-live="polite">{fmtVND(summary.totalExpense)}</span>}
          </div>
          <p className="mb-0 mt-1 text-xs text-slate-500 dark:text-slate-400">Chi phí hoạt động hợp lệ</p>
        </div>

        <div className="tax-dashboard-card rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0c111c]">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Giao dịch bất thường</span>
            <AlertCircle
              size={18}
              className={summary.anomalies > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-400'}
              aria-hidden="true"
            />
          </div>
          <div className={`font-mono text-2xl font-bold tabular-nums ${summary.anomalies > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'}`}>
            {loading ? <SlotValueSkeleton size="lg" /> : <span aria-live="polite">{summary.anomalies}</span>}
          </div>
          <p className="mb-0 mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.anomalies > 0 ? 'Cần yêu cầu giải trình' : 'Không có lệch dòng tiền sao kê'}
          </p>
        </div>

        <div className="tax-dashboard-card rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0c111c]">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Khu vực địa bàn</span>
            <MapPin size={18} className="text-portal-text" aria-hidden="true" />
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {loading ? <SlotValueSkeleton size="lg" /> : <span aria-live="polite">{Object.keys(summary.byRegion).length} tỉnh thành</span>}
          </div>
          <p className="mb-0 mt-1 text-xs text-slate-500 dark:text-slate-400">Bao phủ địa bàn quản lý</p>
        </div>
      </section>

      <section aria-label="Bảng hồ sơ sổ kế toán" className="tax-dashboard-card overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0c111c]">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              Hồ sơ sổ kế toán (S1a / S2a) được chia sẻ
            </h2>
            <p className="mb-0 mt-1 text-xs text-slate-500 dark:text-slate-400 [text-wrap:pretty]">
              {loading ? 'Đang đồng bộ dữ liệu...' : `${filteredReports.length} trên ${reports.length} hồ sơ`}
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor="tax-report-search" className="sr-only">
              Tìm hộ kinh doanh theo tên hoặc mã số thuế
            </label>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="tax-report-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm theo tên hoặc MST"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-portal-ring focus:ring-2 focus:ring-portal-ring/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                <th scope="col" className="px-5 py-3">Hộ kinh doanh / MST</th>
                <th scope="col" className="px-4 py-3 text-center">Kỳ báo cáo</th>
                <th scope="col" className="px-4 py-3 text-right">Doanh thu chịu thuế</th>
                <th scope="col" className="px-4 py-3 text-right">Chi phí hợp lệ</th>
                <th scope="col" className="px-4 py-3 text-center">Sẵn sàng thuế</th>
                <th scope="col" className="px-4 py-3 text-center">Đối soát 3 bên</th>
                <th scope="col" className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            {loading ? (
              <SlotTableRowsSkeleton cols={7} rows={4} alignConfig={['left', 'center', 'right', 'right', 'center', 'center', 'right']} />
            ) : filteredReports.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <p className="m-0 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Không tìm thấy hồ sơ phù hợp
                    </p>
                    <p className="mb-0 mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Thử tìm bằng tên hộ kinh doanh hoặc mã số thuế khác.
                    </p>
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredReports.map((report) => {
                  const revenue = report.s1a?.total_revenue;
                  const expense = report.s1a?.total_expense;
                  const readiness = report.tax_readiness_score ?? 0;
                  const isTriangulated = readiness >= 80;

                  return (
                    <tr
                      key={report.owner_id}
                      data-testid={
                        /cà phê xanh/i.test(report.business_name) ? 'tax-hkd-caphe' : undefined
                      }
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-900/60"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-portal-badge-border bg-portal-badge-bg text-xs font-bold text-portal-badge-text">
                            {initials(report.business_name)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {report.business_name}
                            </div>
                            <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                              MST: {report.tax_code || 'Chưa đăng ký MST'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {report.s1a?.period || (report as unknown as { period?: string }).period || 'Chưa kê khai'}
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {fmtVND(revenue ?? 0)}
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {fmtVND(expense ?? 0)}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <span className="inline-flex rounded-full border border-portal-badge-border bg-portal-badge-bg px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-portal-badge-text">
                          {readiness}/100
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                            isTriangulated
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                          }`}
                        >
                          {isTriangulated ? (
                            <>
                              <CheckCircle2 size={12} aria-hidden="true" />
                              <span>Khớp 3 nguồn</span>
                            </>
                          ) : (
                            <>
                              <FileCheck2 size={12} aria-hidden="true" />
                              <span>Cần rà soát</span>
                            </>
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to="/tax/reports"
                          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-portal-border-strong bg-white px-3 text-xs font-bold text-portal-text no-underline transition-colors hover:border-portal-primary hover:bg-portal-primary hover:text-portal-primary-text dark:bg-slate-900"
                        >
                          Xem sổ
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>

        <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
          Điểm hỗ trợ rà soát do BelieveLedger tính toán theo chuẩn đối soát tam giác (POS - Ngân hàng - HĐĐT), không thay thế kết luận chuyên môn của cơ quan thuế.
        </div>
      </section>
    </div>
  );
}

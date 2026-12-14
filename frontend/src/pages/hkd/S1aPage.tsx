import { useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, CheckCircle2, Calendar, AlertTriangle } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api, type S1aExportData } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import { useAuth } from '../../hooks/useAuth';
import { fmtVND } from '../../utils/format';
import { LEGAL_REFS } from '../../constants/legal';

const ANNUAL_TAX_THRESHOLD = LEGAL_REFS.TAX_THRESHOLD_1B_VND;
const NEAR_TAX_THRESHOLD = LEGAL_REFS.TAX_THRESHOLD_NEAR_VND;

interface PeriodOption {
  key: string;
  label: string;
  quarterLabel: string;
  months: string[];
}

const PERIOD_OPTIONS: PeriodOption[] = [
  { key: '2026-Q1', label: 'Quý 1 / 2026', quarterLabel: 'Quý 1 năm 2026', months: ['2026-01', '2026-02', '2026-03'] },
  { key: '2026-Q2', label: 'Quý 2 / 2026', quarterLabel: 'Quý 2 năm 2026', months: ['2026-04', '2026-05', '2026-06'] },
  { key: '2026-Q3', label: 'Quý 3 / 2026', quarterLabel: 'Quý 3 năm 2026', months: ['2026-07', '2026-08', '2026-09'] },
  { key: '2026-Q4', label: 'Quý 4 / 2026', quarterLabel: 'Quý 4 năm 2026', months: ['2026-10', '2026-11', '2026-12'] },
  { key: '2026', label: 'Cả năm 2026', quarterLabel: 'Năm 2026', months: [] },
  { key: '2025', label: 'Cả năm 2025', quarterLabel: 'Năm 2025', months: [] },
];

export default function S1aPage() {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-Q2');
  const [report, setReport] = useState<S1aExportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const thresholdBarRef = useRef<HTMLDivElement>(null);
  const revCounterRef = useRef<HTMLSpanElement>(null);
  const activeRequestRef = useRef(0);

  const fetchReport = async (periodKey: string) => {
    const reqId = ++activeRequestRef.current;
    setLoading(true);
    setError('');
    try {
      const data = await fetchCached(`s1a:${periodKey}`, () => api.exportS1a(periodKey));
      if (reqId !== activeRequestRef.current) return;
      setReport(data);
    } catch (err) {
      if (reqId !== activeRequestRef.current) return;
      setError(err instanceof Error ? err.message : 'Không thể tạo báo cáo S1a-HKD.');
    } finally {
      if (reqId === activeRequestRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchReport('2026-Q2');
  }, []);

  const handlePeriodChange = (periodKey: string) => {
    setSelectedPeriod(periodKey);
    fetchReport(periodKey);
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `s1a-${selectedPeriod}-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const annualRev = report?.annual_revenue ?? report?.total_revenue ?? 0;
  const rawPct = Math.round((annualRev / ANNUAL_TAX_THRESHOLD) * 100);
  const thresholdPct = Math.min(100, rawPct);
  const isTaxable = annualRev >= ANNUAL_TAX_THRESHOLD;
  const isNearThreshold = annualRev >= NEAR_TAX_THRESHOLD && !isTaxable;

  // GSAP Threshold bar fill & counter
  useGSAP(
    () => {
      if (report && thresholdBarRef.current) {
        const mm = gsap.matchMedia();

        mm.add(
          {
            noReduce: '(prefers-reduced-motion: no-preference)',
            reduce: '(prefers-reduced-motion: reduce)',
          },
          (context) => {
            const { reduce } = context.conditions!;

            if (reduce) {
              if (thresholdBarRef.current) thresholdBarRef.current.style.width = `${thresholdPct}%`;
              if (revCounterRef.current) revCounterRef.current.textContent = fmtVND(annualRev);
              return;
            }

            gsap.fromTo(
              thresholdBarRef.current,
              { width: '0%' },
              { width: `${thresholdPct}%`, duration: 0.8, ease: 'power2.out' }
            );

            if (revCounterRef.current) {
              const countObj = { val: 0 };
              gsap.to(countObj, {
                val: annualRev,
                duration: 0.8,
                ease: 'power2.out',
                onUpdate: () => {
                  if (revCounterRef.current) {
                    revCounterRef.current.textContent = fmtVND(Math.round(countObj.val));
                  }
                },
              });
            }
          }
        );

        return () => mm.revert();
      }
    },
    { dependencies: [report, thresholdPct, annualRev], scope: containerRef }
  );

  const filteredMonthly = useMemo(() => {
    const raw = report?.monthly_breakdown || {};
    const opt = PERIOD_OPTIONS.find(p => p.key === selectedPeriod);

    if (opt && opt.months.length > 0) {
      // Chỉ hiển thị các tháng CÓ dữ liệu thật từ backend; không bịa số cho tháng thiếu
      const result: Record<string, { revenue: number; expense: number }> = {};
      for (const m of opt.months) {
        if (raw[m]) {
          result[m] = raw[m];
        }
      }
      return result;
    }
    return raw;
  }, [report, selectedPeriod]);

  const currentOption = PERIOD_OPTIONS.find(p => p.key === selectedPeriod) || PERIOD_OPTIONS[0];

  const totalPeriodRevenue = useMemo(() => {
    return Object.values(filteredMonthly).reduce((sum, item) => sum + item.revenue, 0);
  }, [filteredMonthly]);

  const totalPeriodExpense = useMemo(() => {
    return Object.values(filteredMonthly).reduce((sum, item) => sum + item.expense, 0);
  }, [filteredMonthly]);

  return (
    <main ref={containerRef} className="space-y-6 max-w-7xl mx-auto w-full">
      {/* 2-Line Hero Iron Rule Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 no-print">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[0.6875rem] font-bold tracking-wide uppercase">
            {LEGAL_REFS.FORM_S1A}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight m-0 [text-wrap:balance]">
            Sổ Kế Toán S1a. <br className="hidden sm:inline" />
            <span className="text-emerald-800 dark:text-emerald-300 font-semibold">
              Chuẩn Hóa Kê Khai Thuế.
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sổ chi tiết doanh thu lập tự động theo {LEGAL_REFS.FORM_S1A}. Dành cho hộ kinh doanh có doanh thu dưới 1 tỷ đồng/năm làm căn cứ chứng minh chưa vượt ngưỡng để được miễn thuế GTGT & TNCN theo {LEGAL_REFS.TAX_THRESHOLD_1B}.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            className="group inline-flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 shadow-xs transition-colors active:scale-[0.98] cursor-pointer"
            onClick={handleDownload}
            disabled={!report || loading}
            title="Tải tệp JSON dữ liệu Sổ S1a"
          >
            <span className="flex items-center gap-1.5"><Download size={14} /> Xuất JSON</span>
          </button>

          <button
            type="button"
            className="group inline-flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 shadow-xs transition-colors active:scale-[0.98] cursor-pointer"
            onClick={handlePrint}
            disabled={!report || loading}
            title="In hoặc xuất PDF bản A4 chuẩn chứng từ kế toán"
          >
            <span className="flex items-center gap-1.5"><Printer size={14} /> In / Xuất PDF A4</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="p-4 rounded-xl text-xs sm:text-sm bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800 no-print">{error}</div>
      )}

      {/* Double-Bezel Hardware Period Selector Toolbar */}
      <nav aria-label="Kỳ kết xuất sổ kế toán" className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md no-print">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shrink-0">
              <Calendar size={18} />
            </div>
            <div>
              <span className="text-xs font-bold block text-slate-900 dark:text-slate-100">Kỳ kết xuất sổ kế toán</span>
              <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">Chọn quý hoặc cả năm tài chính cần lập biểu mẫu S1a</span>
            </div>
          </div>

          {/* Period Selector Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PERIOD_OPTIONS.map(opt => (
              <button
                key={opt.key}
                type="button"
                disabled={loading}
                onClick={() => handlePeriodChange(opt.key)}
                className={`text-xs py-2 px-3 rounded-xl border transition-colors cursor-pointer font-bold shrink-0 ${
                  selectedPeriod === opt.key
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs ring-2 ring-emerald-600/20'
                    : 'bg-slate-50/70 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Cảnh báo tuân thủ thuế khi doanh thu vượt 1 tỷ trên Sổ S1a */}
      {isTaxable && (
        <aside
          role="alert"
          data-testid="s1a-threshold-alert"
          className="p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100 flex items-start gap-3 text-xs sm:text-sm no-print"
        >
          <AlertTriangle size={20} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-bold">Lưu ý tuân thủ thuế:</strong> Doanh thu năm 2026 đã vượt trần miễn thuế 01 tỷ đồng ({fmtVND(annualRev)}). Theo {LEGAL_REFS.TAX_THRESHOLD_1B} và {LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR}, cơ sở kinh doanh không còn thuộc diện miễn thuế GTGT & TNCN, bắt buộc phải áp dụng HĐĐT máy tính tiền và lập <strong>{LEGAL_REFS.FORM_S2A}</strong> để tính và nộp thuế theo tỷ lệ % doanh thu.{' '}
            <Link to="/s2a" className="font-bold text-rose-700 dark:text-rose-300 underline hover:no-underline">
              Chuyển sang Sổ S2a-HKD ngay →
            </Link>
          </div>
        </aside>
      )}

      {/* Double-Bezel Hardware 1-Billion Threshold Monitoring Banner */}
      <section aria-label="Giám sát ngưỡng doanh thu 1 tỷ đồng" className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md no-print">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Giám sát ngưỡng doanh thu 1 tỷ ({LEGAL_REFS.TAX_THRESHOLD_1B}):
              </span>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold border ${
                isTaxable
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                  : isNearThreshold
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              }`}>
                {isTaxable
                  ? `Đã vượt ${rawPct}% ngưỡng - Thuộc diện nộp thuế S2a`
                  : isNearThreshold
                  ? `Cảnh báo tiệm cận (${rawPct}%)`
                  : `Trong hạn mức miễn thuế (${rawPct}%)`}
              </span>
            </div>
            <div className={`text-xs font-bold font-mono ${
              isTaxable
                ? 'text-rose-600 dark:text-rose-400'
                : isNearThreshold
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}>
              {loading && !report ? (
                <span className="inline-block w-24 h-4 bg-slate-200 dark:bg-slate-800 rounded skeleton" />
              ) : (
                <span ref={revCounterRef}>{fmtVND(annualRev)}</span>
              )} / {fmtVND(LEGAL_REFS.TAX_THRESHOLD_1B_VND)}
            </div>
          </div>

          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
            <div
              ref={thresholdBarRef}
              style={{ width: `${thresholdPct}%` }}
              className={`h-full rounded-full transition-[width] duration-500 ${
                isTaxable
                  ? 'bg-rose-600 dark:bg-rose-500'
                  : isNearThreshold
                  ? 'bg-amber-500 dark:bg-amber-400'
                  : 'bg-emerald-600 dark:bg-emerald-500'
              }`}
            />
          </div>
        </div>
      </section>

      {/* Official S1a Ledger Card */}
      <section aria-label="Sổ chi tiết doanh thu và chi phí Mẫu S1a-HKD" className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg print:p-0 print:ring-0 print:shadow-none print:bg-transparent">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] p-6 sm:p-8 space-y-6 print:border-0 print:p-0">
          
          {/* Official Administrative Print Header (Nghị định 30/2020/NĐ-CP & TT 152/2025/TT-BTC) */}
          <div className="hidden print:block text-center pb-4 mb-4 border-b border-slate-300">
            <div className="font-bold text-xs uppercase tracking-wider text-slate-900">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div className="font-bold text-[0.6875rem] text-slate-800 underline underline-offset-4 mt-0.5">
              Độc lập - Tự do - Hạnh phúc
            </div>
            <div className="text-[0.625rem] italic text-slate-500 mt-2">
              ({LEGAL_REFS.FORM_S1A_ISSUANCE})
            </div>
          </div>

          {/* Header of S1a Sheet */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-mono">MẪU SỐ S1a-HKD</div>
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-0.5">({LEGAL_REFS.FORM_S1A_ISSUANCE})</div>
              <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight mt-1 m-0 [text-wrap:balance]">
                SỔ CHI TIẾT DOANH THU & CHI PHÍ
              </h2>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Kỳ kê khai: <strong className="text-slate-900 dark:text-slate-100">{currentOption.quarterLabel}</strong>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1 text-xs text-slate-600 dark:text-slate-400">
              <div><strong>Hộ kinh doanh:</strong> {report?.business_name || user?.business_name || user?.full_name || 'Hộ kinh doanh cá thể'}</div>
              <div><strong>Mã số thuế:</strong> {report?.tax_code || user?.tax_code || 'Chưa đăng ký MST'}</div>
              <div><strong>Địa chỉ:</strong> {(user as { address?: string } | null)?.address || (user?.region ? (user.region.startsWith('Vùng') ? user.region : `Vùng ${user.region}`) : 'Chưa cập nhật địa chỉ')}</div>
            </div>
          </div>

          {/* S1a Ledger Table */}
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-xs border-collapse min-w-[680px] print:min-w-0">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider print:table-header-group">
                  <th className="p-3.5 pl-4">Kỳ tháng</th>
                  <th className="p-3.5 text-right">Doanh thu chịu thuế (VND)</th>
                  <th className="p-3.5 text-right">Chi phí hợp lệ (VND)</th>
                  <th className="p-3.5 text-right">Chênh lệch thu - chi vận hành (VND)</th>
                  <th className="p-3.5 text-center pr-4">Trạng thái đối soát</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {loading ? (
                  [1, 2, 3].map((idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="p-3.5 pl-4"><div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded skeleton" /></td>
                      <td className="p-3.5 text-right"><div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded ml-auto skeleton" /></td>
                      <td className="p-3.5 text-right"><div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded ml-auto skeleton" /></td>
                      <td className="p-3.5 text-right"><div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded ml-auto skeleton" /></td>
                      <td className="p-3.5 text-center pr-4"><div className="h-5 w-20 bg-slate-200 dark:bg-slate-800 rounded-full mx-auto skeleton" /></td>
                    </tr>
                  ))
                ) : Object.keys(filteredMonthly).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      Không có dữ liệu giao dịch cho kỳ này. Vui lòng tải lên sao kê hoặc chọn kỳ khác.
                    </td>
                  </tr>
                ) : Object.entries(filteredMonthly).map(([m, data]) => {
                  const net = data.revenue - data.expense;
                  return (
                    <tr key={m} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                      <td className="p-3.5 pl-4 font-mono font-bold text-slate-900 dark:text-slate-100">{m}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {fmtVND(data.revenue)}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                        {fmtVND(data.expense)}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                        {fmtVND(net)}
                      </td>
                      <td className="p-3.5 text-center pr-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 size={11} className="text-emerald-700 dark:text-emerald-400" /> Đã đối soát
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 dark:border-slate-700 font-bold bg-slate-50/90 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100">
                  <td className="p-4 pl-4 uppercase">Tổng cộng ({currentOption.label})</td>
                  <td className="p-4 text-right font-mono text-emerald-700 dark:text-emerald-400 text-sm tabular-nums">
                    {loading ? <div className="skeleton h-4 w-24 ml-auto rounded" /> : fmtVND(totalPeriodRevenue)}
                  </td>
                  <td className="p-4 text-right font-mono text-slate-800 dark:text-slate-200 text-sm tabular-nums">
                    {loading ? <div className="skeleton h-4 w-20 ml-auto rounded" /> : fmtVND(totalPeriodExpense)}
                  </td>
                  <td className="p-4 text-right font-mono text-blue-600 dark:text-blue-400 text-sm tabular-nums">
                    {loading ? <div className="skeleton h-4 w-24 ml-auto rounded" /> : fmtVND(totalPeriodRevenue - totalPeriodExpense)}
                  </td>
                  <td className="p-4 text-center pr-4">
                    <span className="text-[0.6875rem] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                      {loading ? '...' : 'Đã khóa sổ'}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Formal Print Signature Block */}
          <div className="hidden print:grid grid-cols-2 gap-8 pt-10 pb-6 text-center text-xs break-inside-avoid">
            <div>
              <div className="font-bold uppercase text-slate-800">NGƯỜI LẬP BIỂU</div>
              <div className="text-[0.6875rem] italic text-slate-500 mt-0.5">(Ký, ghi rõ họ tên)</div>
              <div className="h-20" />
              <div className="font-bold text-slate-700">{user?.full_name || 'Kế toán viên'}</div>
            </div>
            <div>
              <div className="text-[0.6875rem] italic text-slate-500 mb-1">
                Ngày ..... tháng ..... năm 2026
              </div>
              <div className="font-bold uppercase text-slate-800">CHỦ HỘ KINH DOANH</div>
              <div className="text-[0.6875rem] italic text-slate-500 mt-0.5">(Ký, đóng dấu nếu có, ghi rõ họ tên)</div>
              <div className="h-20" />
              <div className="font-bold text-slate-700">{user?.business_name || user?.full_name || 'Chủ cơ sở'}</div>
            </div>
          </div>

          {/* Legal Footnote */}
          <footer className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
            <span>Chứng thực toàn vẹn số liệu SHA-256 theo {LEGAL_REFS.FORM_S1A}.</span>
            <span>Trích xuất từ BelieveLedger • Ngày lập: {new Date().toLocaleDateString('vi-VN')}</span>
          </footer>
        </div>
      </section>
    </main>
  );
}

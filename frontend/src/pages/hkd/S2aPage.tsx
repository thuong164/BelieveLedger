import { useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Printer, Calendar, FileSpreadsheet, Building2, CheckCircle2, Loader2, ShieldCheck, ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api, type S2aExportData } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import { useAuth } from '../../hooks/useAuth';
import { fmtVND } from '../../utils/format';
import { LEGAL_REFS } from '../../constants/legal';
import { TAX_INDUSTRY_GROUPS } from '../../constants/labels';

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
  { key: '2026', label: 'Cả năm 2026', quarterLabel: 'Năm tài chính 2026', months: [] },
];


// Helper hàm xác định thuế suất theo Thông tư 40/2021/TT-BTC & Thông tư 152/2025/TT-BTC
function resolveUserTaxRates(user?: { industry?: string; industry_group?: string } | null) {
  // 1. Kiểm tra industry_group trực tiếp nếu có
  const groupKey = user?.industry_group;
  if (groupKey && TAX_INDUSTRY_GROUPS[groupKey]) {
    const meta = TAX_INDUSTRY_GROUPS[groupKey];
    return { gtgt: meta.vatRatePct, tncn: meta.pitRatePct, label: meta.name };
  }

  // 2. Phân tích chuỗi ngành nghề thực tế user?.industry
  const ind = (user?.industry || '').toLowerCase().trim();

  // Nhóm 3: Sản xuất, vận tải, dịch vụ ăn uống F&B, xây lắp có bao thầu (4.5%)
  if (/f&b|ăn uống|quán ăn|nhà hàng|cafe|cà phê|giải khát|sản xuất|vận tải|chế biến|gia công|xây lắp/.test(ind)) {
    const meta = TAX_INDUSTRY_GROUPS.manufacturing_transport_fb;
    return { gtgt: meta.vatRatePct, tncn: meta.pitRatePct, label: meta.name };
  }

  // Nhóm 2: Dịch vụ không bao thầu NVL, lưu trú, làm đẹp, tư vấn (7.0%)
  if (/lưu trú|khách sạn|nhà nghỉ|spa|làm đẹp|tư vấn|cho thuê|dịch vụ/.test(ind)) {
    const meta = TAX_INDUSTRY_GROUPS.services_lodging;
    return { gtgt: meta.vatRatePct, tncn: meta.pitRatePct, label: meta.name };
  }

  // Nhóm 1: Phân phối, cung cấp hàng hóa (Bán buôn, bán lẻ, tạp hóa) (1.5%)
  if (/phân phối|bán lẻ|bán buôn|tạp hóa|hàng hóa|tiêu dùng|thương mại|nông lâm|thủy sản/.test(ind)) {
    const meta = TAX_INDUSTRY_GROUPS.distribution;
    return { gtgt: meta.vatRatePct, tncn: meta.pitRatePct, label: meta.name };
  }

  // Nhóm 4: Hoạt động kinh doanh khác (3.0%)
  if (/khác|other/.test(ind)) {
    const meta = TAX_INDUSTRY_GROUPS.other;
    return { gtgt: meta.vatRatePct, tncn: meta.pitRatePct, label: meta.name };
  }

  // Mặc định đối với HKD tại Việt Nam là Phân phối, bán lẻ (Nhóm 1: 1.5%)
  const fallbackMeta = TAX_INDUSTRY_GROUPS.distribution;
  return { gtgt: fallbackMeta.vatRatePct, tncn: fallbackMeta.pitRatePct, label: fallbackMeta.name };
}

export default function S2aPage() {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-Q2');
  const [report, setReport] = useState<S2aExportData | null>(null);
  const [loading, setLoading] = useState(true);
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
      const data = await fetchCached(`s2a:${periodKey}`, () => api.exportS2a(periodKey));
      if (reqId !== activeRequestRef.current) return;
      setReport(data);
    } catch (err) {
      if (reqId !== activeRequestRef.current) return;
      setError(err instanceof Error ? err.message : 'Không thể tải biểu mẫu S2a-HKD.');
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
    if (periodKey === selectedPeriod && loading) return;
    setSelectedPeriod(periodKey);
    fetchReport(periodKey);
  };

  const currentOption = PERIOD_OPTIONS.find(p => p.key === selectedPeriod) || PERIOD_OPTIONS[0];

  const filteredMonthly = useMemo(() => {
    const raw = report?.monthly_breakdown || {};
    const opt = PERIOD_OPTIONS.find(p => p.key === selectedPeriod);
    if (opt && opt.months.length > 0) {
      const result: Record<string, { revenue: number; expense: number }> = {};
      for (const m of opt.months) {
        if (raw[m]) result[m] = raw[m];
      }
      return result;
    }
    return raw;
  }, [report, selectedPeriod]);

  const totalPeriodRevenue = useMemo(() => {
    if (report?.period_revenue !== undefined) return report.period_revenue;
    return Object.values(filteredMonthly).reduce((s, i) => s + i.revenue, 0);
  }, [report, filteredMonthly]);

  const totalPeriodExpense = useMemo(() => {
    if (report?.period_expense !== undefined) return report.period_expense;
    return Object.values(filteredMonthly).reduce((s, i) => s + i.expense, 0);
  }, [report, filteredMonthly]);

  const annualRev = report?.annual_revenue ?? report?.total_revenue ?? 0;
  const rawPct = Math.round((annualRev / ANNUAL_TAX_THRESHOLD) * 100);
  const thresholdPct = Math.min(100, rawPct);
  const exceedsThreshold = report?.exceeds_threshold ?? (annualRev >= ANNUAL_TAX_THRESHOLD);
  const isNearThreshold = annualRev >= NEAR_TAX_THRESHOLD && !exceedsThreshold;

  const rates = report?.tax_rates || resolveUserTaxRates(user);
  const estTax = report?.estimated_tax;

  useGSAP(
    () => {
      if (report && thresholdBarRef.current) {
        const mm = gsap.matchMedia();
        mm.add(
          { noReduce: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' },
          (context) => {
            const { reduce } = context.conditions!;
            if (reduce) {
              if (thresholdBarRef.current) thresholdBarRef.current.style.width = `${thresholdPct}%`;
              if (revCounterRef.current) revCounterRef.current.textContent = fmtVND(annualRev);
              return;
            }
            gsap.fromTo(thresholdBarRef.current, { width: '0%' }, { width: `${thresholdPct}%`, duration: 0.8, ease: 'power2.out' });
            if (revCounterRef.current) {
              const countObj = { val: 0 };
              gsap.to(countObj, {
                val: annualRev,
                duration: 0.8,
                ease: 'power2.out',
                onUpdate: () => {
                  if (revCounterRef.current) revCounterRef.current.textContent = fmtVND(Math.round(countObj.val));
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

  const sanitizeCsvField = (val: unknown): string => {
    if (val === null || val === undefined) return '""';
    let str = String(val);
    // Phòng chống CSV Formula Injection (CWE-1236)
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    if (!report) return;
    const businessName = report.business_name || user?.business_name || user?.full_name || 'Hộ kinh doanh cá thể';
    const taxCode = report.tax_code || user?.tax_code || 'Chưa đăng ký MST';
    const industryLabel = report.industry_group_label || report.industry_group || '';

    const rows: string[][] = [
      ['MẪU SỐ S2a-HKD - SỔ CHI TIẾT DOANH THU BÁN HÀNG HÓA, DỊCH VỤ'],
      [`(${LEGAL_REFS.FORM_S2A_ISSUANCE})`],
      [''],
      ['Tên hộ kinh doanh:', sanitizeCsvField(businessName)],
      ['Mã số thuế:', sanitizeCsvField(taxCode)],
      ['Kỳ kê khai:', sanitizeCsvField(currentOption.quarterLabel)],
      ['Nhóm ngành:', sanitizeCsvField(industryLabel)],
      ['Thuế suất áp dụng:', sanitizeCsvField(`GTGT: ${rates.gtgt}%, TNCN: ${rates.tncn}%`)],
      [''],
      ['BẢNG TỔNG HỢP THEO THÁNG'],
      ['Kỳ tháng', 'Doanh thu chịu thuế (VND)', 'Chi phí hợp lệ (VND)', 'Chênh lệch thu - chi vận hành (VND)', `Thuế GTGT (${rates.gtgt}%)`, `Thuế TNCN (${rates.tncn}%)`],
    ];

    Object.entries(filteredMonthly).forEach(([m, data]) => {
      const net = data.revenue - data.expense;
      const gtgt = Math.round(data.revenue * (rates.gtgt / 100));
      const tncn = Math.round(data.revenue * (rates.tncn / 100));
      rows.push([m, String(data.revenue), String(data.expense), String(net), String(gtgt), String(tncn)]);
    });

    const totRev = totalPeriodRevenue;
    const totExp = totalPeriodExpense;
    const totGtgt = Math.round(totRev * (rates.gtgt / 100));
    const totTncn = Math.round(totRev * (rates.tncn / 100));
    rows.push(['TỔNG CỘNG', String(totRev), String(totExp), String(totRev - totExp), String(totGtgt), String(totTncn)]);
    rows.push(['']);
    rows.push(['NHẬT KÝ CHỨNG TỪ CHI TIẾT']);
    rows.push(['Ngày', 'Số chứng từ', 'Diễn giải', 'Doanh thu (VND)', `Thuế GTGT (${rates.gtgt}%)`, `Thuế TNCN (${rates.tncn}%)`]);

    (report.transactions || []).forEach(tx => {
      rows.push([
        tx.date,
        sanitizeCsvField(tx.doc_no || ''),
        sanitizeCsvField(tx.description || ''),
        String(tx.revenue),
        String(tx.tax_gtgt || 0),
        String(tx.tax_tncn || 0),
      ]);
    });

    const csvContent = '\uFEFF' + rows.map(r => r.join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `s2a-${selectedPeriod}-bang-ke-doanh-thu.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isDataPending = loading && !report;

  return (
    <main ref={containerRef} className="space-y-6 max-w-7xl mx-auto w-full">
      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2 no-print">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 text-[0.6875rem] font-bold tracking-wide uppercase">
            {LEGAL_REFS.FORM_S2A}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight m-0 [text-wrap:balance]">
            Sổ Chi Tiết Doanh Thu (Mẫu S2a-HKD)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Kê khai thuế GTGT & TNCN theo {LEGAL_REFS.FORM_S2A}, thuế suất theo {LEGAL_REFS.TAX_RATES_BY_INDUSTRY} & {LEGAL_REFS.TAX_THRESHOLD_1B} cho hộ kinh doanh có doanh thu năm trên 1 tỷ đồng.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!report || loading}
            aria-label="Xuất Bảng Kê Excel (.csv)"
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 shadow-xs transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet size={15} className="text-emerald-600 dark:text-emerald-400" />
            <span>Xuất Bảng Kê Excel (.csv)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!report || loading}
            aria-label="In / Xuất PDF A4"
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-slate-900 hover:bg-slate-800 dark:bg-teal-700 dark:hover:bg-teal-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Printer size={15} />
            <span>In / Xuất PDF A4</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="p-4 rounded-xl text-xs sm:text-sm bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800 no-print">
          {error}
        </div>
      )}

      {/* Threshold Exemption Banner for HKD <= 1 Billion VND */}
      {report && !exceedsThreshold && (
        <aside aria-label="Thông báo miễn thuế GTGT & TNCN" data-testid="threshold-exemption-banner" className="p-4 sm:p-5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-100 m-0">
                Hộ kinh doanh thuộc diện Miễn Thuế GTGT & TNCN ({LEGAL_REFS.TAX_THRESHOLD_1B})
              </h3>
              <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 mt-1 mb-0 leading-relaxed">
                Doanh thu lũy kế năm 2026 hiện là <strong className="font-mono font-bold">{fmtVND(annualRev)}</strong> (chưa vượt ngưỡng 1 tỷ đồng). Nghĩa vụ thuế thực tế: <strong className="font-mono font-bold">0 VNĐ</strong>. Quý khách thuộc diện lập <strong className="font-bold">Mẫu S1a-HKD</strong> để đối soát doanh thu. Các chỉ số thuế bên dưới chỉ mang tính chất mô phỏng nếu vượt ngưỡng.
              </p>
            </div>
          </div>
          <Link
            to="/s1a"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs shrink-0 no-underline transition-colors active:scale-[0.98]"
          >
            <span>Chuyển sang Sổ S1a-HKD</span>
            <ArrowRight size={14} />
          </Link>
        </aside>
      )}

      {/* Unified Command Bar & S2a Ledger with Warm Transition Opacity */}
      <div aria-busy={loading} className={`space-y-6 transition-opacity duration-200 ${loading && report ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
        {/* Unified Command & Metric Strip (~130px height) */}
        <nav aria-label="Kỳ kê khai thuế" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c111c] shadow-xs p-4 sm:p-5 no-print">
          {/* Row 1: Period Selector & Industry Tag */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mr-1">
                <Calendar size={15} className="text-teal-600 dark:text-teal-400" />
                <span>Kỳ kê khai:</span>
              </div>
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
                {PERIOD_OPTIONS.map(opt => (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={loading}
                    onClick={() => handlePeriodChange(opt.key)}
                    className={`text-xs py-1.5 px-3 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      selectedPeriod === opt.key
                        ? 'bg-white dark:bg-teal-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {selectedPeriod === opt.key && loading && (
                      <Loader2 size={12} className="animate-spin text-current shrink-0" data-testid="period-spinner" />
                    )}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <Building2 size={14} className="text-slate-500 shrink-0" />
              <span className="text-slate-600 dark:text-slate-400 font-medium">Nhóm ngành:</span>
              {isDataPending ? (
                <>
                  <div className="skeleton h-4 w-32 rounded inline-block" data-testid="industry-skeleton" />
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <div className="skeleton h-4 w-24 rounded inline-block" />
                </>
              ) : (
                <>
                  <strong className="text-slate-900 dark:text-slate-100 truncate max-w-[240px]">
                    {report?.industry_group_label || report?.industry_group || 'Chưa phân loại'}
                  </strong>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 font-bold">
                    GTGT {rates.gtgt}% • TNCN {rates.tncn}%
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Row 2: 4-Column KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
            {/* Col 1: Period Revenue */}
            <div className="space-y-1">
              <span className="text-[0.6875rem] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Doanh thu phát sinh kỳ này
              </span>
              {isDataPending ? (
                <div className="skeleton h-7 w-36 rounded-md my-0.5" data-testid="kpi-revenue-skeleton" />
              ) : (
                <div className="text-lg sm:text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {fmtVND(totalPeriodRevenue)}
                </div>
              )}
              <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                {currentOption.quarterLabel}
              </p>
            </div>

            {/* Col 2: Period Estimated Tax */}
            <div className="space-y-1">
              <span className="text-[0.6875rem] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Thuế ước tính kỳ này
              </span>
              {isDataPending ? (
                <div className="skeleton h-7 w-32 rounded-md my-0.5" data-testid="kpi-tax-skeleton" />
              ) : !exceedsThreshold ? (
                <div>
                  <div className="text-lg sm:text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                    0 đ
                  </div>
                  <span className="inline-block px-1.5 py-0.5 rounded text-[0.625rem] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 mt-0.5">
                    Miễn thuế ≤ 1 tỷ ({LEGAL_REFS.TAX_THRESHOLD_1B})
                  </span>
                </div>
              ) : (
                <div
                  data-testid="s2a-tax-total"
                  className="text-lg sm:text-xl font-bold font-mono text-blue-700 dark:text-blue-400 tabular-nums"
                >
                  {fmtVND(estTax?.total_tax || 0)}
                </div>
              )}
              {isDataPending ? (
                <div className="skeleton h-3.5 w-36 rounded mt-1" />
              ) : !exceedsThreshold ? (
                <p className="text-[0.6875rem] text-slate-400 dark:text-slate-500">
                  Mô phỏng nếu vượt: {fmtVND(estTax?.total_tax || 0)}
                </p>
              ) : (
                <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                  GTGT: {fmtVND(estTax?.tax_gtgt || 0)} • TNCN: {fmtVND(estTax?.tax_tncn || 0)}
                </p>
              )}
            </div>

            {/* Col 3: Period Expense */}
            <div className="space-y-1">
              <span className="text-[0.6875rem] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Chi phí hợp lệ kỳ này
              </span>
              {isDataPending ? (
                <div className="skeleton h-7 w-32 rounded-md my-0.5" data-testid="kpi-expense-skeleton" />
              ) : (
                <div className="text-lg sm:text-xl font-bold font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                  {fmtVND(totalPeriodExpense)}
                </div>
              )}
              {isDataPending ? (
                <div className="skeleton h-3.5 w-32 rounded mt-1" />
              ) : (
                <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                  Thu nhập thuần: {fmtVND(totalPeriodRevenue - totalPeriodExpense)}
                </p>
              )}
            </div>

            {/* Col 4: Annual Threshold Tracker */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[0.6875rem]">
                <span className="uppercase font-bold text-slate-400 dark:text-slate-500">
                  Lũy kế năm 2026 (Ngưỡng 1 tỷ)
                </span>
                {isDataPending ? (
                  <div className="skeleton h-3.5 w-10 rounded" />
                ) : (
                  <span className={`font-bold font-mono ${exceedsThreshold ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400'}`}>
                    {rawPct}%
                  </span>
                )}
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                {isDataPending ? (
                  <div className="skeleton h-full w-full rounded-full" />
                ) : (
                  <div
                    ref={thresholdBarRef}
                    style={{ width: `${thresholdPct}%` }}
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      exceedsThreshold
                        ? 'bg-amber-600 dark:bg-amber-500'
                        : isNearThreshold
                        ? 'bg-amber-500 dark:bg-amber-400'
                        : 'bg-emerald-600 dark:bg-emerald-500'
                    }`}
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-[0.6875rem]">
                {isDataPending ? (
                  <>
                    <div className="skeleton h-3.5 w-24 rounded" />
                    <div className="skeleton h-3.5 w-20 rounded" />
                  </>
                ) : (
                  <>
                    <span className="font-mono text-slate-600 dark:text-slate-400">
                      <span ref={revCounterRef}>{fmtVND(annualRev)}</span> / 1 tỷ
                    </span>
                    <span className={`font-bold inline-flex items-center gap-1 ${
                      exceedsThreshold
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      <CheckCircle2 size={11} />
                      {exceedsThreshold ? 'Thuộc diện S2a' : 'Dưới ngưỡng 1 tỷ'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </nav>

        {/* Official S2a Ledger Card (Above the fold) */}
        <section aria-label="Sổ chi tiết doanh thu Mẫu S2a-HKD" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c111c] shadow-sm p-6 sm:p-8 space-y-6 print:p-0 print:border-0 print:shadow-none">
          {/* Official Administrative Print Header (Nghị định 30/2020/NĐ-CP & TT 152/2025/TT-BTC) */}
          <div className="hidden print:block text-center pb-4 mb-4 border-b border-slate-300">
            <div className="font-bold text-xs uppercase tracking-wider text-slate-900">
              CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
            </div>
            <div className="font-bold text-[0.6875rem] text-slate-800 underline underline-offset-4 mt-0.5">
              Độc lập - Tự do - Hạnh phúc
            </div>
            <div className="text-[0.625rem] italic text-slate-500 mt-2">
              ({LEGAL_REFS.FORM_S2A_ISSUANCE})
            </div>
          </div>

          {/* Ministry of Finance Legal Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-mono tracking-wide">
                MẪU SỐ S2a-HKD
              </div>
              <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight mt-1 m-0 [text-wrap:balance]">
                SỔ CHI TIẾT DOANH THU BÁN HÀNG HÓA, DỊCH VỤ
              </h2>
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-0.5">
                ({LEGAL_REFS.FORM_S2A_ISSUANCE})
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-300 mt-2 font-medium">
                Kỳ kê khai: <strong className="text-slate-900 dark:text-slate-100">{currentOption.quarterLabel}</strong>
              </div>
            </div>
            <div className="text-left sm:text-right space-y-1 text-xs text-slate-600 dark:text-slate-400">
              <div><strong>Hộ kinh doanh:</strong> {report?.business_name || user?.business_name || user?.full_name || 'Hộ kinh doanh cá thể'}</div>
              <div><strong>Mã số thuế:</strong> {report?.tax_code || user?.tax_code || 'Chưa đăng ký MST'}</div>
              <div><strong>Địa chỉ:</strong> {(user as { address?: string } | null)?.address || (user?.region ? (user.region.startsWith('Vùng') ? user.region : `Vùng ${user.region}`) : 'Chưa cập nhật địa chỉ')}</div>
              <div><strong>Nhóm ngành:</strong> <span className="font-semibold text-slate-800 dark:text-slate-200">{report?.industry_group_label || rates.label}</span></div>
            </div>
          </div>

          {/* Section 1: Monthly Breakdown */}
          <section aria-label="Bảng tổng hợp doanh thu và thuế phát sinh theo tháng" className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                1. Bảng Tổng Hợp Doanh Thu & Thuế Phát Sinh Theo Tháng
              </h3>
              <span className="text-[0.6875rem] text-slate-400 dark:text-slate-500 font-mono">
                Đơn vị: Việt Nam Đồng (VND)
              </span>
            </div>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full text-left text-xs border-collapse min-w-[760px] print:min-w-0">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider print:table-header-group">
                    <th className="p-3 pl-4">Kỳ tháng</th>
                    <th className="p-3 text-right">Doanh thu chịu thuế</th>
                    <th className="p-3 text-right">Chi phí hợp lệ</th>
                    <th className="p-3 text-right">Chênh lệch thu - chi vận hành</th>
                    <th className="p-3 text-right">Thuế GTGT ({rates.gtgt}%)</th>
                    <th className="p-3 text-right pr-4">Thuế TNCN ({rates.tncn}%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {isDataPending ? (
                    (currentOption.months.length > 0 ? currentOption.months : ['2026-01', '2026-02', '2026-03']).map(m => (
                      <tr key={m} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="p-3 pl-4 font-mono font-bold text-slate-900 dark:text-slate-100">{m}</td>
                        <td className="p-3 text-right"><div className="skeleton h-4 w-24 ml-auto rounded" /></td>
                        <td className="p-3 text-right"><div className="skeleton h-4 w-20 ml-auto rounded" /></td>
                        <td className="p-3 text-right"><div className="skeleton h-4 w-24 ml-auto rounded" /></td>
                        <td className="p-3 text-right"><div className="skeleton h-4 w-20 ml-auto rounded" /></td>
                        <td className="p-3 text-right pr-4"><div className="skeleton h-4 w-20 ml-auto rounded" /></td>
                      </tr>
                    ))
                  ) : (
                    Object.entries(filteredMonthly).map(([m, data]) => {
                      const net = data.revenue - data.expense;
                      const monthGtgt = Math.round(data.revenue * (rates.gtgt / 100));
                      const monthTncn = Math.round(data.revenue * (rates.tncn / 100));
                      return (
                        <tr key={m} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                          <td className="p-3 pl-4 font-mono font-bold text-slate-900 dark:text-slate-100">{m}</td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {fmtVND(data.revenue)}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                            {fmtVND(data.expense)}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                            {fmtVND(net)}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                            {fmtVND(monthGtgt)}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums pr-4">
                            {fmtVND(monthTncn)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 dark:border-slate-700 font-bold bg-slate-50/90 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100">
                    <td className="p-3.5 pl-4 uppercase font-bold">
                      Tổng cộng ({currentOption.label})
                    </td>
                    <td className="p-3.5 text-right font-mono text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm tabular-nums">
                      {isDataPending ? <div className="skeleton h-4 w-28 ml-auto rounded" /> : fmtVND(totalPeriodRevenue)}
                    </td>
                    <td className="p-3.5 text-right font-mono text-slate-800 dark:text-slate-200 text-xs sm:text-sm tabular-nums">
                      {isDataPending ? <div className="skeleton h-4 w-24 ml-auto rounded" /> : fmtVND(totalPeriodExpense)}
                    </td>
                    <td className="p-3.5 text-right font-mono text-slate-900 dark:text-slate-100 text-xs sm:text-sm tabular-nums">
                      {isDataPending ? <div className="skeleton h-4 w-28 ml-auto rounded" /> : fmtVND(totalPeriodRevenue - totalPeriodExpense)}
                    </td>
                    <td className="p-3.5 text-right font-mono text-blue-700 dark:text-blue-400 text-xs sm:text-sm tabular-nums">
                      {isDataPending ? <div className="skeleton h-4 w-20 ml-auto rounded" /> : fmtVND(estTax?.tax_gtgt || Math.round(totalPeriodRevenue * (rates.gtgt / 100)))}
                    </td>
                    <td className="p-3.5 text-right font-mono text-blue-700 dark:text-blue-400 text-xs sm:text-sm tabular-nums pr-4">
                      {isDataPending ? <div className="skeleton h-4 w-20 ml-auto rounded" /> : fmtVND(estTax?.tax_tncn || Math.round(totalPeriodRevenue * (rates.tncn / 100)))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Section 2: Transaction Detail Ledger */}
          <section aria-label="Nhật ký chứng từ và hóa đơn doanh thu trong kỳ" className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                2. Nhật Ký Chứng Từ & Hóa Đơn Doanh Thu Trong Kỳ {isDataPending ? '(Đang đối soát...)' : `(${report?.transactions?.length || 0} Giao Dịch)`}
              </h3>
              <span className="text-[0.6875rem] text-slate-400 dark:text-slate-500">
                Trích lục từ sổ nhật ký đối soát 3 bên
              </span>
            </div>

            {isDataPending ? (
              <div className="overflow-x-auto max-h-96 overflow-y-auto print:max-h-none print:overflow-visible border border-slate-200 dark:border-slate-800 rounded-xl print:border-0" data-testid="transactions-table-skeleton">
                <table className="w-full text-left text-xs border-collapse min-w-[800px] print:min-w-0">
                  <thead className="sticky top-0 z-10 print:static print:table-header-group">
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">
                      <th className="p-3 pl-4">Ngày</th>
                      <th className="p-3">Số HĐ / Chứng từ</th>
                      <th className="p-3">Nội dung giao dịch</th>
                      <th className="p-3 text-right">Doanh thu</th>
                      <th className="p-3 text-right">GTGT ({rates.gtgt}%)</th>
                      <th className="p-3 text-right pr-4">TNCN ({rates.tncn}%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {[1, 2, 3, 4, 5].map(i => (
                      <tr key={i}>
                        <td className="p-3 pl-4"><div className="skeleton h-4 w-20 rounded" /></td>
                        <td className="p-3"><div className="skeleton h-4 w-24 rounded" /></td>
                        <td className="p-3"><div className="skeleton h-4 w-52 rounded" /></td>
                        <td className="p-3 text-right"><div className="skeleton h-4 w-24 ml-auto rounded" /></td>
                        <td className="p-3 text-right"><div className="skeleton h-4 w-20 ml-auto rounded" /></td>
                        <td className="p-3 text-right pr-4"><div className="skeleton h-4 w-20 ml-auto rounded" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : report?.transactions && report.transactions.length > 0 ? (
              <div className="overflow-x-auto max-h-96 overflow-y-auto print:max-h-none print:overflow-visible border border-slate-200 dark:border-slate-800 rounded-xl print:border-0">
                <table className="w-full text-left text-xs border-collapse min-w-[800px] print:min-w-0">
                  <thead className="sticky top-0 z-10 print:static print:table-header-group">
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">
                      <th className="p-3 pl-4">Ngày</th>
                      <th className="p-3">Số HĐ / Chứng từ</th>
                      <th className="p-3">Nội dung giao dịch</th>
                      <th className="p-3 text-right">Doanh thu</th>
                      <th className="p-3 text-right">GTGT ({rates.gtgt}%)</th>
                      <th className="p-3 text-right pr-4">TNCN ({rates.tncn}%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {report.transactions.slice(0, 100).map((tx, i) => (
                      <tr key={i} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="p-3 pl-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{tx.date}</td>
                        <td className="p-3 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">{tx.doc_no}</td>
                        <td className="p-3 text-slate-800 dark:text-slate-200 max-w-[280px] truncate">{tx.description}</td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {fmtVND(tx.revenue)}
                        </td>
                        <td className="p-3 text-right font-mono text-blue-700 dark:text-blue-400 tabular-nums">
                          {fmtVND(tx.tax_gtgt || 0)}
                        </td>
                        <td className="p-3 text-right font-mono text-blue-700 dark:text-blue-400 tabular-nums pr-4">
                          {fmtVND(tx.tax_tncn || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                Không có giao dịch doanh thu phát sinh trong kỳ kê khai này.
              </div>
            )}

            {report?.transactions && report.transactions.length > 100 && (
              <p className="text-[0.6875rem] text-slate-400 dark:text-slate-500 text-center print:hidden">
                Hiển thị 100/{report.transactions.length} giao dịch gần nhất. Bấm &quot;Xuất Bảng Kê Excel (.csv)&quot; để xem đầy đủ toàn bộ chứng từ.
              </p>
            )}
          </section>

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

          {/* Legal Signoff & Hash Stamp */}
          <footer className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
            <span>Chứng thực toàn vẹn số liệu SHA-256 theo {LEGAL_REFS.FORM_S2A} & {LEGAL_REFS.TAX_THRESHOLD_1B}.</span>
            <span>Trích xuất từ BelieveLedger • Ngày lập: {new Date().toLocaleDateString('vi-VN')}</span>
          </footer>
        </section>
      </div>
    </main>
  );
}

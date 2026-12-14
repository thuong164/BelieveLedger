import { useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Printer,
  Shield,
  ShieldCheck,
  RefreshCw,
  Download,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import {
  api,
  type PassportData,
  type RepaymentEstimate,
  type StressTestResponseV3,
  type TrustData,
  type MetricAuditTrailData,
  type PerMetricTrustResponse,
} from '../../api/client';
import { fetchCached, getCachedData, invalidateFinancialCache } from '../../api/queryCache';
import TrustBadge from '../../components/trust/TrustBadge';
import HkdDataSealModal from '../../components/fintech/HkdDataSealModal';
import StressTestView from '../../components/fintech/StressTestView';
import ShareWithBankCard from './components/ShareWithBankCard';
import { fmtDate } from '../../utils/format';
import {
  PASSPORT_INDICATOR_LABELS,
  REASON_CODE_DESCRIPTIONS,
  getCreditRatingTier,
  CIRCUIT_BREAKER_LABELS,
} from '../../constants/labels';
import { LEGAL_REFS } from '../../constants/legal';
import { useTheme } from '../../hooks/useTheme';
import { PageHeader, SectionCard, StatusPill } from '../../components/ui/ProductUI';
import { useAuth } from '../../hooks/useAuth';
import MaskableAmount from '../../components/ui/MaskableAmount';
import LoanScenarioChips from '../../components/passport/LoanScenarioChips';
import PassportScoreBreakdown, { INDICATOR_KEYS } from '../../components/passport/PassportScoreBreakdown';
import RepaymentStressTestPanel from '../../components/passport/RepaymentStressTestPanel';
import PassportPrintCertificate from '../../components/passport/PassportPrintCertificate';

export default function PassportPage() {
  const { user } = useAuth();
  const [passport, setPassport] = useState<PassportData | null>(() => getCachedData('passport') || null);
  const [repayment, setRepayment] = useState<RepaymentEstimate | null>(() => getCachedData('repayment') || null);
  const [stressData, setStressData] = useState<StressTestResponseV3 | null>(() => getCachedData('stress-test') || null);
  const [healthData, setHealthData] = useState<Record<string, unknown>>(() => getCachedData('health') || {});
  const [trustData, setTrustData] = useState<TrustData>(() => getCachedData('trust') || {
    score: 0,
    transaction_count: 0,
    tier_breakdown: [],
  });
  const [perMetricTrust, setPerMetricTrust] = useState<PerMetricTrustResponse | null>(() => getCachedData('trust-metric') || null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [activeAuditData, setActiveAuditData] = useState<MetricAuditTrailData | null>(null);
  const [modalTitle, setModalTitle] = useState('Chứng Nhận Niêm Phong Dữ Liệu Số Hộ Chiếu');
  const hasWarm = Boolean(getCachedData('passport') || getCachedData('repayment'));
  const [loading, setLoading] = useState(!hasWarm);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedLoanChip, setSelectedLoanChip] = useState<number | 'max'>('max');

  const containerRef = useRef<HTMLDivElement>(null);

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const isMountedRef = useRef(true);
  const activeRequestRef = useRef(0);
  const auditRequestRef = useRef(0);

  const handleOpenAudit = async (metricKey: string, customTitle?: string) => {
    const reqId = ++auditRequestRef.current;
    if (customTitle) setModalTitle(customTitle);
    else setModalTitle('Chứng Nhận Niêm Phong Dữ Liệu Số Hộ Chiếu');
    try {
      const data = await api.getMetricAuditTrail(metricKey);
      if (!isMountedRef.current || reqId !== auditRequestRef.current) return;
      setActiveAuditData(data);
      setIsAuditModalOpen(true);
    } catch {
      if (!isMountedRef.current || reqId !== auditRequestRef.current) return;
      setIsAuditModalOpen(true);
    }
  };

  const loadData = async (silent = false) => {
    const reqId = ++activeRequestRef.current;
    if (!silent && !hasWarm) setLoading(true);
    try {
      const [pRes, rRes, sRes, hRes, tRes, pmRes] = await Promise.allSettled([
        fetchCached('passport', () => api.getLatestPassport()),
        fetchCached('repayment', () => api.getRepaymentEstimate()),
        fetchCached('stress-test', () => api.getStressTestV3()),
        fetchCached('health', () => api.getHealth()),
        fetchCached('trust', () => api.getTrust()),
        fetchCached('trust-metric', () => api.getPerMetricTrust()),
      ]);

      if (!isMountedRef.current || reqId !== activeRequestRef.current) return;
      if (pRes.status === 'fulfilled') setPassport(pRes.value);
      if (rRes.status === 'fulfilled') setRepayment(rRes.value);
      if (sRes.status === 'fulfilled') setStressData(sRes.value);
      if (hRes.status === 'fulfilled') setHealthData(hRes.value as Record<string, unknown>);
      if (tRes.status === 'fulfilled') setTrustData(tRes.value);
      if (pmRes.status === 'fulfilled') setPerMetricTrust(pmRes.value);
    } catch {
      // Data load handled gracefully
    } finally {
      if (isMountedRef.current && reqId === activeRequestRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    loadData(hasWarm);
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setNotice(null);
    try {
      const created = await api.generatePassport();
      invalidateFinancialCache();
      setPassport(created);
      setNotice({ type: 'success', text: 'Đã tạo và ký số Hộ chiếu tín dụng thành công!' });
      loadData(true);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Không thể tạo Hộ chiếu tín dụng';
      setNotice({ type: 'error', text: errorMsg });
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    if (!passport?.passport_code) {
      setNotice({
        type: 'error',
        text: 'Hộ chiếu chưa được cấp mã niêm phong chính thức, không thể xuất bản in chứng thư.',
      });
      return;
    }
    window.print();
  };

  const handleDownloadJson = () => {
    if (!passport) return;
    const blob = new Blob([JSON.stringify(passport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BELIEVELEDGER_HO_CHIEU_TIN_DUNG_${passport.passport_code || 'XUAT_DU_LIEU'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Scores calculation - dùng đúng key backend trả về (health endpoint = "score", không phải "health_score")
  const healthScore = typeof healthData.score === 'number'
    ? healthData.score
    : (passport?.financial_health_score ?? 0);
  const trustScore = typeof trustData.score === 'number' && trustData.score > 0
    ? trustData.score
    : (passport?.trust_score ?? 0);
  const taxScore = passport?.tax_readiness_score ?? 0;
  const safeLimit = repayment?.safe_credit_limit_12m ?? passport?.safe_credit_limit ?? 0;
  const repaymentCapacity = repayment?.monthly_repayment_capacity ?? passport?.repayment_capacity ?? 0;

  // Chips hạn mức nhanh (30tr, 50tr, 100tr, Tối đa)
  const currentSelectedAmount = useMemo(() => {
    if (selectedLoanChip === 'max') return safeLimit;
    return selectedLoanChip;
  }, [selectedLoanChip, safeLimit]);

  // Ước tính trả góp hàng tháng theo kỳ hạn 12 tháng và lãi suất tham chiếu tín chấp 1.1%/tháng
  const estimatedMonthlyInstallment = useMemo(() => {
    if (currentSelectedAmount <= 0) return 0;
    const principalMonthly = Math.round(currentSelectedAmount / 12);
    const interestMonthly = Math.round(currentSelectedAmount * 0.011);
    return principalMonthly + interestMonthly;
  }, [currentSelectedAmount]);

  // FCFDS (Dòng tiền tự do phục vụ nghĩa vụ nợ & Chốt an toàn mạch ngắt)
  const fcfdsValue = passport?.fcfds ?? repayment?.fcfds ?? 0;
  const netMonthly = passport?.net_cash_flow_monthly ?? repayment?.net_cash_flow_monthly ?? 0;
  const familyAllowance = passport?.family_living_allowance ?? repayment?.family_living_allowance ?? 5_500_000;
  const economicRegion = passport?.economic_region ?? repayment?.economic_region ?? 1;
  const seasonalHaircut = passport?.seasonal_haircut ?? repayment?.seasonal_haircut ?? 0.15;
  const circuitBreakerTriggered = Boolean(
    passport?.circuit_breaker_triggered ?? repayment?.circuit_breaker_triggered ?? false
  );
  const circuitBreakerReason =
    passport?.circuit_breaker_reason ??
    repayment?.circuit_breaker_reason ??
    (circuitBreakerTriggered
      ? CIRCUIT_BREAKER_LABELS.DEFAULT_TRIGGERED_REASON
      : null);

  // Grade mapping
  const gradeInfo = useMemo(() => {
    const tierMeta = getCreditRatingTier(healthScore);
    return {
      grade: tierMeta.gradeDisplay,
      label: tierMeta.creditLabel,
      badge: tierMeta.badge,
    };
  }, [healthScore]);

  // Cash flow summary metrics - lấy từ dữ liệu thật (passport.cash_flow_summary), không hardcode
  const cfs = (passport?.cash_flow_summary ?? {}) as Record<string, unknown>;
  const totalRevenue = Number(cfs.total_revenue ?? 0);
  const totalExpense = Number(cfs.total_expense ?? 0);
  const netCashFlow = Number(cfs.net_cash_flow ?? 0);
  const profitMargin = totalRevenue > 0 ? Math.round((netCashFlow / totalRevenue) * 1000) / 10 : 0;
  const expenseRatio = totalRevenue > 0 ? Math.round((totalExpense / totalRevenue) * 1000) / 10 : 0;

  // Raw 5 Pillar Scores for Charts
  const pillarScores = useMemo(() => {
    return INDICATOR_KEYS.map(key => {
      const item = passport?.indicators?.[key];
      return item ? Math.round(item.score) : 0;
    });
  }, [passport]);

  // Radar Data for Web UI
  const radarData = useMemo(() => {
    return INDICATOR_KEYS.map((key, idx) => ({
      subject: PASSPORT_INDICATOR_LABELS[key] || key,
      score: pillarScores[idx],
      benchmark: 65,
      bankReq: 60,
      fullMark: 100,
    }));
  }, [pillarScores]);

  const allReasonCodes = useMemo(() => {
    const list: Array<{ code: string; desc: string; category: string }> = [];
    if (!passport?.indicators) return list;
    for (const key of INDICATOR_KEYS) {
      const ind = passport.indicators[key];
      if (ind?.reason_codes) {
        for (const code of ind.reason_codes) {
          list.push({
            code,
            desc: REASON_CODE_DESCRIPTIONS[code] || `Mã lý do giải trình [${code}]`,
            category: PASSPORT_INDICATOR_LABELS[key] || key,
          });
        }
      }
    }
    return list;
  }, [passport]);

  return (
    <main id="main-content" ref={containerRef} className="space-y-6 max-w-7xl mx-auto w-full">
      <div className="no-print">
        <PageHeader
          title="Hộ Chiếu Tín Dụng"
          eyebrow={loading && !passport ? 'Đang tổng hợp 5 nhóm chỉ báo tài chính...' : (passport ? 'Sẵn sàng chia sẻ' : 'Hồ sơ năng lực tài chính')}
          action={<div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            disabled={!passport || loading}
            className="group inline-flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 shadow-xs transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
            onClick={handleDownloadJson}
            title="Tải tệp JSON hộ chiếu tín dụng chuẩn hệ thống ngân hàng lõi"
          >
            <span className="flex items-center gap-1.5"><Download size={15} /> Xuất JSON</span>
          </button>
          <button
            type="button"
            data-testid="passport-print"
            disabled={!passport || loading}
            className="group inline-flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 shadow-xs transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
            onClick={handlePrint}
            title="In hoặc xuất PDF Hộ Chiếu Tín Dụng A4 chuẩn ngân hàng"
          >
            <span className="flex items-center gap-1.5"><Printer size={15} /> In / Xuất PDF A4</span>
          </button>

          <button
            type="button"
            className={`group inline-flex items-center justify-between gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold rounded-xl transition-colors active:scale-[0.98] shadow-xs cursor-pointer border disabled:opacity-60 disabled:cursor-not-allowed ${
              passport
                ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white border-transparent'
            }`}
            onClick={handleGenerate}
            disabled={generating || loading}
          >
            <span className="flex items-center gap-2">
              {generating ? <RefreshCw size={15} className="animate-spin text-emerald-600 dark:text-emerald-400" /> : <RefreshCw size={15} />}
              {passport ? 'Cập nhật hộ chiếu tín dụng' : 'Tạo hộ chiếu tín dụng ngay'}
            </span>
          </button>
          </div>}
        />
      </div>

      {notice && (
        <div className={`p-4 rounded-2xl text-xs sm:text-sm border shadow-xs no-print ${notice.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800' : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-200 dark:border-red-800'}`}>
          {notice.text}
        </div>
      )}

      {loading && !passport ? (
        <div className="space-y-6" aria-busy="true">
          {/* Double-Bezel Header Skeleton */}
          <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
            <div className="p-5 sm:p-6 bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] flex justify-between items-center">
              <div className="space-y-2">
                <div className="h-5 w-48 rounded skeleton" />
                <div className="h-6 w-64 rounded skeleton" />
                <div className="h-4 w-72 rounded skeleton" />
              </div>
              <div className="h-10 w-28 rounded skeleton" />
            </div>
          </div>

          {/* Double-Bezel 4 Score Cards Skeleton */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
                <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-32 flex flex-col justify-between">
                  <div className="h-3.5 w-24 rounded skeleton" />
                  <div className="h-7 w-20 rounded skeleton" />
                  <div className="h-3.5 w-full rounded skeleton" />
                </div>
              </div>
            ))}
          </div>

          {/* Loan Chips Placeholder */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c111c] shadow-xs space-y-4">
            <div className="h-5 w-48 rounded skeleton" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-12 rounded-xl skeleton" />
              ))}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 skeleton h-80" />
        </div>
      ) : !passport ? (
        <div className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 rounded-[calc(2rem-0.5rem)] p-8 sm:p-12 text-center shadow-xs">
            <FileText size={48} className="text-slate-400 dark:text-slate-500 mx-auto mb-4 block" />
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 mb-2 [text-wrap:balance]">Chưa có hộ chiếu tín dụng</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed [text-wrap:pretty]">
              Nhấn nút &ldquo;Tạo hộ chiếu tín dụng ngay&rdquo; để hệ thống tổng hợp 5 nhóm chỉ báo tài chính từ các giao dịch đã đối soát.
            </p>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl transition-colors active:scale-[0.98] shadow-xs cursor-pointer border-none"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? 'Đang tạo…' : 'Tạo hộ chiếu tín dụng ngay'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ========================================================================= */}
          {/* GIAO DIỆN HIỂN THỊ HỘ CHIẾU TÍN DỤNG HKD THỐNG NHẤT (ẨN KHI IN)          */}
          {/* ========================================================================= */}
          <div className="passport-unified-view space-y-6 print:hidden">
            {/* Double-Bezel Header Document & Pháp Lý */}
            <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
              <div className="p-5 sm:p-6 bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] flex flex-wrap justify-between items-center gap-4 shadow-xs">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${gradeInfo.badge}`}>
                      <ShieldCheck size={14} /> {gradeInfo.grade} - {gradeInfo.label}
                    </span>
                    <StatusPill tone={healthScore >= 65 ? 'success' : 'warning'}>
                      {healthScore >= 80 ? 'Sức khỏe dòng tiền rất tốt' : healthScore >= 65 ? 'Dòng tiền ổn định' : 'Cần củng cố mỏ neo'}
                    </StatusPill>
                    {circuitBreakerTriggered && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
                        <AlertTriangle size={12} /> Chốt an toàn kích hoạt
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-slate-100 m-0 tracking-tight">
                    HỘ CHIẾU TÍN DỤNG HỘ KINH DOANH
                  </h2>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    <span><strong>Đơn vị:</strong> {user?.business_name || (user?.full_name ? `Hộ KD ${user.full_name}` : 'Hộ kinh doanh')}</span>
                    <span><strong>MST:</strong> {user?.tax_code || 'Chưa đăng ký MST'}</span>
                    <span><strong>Ngành nghề:</strong> {user?.industry || 'Chưa phân loại ngành'}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  {/* Digital Notary Seal / Mã Hộ Chiếu Niêm Phong */}
                  <button
                    type="button"
                    onClick={() => handleOpenAudit('financial_health_score', 'Chứng Nhận Niêm Phong Dữ Liệu Số Hộ Chiếu')}
                    aria-label="Con dấu niêm phong số RFC 6962 #BL-PASSPORT-2026"
                    className="group text-left sm:text-right p-2.5 px-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 transition-[colors,transform] cursor-pointer hover:shadow-xs focus-visible:ring-2 focus-visible:ring-emerald-500"
                    title="Nhấp để xem chứng nhận con dấu niêm phong dữ liệu số #BL-PASSPORT-2026"
                  >
                    <div className="flex items-center sm:justify-end gap-1.5 text-[0.625rem] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-bold">
                      <ShieldCheck size={12} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Niêm phong số RFC 6962</span>
                    </div>
                    <div className="flex items-center sm:justify-end gap-1.5 mt-0.5">
                      <strong className="font-mono text-sm sm:text-base text-emerald-800 dark:text-emerald-300 font-bold tracking-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                        {passport.passport_code}
                      </strong>
                      <span className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                        Xem con dấu &rarr;
                      </span>
                    </div>
                    <span className="text-[0.6875rem] text-slate-400 dark:text-slate-500 block font-mono">
                      Ngày cấp: {fmtDate(passport.created_at || passport.generated_at || new Date().toISOString())}
                    </span>
                  </button>

                  <Link to="/consent" className="btn-primary min-h-[44px] px-5 text-xs font-bold inline-flex items-center justify-center shrink-0">
                    Chia sẻ với ngân hàng
                  </Link>
                </div>
              </div>
            </div>

            {/* Double-Bezel Stat-grid Tổng quan 4 Điểm số Xếp Hạng */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
                <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
                  <div>
                    <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Sức Khỏe Tài Chính</div>
                    <div className={`text-2xl font-bold font-mono tabular-nums ${
                      healthScore >= 75
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : healthScore >= 60
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {Math.round(healthScore)}/100
                    </div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-col gap-1.5">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight">
                      {gradeInfo.grade} · {gradeInfo.label}
                    </div>
                    <div className="flex items-center justify-between pt-1 gap-1">
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium">Mỏ neo số:</span>
                      <TrustBadge
                        tier={perMetricTrust?.metrics?.financial_health_score?.tier || perMetricTrust?.metrics?.health_score?.tier || '3'}
                        score={healthScore}
                        showScore={false}
                        severity={healthScore < 60 ? 'low' : healthScore < 75 ? 'medium' : 'high'}
                        metricKey="financial_health_score"
                        metricName="Sức Khỏe Tài Chính (FHS)"
                        size="sm"
                        showActionHint={true}
                        onClick={() => handleOpenAudit('financial_health_score', 'Bảo Chứng Mỏ Neo: Sức Khỏe Tài Chính (FHS)')}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
                <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
                  <div>
                    <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Độ Tin Cậy Dữ Liệu</div>
                    <div className={`text-2xl font-bold font-mono tabular-nums ${
                      trustScore >= 75
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : trustScore >= 60
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}>{Math.round(trustScore)}/100</div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-col gap-1.5">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight">
                      {passport?.cash_flow_summary?.transaction_count ? `${passport.cash_flow_summary.transaction_count} GD đối soát` : 'Đối soát SHA-256'}
                    </div>
                    <div className="flex items-center justify-between pt-1 gap-1">
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium">Mỏ neo số:</span>
                      <TrustBadge
                        tier={perMetricTrust?.metrics?.trust_score?.tier || ((perMetricTrust?.overall_trust_tier?.replace('Tier ', '') as '1A' | '1B' | '2' | '3') || '3')}
                        score={trustScore}
                        showScore={false}
                        severity={trustScore < 60 ? 'low' : trustScore < 75 ? 'medium' : 'high'}
                        metricKey="trust_score"
                        metricName="Độ Tin Cậy Dữ Liệu"
                        size="sm"
                        showActionHint={true}
                        onClick={() => handleOpenAudit('trust_score', 'Bảo Chứng Mỏ Neo: Độ Tin Cậy Dữ Liệu')}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
                <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
                  <div>
                    <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Sẵn Sàng Quyết Toán Thuế</div>
                    <div className={`text-2xl font-bold font-mono tabular-nums ${
                      taxScore >= 75
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : taxScore >= 60
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}>{Math.round(taxScore)}/100</div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-col gap-1.5">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight">
                      Chuẩn S1a {LEGAL_REFS.SHORT.CIRCULAR_152_MICRO}
                    </div>
                    <div className="flex items-center justify-between pt-1 gap-1">
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium">Mỏ neo số:</span>
                      <TrustBadge
                        tier={perMetricTrust?.metrics?.tax_readiness?.tier || '3'}
                        score={taxScore}
                        showScore={false}
                        severity={taxScore < 60 ? 'low' : taxScore < 75 ? 'medium' : 'high'}
                        metricKey="tax_readiness"
                        metricName="Sẵn Sàng Quyết Toán Thuế"
                        size="sm"
                        showActionHint={true}
                        onClick={() => handleOpenAudit('tax_readiness', 'Bảo Chứng Mỏ Neo: Sẵn Sàng Quyết Toán Thuế')}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
                <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
                  <div>
                    <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Hạn Mức Khuyến Nghị</div>
                    <div className={`text-xl sm:text-2xl font-bold font-mono tabular-nums ${
                      safeLimit > 0 && !circuitBreakerTriggered
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {safeLimit > 0 && !circuitBreakerTriggered ? <MaskableAmount amount={safeLimit} /> : '0 đ'}
                    </div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex flex-col gap-1.5">
                    <div className={`text-xs font-medium leading-tight ${
                      safeLimit > 0 && !circuitBreakerTriggered
                        ? 'text-slate-600 dark:text-slate-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {safeLimit > 0 && !circuitBreakerTriggered ? (
                        <>Trả: <MaskableAmount amount={repaymentCapacity} />/th</>
                      ) : (
                        'Khóa do rủi ro'
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-1 gap-1">
                      <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 font-medium">Mỏ neo số:</span>
                      <TrustBadge
                        tier={safeLimit > 0 && !circuitBreakerTriggered ? (perMetricTrust?.metrics?.repayment_capacity?.tier || perMetricTrust?.metrics?.safe_limit?.tier || '3') : '3'}
                        score={safeLimit > 0 && !circuitBreakerTriggered ? (perMetricTrust?.metrics?.repayment_capacity?.score ?? perMetricTrust?.metrics?.safe_limit?.score ?? trustScore) : undefined}
                        showScore={false}
                        severity={safeLimit > 0 && !circuitBreakerTriggered ? (trustScore < 60 ? 'low' : trustScore < 75 ? 'medium' : 'high') : 'low'}
                        metricKey="repayment_capacity"
                        metricName="Hạn Mức Khuyến Nghị"
                        size="sm"
                        showActionHint={true}
                        onClick={() => handleOpenAudit('repayment_capacity', 'Bảo Chứng Mỏ Neo: Hạn Mức Khuyến Nghị')}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mạch ngắt cảnh báo nếu dòng tiền âm */}
            {circuitBreakerTriggered && (
              <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-900 text-xs text-red-900 dark:text-red-200 flex items-start gap-3">
                <AlertTriangle size={18} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold text-sm block">{CIRCUIT_BREAKER_LABELS.ALERT_TITLE}</strong>
                  <span className="text-xs text-red-800 dark:text-red-300 mt-0.5 block">
                    {circuitBreakerReason || CIRCUIT_BREAKER_LABELS.DEFAULT_TRIGGERED_REASON}
                  </span>
                </div>
              </div>
            )}

            {/* Thẻ Chọn Nhanh Nhu Cầu Vốn (4 Chips >= 48px) */}
            <LoanScenarioChips
              selectedLoanChip={selectedLoanChip}
              onSelectChip={setSelectedLoanChip}
              safeLimit={safeLimit}
              currentSelectedAmount={currentSelectedAmount}
              estimatedMonthlyInstallment={estimatedMonthlyInstallment}
              repaymentCapacity={repaymentCapacity}
              circuitBreakerTriggered={circuitBreakerTriggered}
              circuitBreakerReason={circuitBreakerReason}
            />

            {/* The Anchor Principle Callout */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-200 dark:border-emerald-800">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2 flex-wrap">
                  Nguyên Lý Mỏ Neo Dữ Liệu (The Anchor Principle)
                  <span className="px-2 py-0.5 text-[0.625rem] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-md border border-emerald-200 dark:border-emerald-800">
                    Bảo vệ độ tin cậy
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5 leading-relaxed">
                  Dữ liệu ngân hàng (Tier 1A) và Hóa đơn điện tử XML Tổng cục Thuế (Tier 1B) đóng vai trò &ldquo;mỏ neo&rdquo; độc lập để bảo chứng cho doanh thu bán hàng POS (Tier 2). Tệp CSV tự nạp (Tier 3) không thể tự nâng hạng nếu thiếu mỏ neo đối soát.
                </p>
              </div>
            </div>

            {/* 5 Trụ cột - Radar Chart & Bảng Chi Tiết */}
            <div data-testid="passport-radar">
              <PassportScoreBreakdown
                radarData={radarData}
                pillarScores={pillarScores}
                isDark={isDark}
                onOpenAudit={handleOpenAudit}
                perMetricTrust={perMetricTrust}
              />
            </div>

            {/* Bóc Tách Khả Năng Trả Nợ FCFDS & Chốt An Toàn Mạch Ngắt (Circuit Breaker Hard-Lock) */}
            <RepaymentStressTestPanel
              circuitBreakerTriggered={circuitBreakerTriggered}
              circuitBreakerReason={circuitBreakerReason}
              netMonthly={netMonthly}
              economicRegion={economicRegion}
              familyAllowance={familyAllowance}
              fcfdsValue={fcfdsValue}
              seasonalHaircut={seasonalHaircut}
              safeLimit={safeLimit}
              repaymentCapacity={repaymentCapacity}
            />

            {/* Dòng tiền 12T & Stress Test (3 Kịch bản Chuẩn Vòng 3 & DSCR) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
              <StressTestView
                baselineRevenue={stressData?.baselineRevenue ?? (totalRevenue || 0)}
                baselineNetCashFlow={stressData?.baselineNetCashFlow ?? (netCashFlow || 0)}
                monthlyDebtService={stressData?.monthlyDebtService ?? (repaymentCapacity > 0 ? repaymentCapacity : 1)}
                scenarios={stressData?.scenarios}
              />
            </div>

            {/* Gói vay ngân hàng phù hợp */}
            <SectionCard
              title="Gói vay ngân hàng phù hợp với năng lực dòng tiền"
              description="Các chương trình tín dụng dành riêng cho Hộ kinh doanh có dòng tiền số minh bạch."
            >
              {circuitBreakerTriggered || safeLimit <= 0 ? (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5 border border-amber-200 dark:border-amber-800">
                      <Lock size={20} />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        Tạm hoãn đề xuất các gói vay tín chấp trực tuyến qua Open Banking
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          Chốt an toàn dòng tiền
                        </span>
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed m-0">
                        Hạn mức tín chấp dự kiến tự động khóa (L_VAY = 0) do dòng tiền thuần sau chi phí sinh hoạt hộ gia đình đang thâm hụt hoặc chưa đạt biên an toàn trả nợ. Để bảo vệ chỉ số tín nhiệm và tránh phát sinh nợ quá hạn, hệ thống tạm hoãn các đề xuất vay tín chấp tự động.
                      </p>
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <Link
                          to="/forecast"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          Xem dự báo cải thiện dòng tiền &rarr;
                        </Link>
                        <span className="text-slate-300 dark:text-slate-700">•</span>
                        <span className="text-xs text-muted">
                          Chương trình tài trợ vốn có tài sản bảo đảm (Ngân hàng đối tác) vẫn khả thi qua thẩm định trực tiếp tại chi nhánh ngân hàng.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c111c] flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Vay Tín Chấp Dòng Tiền
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          Không cần TSBĐ
                        </span>
                      </div>
                      <h4 className="font-bold text-base mt-1 text-ink">Gói Vay Tín Chấp Dựa Trên Dòng Tiền POS</h4>
                      <p className="text-xs text-muted mt-1 leading-relaxed">
                        Phê duyệt tự động căn cứ vào lịch sử doanh thu VietQR và hóa đơn điện tử. Lãi suất ưu đãi chỉ từ <strong>1.1%/tháng</strong>.
                      </p>
                    </div>
                    <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-muted block">Hạn mức đề xuất</span>
                        <strong className="text-sm font-mono text-ink"><MaskableAmount amount={Math.min(safeLimit, 200_000_000)} /></strong>
                      </div>
                      <Link to="/consent" className="btn-primary min-h-[48px] px-4 text-xs font-bold inline-flex items-center">
                        Chia sẻ hồ sơ
                      </Link>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c111c] flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                          Vay Tín Chấp Dữ Liệu Sổ Sách
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                          Giải ngân 24h
                        </span>
                      </div>
                      <h4 className="font-bold text-base mt-1 text-ink">Gói Tín Dụng Đối Tác Phần Mềm Kế Toán</h4>
                      <p className="text-xs text-muted mt-1 leading-relaxed">
                        Thẩm định tức thì qua kết nối dữ liệu phần mềm bán hàng và sổ sách thuế S1a. Lãi suất từ <strong>1.2%/tháng</strong>.
                      </p>
                    </div>
                    <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-muted block">Hạn mức đề xuất</span>
                        <strong className="text-sm font-mono text-ink"><MaskableAmount amount={Math.min(safeLimit, 300_000_000)} /></strong>
                      </div>
                      <Link to="/consent" className="btn-primary min-h-[48px] px-4 text-xs font-bold inline-flex items-center">
                        Chia sẻ hồ sơ
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </SectionCard>

            <ShareWithBankCard
              from="passport"
              highlight={
                passport.passport_code ? (
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      Mã #{passport.passport_code}
                    </span>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Hạn mức, FHS và kiểm tra sức chịu tải dòng tiền (Stress Test) sẽ được ngân hàng xem theo quyền bạn cấp.
                    </span>
                  </div>
                ) : (
                  'Tạo hộ chiếu xong bạn có thể chia sẻ gói Tài chính cho ngân hàng thẩm định.'
                )
              }
            />

            {/* Khung Lưu Ý Pháp Lý Minh Bạch */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-muted space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-ink">
                <Shield size={14} className="text-emerald-600 dark:text-emerald-400" />
                <span>Căn cứ pháp lý & Giới hạn trách nhiệm ({LEGAL_REFS.BANKING_DIGITAL_LENDING_ARTICLE}):</span>
              </div>
              <p className="m-0 leading-relaxed">
                Hệ thống BelieveLedger là nền tảng trung gian công nghệ hỗ trợ chủ hộ kinh doanh tổng hợp, đối soát và minh bạch hóa năng lực tài chính. Hệ thống không trực tiếp cấp tín dụng. Hạn mức, thời hạn giải ngân và lãi suất thực tế sẽ do ngân hàng thẩm định độc lập theo quy định pháp luật.
              </p>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* 2. CHỨNG TỪ IN ẤN A4 CHUẨN MỰC PHÁP LÝ (CHỈ XUẤT KHI IN / EXPORT PDF)     */}
          {/* ========================================================================= */}
          <PassportPrintCertificate
            passport={passport}
            user={user}
            gradeInfo={gradeInfo}
            healthScore={healthScore}
            trustScore={trustScore}
            taxScore={taxScore}
            repaymentCapacity={repaymentCapacity}
            safeLimit={safeLimit}
            pillarScores={pillarScores}
            totalRevenue={totalRevenue}
            totalExpense={totalExpense}
            netCashFlow={netCashFlow}
            profitMargin={profitMargin}
            expenseRatio={expenseRatio}
            stressData={stressData}
            allReasonCodes={allReasonCodes}
          />
        </>
      )}

      {/* Data Seal Modal */}
      <HkdDataSealModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        data={activeAuditData}
        title={modalTitle}
      />
    </main>
  );
}

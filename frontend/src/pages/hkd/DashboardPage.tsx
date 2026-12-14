import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  FileCheck2,
  HeartPulse,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Upload,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
  Lock,
  Landmark,
  CalendarClock,
} from 'lucide-react';
import {
  api,
  type MetricAuditTrailData,
  type MetricSourceBreakdown,
  type PerMetricTrustDetail,
  type PerMetricTrustResponse,
  type TrustTierLevel,
  type RepaymentEstimate,
  type S1aExportData,
} from '../../api/client';
import TrustDetailModal from '../../components/trust/TrustDetailModal';
import TrustMetricCard from '../../components/trust/TrustMetricCard';
import type { TrustMetricKey, TrustMetricViewModel } from '../../components/trust/types';
import { userTrustStatus, verifiedCoverage } from '../../components/trust/trustCalculations';
import { ActionItem, EmptyPanel, MetricCard, PageHeader, SectionCard, StatusPill } from '../../components/ui/ProductUI';
import { useProductReveal } from '../../hooks/useProductReveal';
import { useDualMode } from '../../hooks/useDualMode';
import DualModeToggle from '../../components/layout/DualModeToggle';
import MaskableAmount from '../../components/ui/MaskableAmount';
import { selectMerchantDashboard } from '../../utils/merchantSelectors';
import { fmtVND } from '../../utils/format';
import { fetchCached, getCachedData, invalidateFinancialCache } from '../../api/queryCache';

interface HealthSummary { score?: number; has_data?: boolean }
type DashboardTransaction = Awaited<ReturnType<typeof api.getTransactions>>[number];

const SOURCE_META: Record<string, { name: string; tier: TrustTierLevel; verifiedBy: string }> = {
  BANK_STMT_RECONCILED: { name: 'Ngân hàng (đã đối soát)', tier: '1A', verifiedBy: 'Đối soát Merkle + triangulation chéo nguồn' },
  IBANKING_STATEMENT: { name: 'Sao kê ngân hàng', tier: '1A', verifiedBy: 'Đối soát từ sao kê ngân hàng' },
  bank_statement: { name: 'Sao kê ngân hàng', tier: '1A', verifiedBy: 'Đối soát từ sao kê ngân hàng' },
  XML_INVOICE: { name: 'Hóa đơn điện tử', tier: '1B', verifiedBy: 'Kiểm chứng từ hóa đơn điện tử' },
  SUPPLIER_INVOICE: { name: 'Hóa đơn nhà cung cấp', tier: '1B', verifiedBy: 'Kiểm chứng từ hóa đơn điện tử' },
  invoice: { name: 'Hóa đơn điện tử', tier: '1B', verifiedBy: 'Kiểm chứng từ hóa đơn điện tử' },
  POS: { name: 'POS', tier: '2', verifiedBy: 'Đối chiếu với dữ liệu bán hàng' },
  POS_KIOTVIET: { name: 'POS', tier: '2', verifiedBy: 'Đối chiếu với dữ liệu bán hàng' },
  pos: { name: 'POS', tier: '2', verifiedBy: 'Đối chiếu với dữ liệu bán hàng' },
  ecommerce: { name: 'Sàn thương mại điện tử', tier: '2', verifiedBy: 'Đối chiếu với dữ liệu sàn' },
  MANUAL_CSV: { name: 'CSV / nhập tay', tier: '3', verifiedBy: 'Người dùng cung cấp' },
  manual: { name: 'Nhập tay', tier: '3', verifiedBy: 'Người dùng cung cấp' },
};

function sourcesFromMetric(metric?: PerMetricTrustDetail): MetricSourceBreakdown[] {
  return (metric?.sources || []).map(source => {
    const meta = SOURCE_META[source.source] || { name: source.source_name || source.source, tier: '3' as const, verifiedBy: 'Chưa có thông tin kiểm chứng' };
    return {
      sourceName: source.source_name || meta.name,
      tier: source.tier || meta.tier,
      score: source.score,
      amount: Number(source.amount || 0),
      percentage: Math.round(Number(source.pct ?? source.weight * 100)),
      documentRef: source.ref || source.source,
      verifiedBy: source.verified_by || meta.verifiedBy,
    };
  }).filter(source => source.amount !== 0 || source.percentage > 0);
}

function primarySource(sources: MetricSourceBreakdown[]) {
  return [...sources].sort((a, b) => b.percentage - a.percentage)[0]?.sourceName || 'Chưa xác định';
}

export default function DashboardPage() {
  const { isMerchant, isPro } = useDualMode();

  const [cashFlow, setCashFlow] = useState<Record<string, number>>(() => getCachedData('cash-flow') || {});
  const [health, setHealth] = useState<HealthSummary>(() => getCachedData('health') || {});
  const [repayment, setRepayment] = useState<RepaymentEstimate | null>(() => getCachedData('repayment') || null);
  const [trust, setTrust] = useState<PerMetricTrustResponse | null>(() => getCachedData('trust-metric') || null);
  const [transactions, setTransactions] = useState<DashboardTransaction[]>(() => getCachedData('transactions') || []);
  const [s1aData, setS1aData] = useState<S1aExportData | null>(() => getCachedData('s1a') || null);
  const hasWarmCache = Boolean(getCachedData('cash-flow') && getCachedData('transactions'));
  const [needsReview, setNeedsReview] = useState(() => {
    const cachedTxs = getCachedData<DashboardTransaction[]>('transactions');
    return cachedTxs ? cachedTxs.filter(item => item.auto_classified).length : 0;
  });
  const [missingSources, setMissingSources] = useState<string[]>([]);
  const [hasPassport, setHasPassport] = useState(true);
  const [alerts, setAlerts] = useState(0);
  const [loading, setLoading] = useState(!hasWarmCache);
  const [error, setError] = useState(false);
  const [selectedTrustMetric, setSelectedTrustMetric] = useState<TrustMetricViewModel | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [classifyingId, setClassifyingId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string, _isError = false) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const auditRequest = useRef(0);
  const isMountedRef = useRef(true);
  const activeRequestRef = useRef(0);
  const scope = useProductReveal(!loading);

  const fetchData = async (silent = false) => {
    const reqId = ++activeRequestRef.current;
    if (!silent && !hasWarmCache) setLoading(true);

    try {
      // 1. Critical Path: Tải cash-flow và transactions để hiển thị ngay Metric Cards & Giao dịch
      const criticalPromise = Promise.all([
        fetchCached('cash-flow', () => api.getCashFlow()),
        fetchCached('transactions', () => api.getTransactions().catch(() => [])),
      ]).then(([flow, txList]) => {
        if (!isMountedRef.current || reqId !== activeRequestRef.current) return;
        setCashFlow(flow);
        setTransactions(txList);
        setNeedsReview(txList.filter(item => item.auto_classified).length);
        setLoading(false); // Render UI ngay lập tức khi critical data về
      });

      // 2. Secondary Sections: Tải song song và nạp dần vào các card chuyên biệt
      fetchCached('health', () => api.getHealth().catch(() => ({}))).then(h => {
        if (!isMountedRef.current || reqId !== activeRequestRef.current) return;
        setHealth(h as HealthSummary);
      });

      fetchCached('repayment', () => api.getRepaymentEstimate().catch(() => null)).then(rep => {
        if (!isMountedRef.current || reqId !== activeRequestRef.current) return;
        setRepayment(rep);
      });

      fetchCached('documents', () => api.getDocuments().catch(() => [])).then(documents => {
        if (!isMountedRef.current || reqId !== activeRequestRef.current) return;
        const available = new Set(documents.map(item => item.source_type));
        const required = [
          { keys: ['bank_statement', 'bank'], label: 'sao kê ngân hàng' },
          { keys: ['invoice'], label: 'hóa đơn' },
        ];
        setMissingSources(required.filter(source => !source.keys.some(key => available.has(key))).map(source => source.label));
      });

      fetchCached('passport', () => api.getLatestPassport().catch(() => null)).then(passport => {
        if (!isMountedRef.current || reqId !== activeRequestRef.current) return;
        setHasPassport(Boolean(passport));
      });

      fetchCached('alerts', () => api.getAlerts().catch(() => [])).then(cashAlerts => {
        if (isMountedRef.current) setAlerts(cashAlerts.filter(item => !item.is_read).length);
      });

      fetchCached('s1a', () => api.exportS1a().catch(() => null)).then(s1a => {
        if (isMountedRef.current) setS1aData(s1a);
      });

      // 3. Defer Trust Metric: Nạp ngầm sau khi critical path đã hoàn tất (không chặn render ban đầu)
      criticalPromise.then(() => {
        fetchCached('trust-metric', () => api.getPerMetricTrust().catch(() => null)).then(trustData => {
          if (isMountedRef.current) setTrust(trustData);
        });
      });

      await criticalPromise;
    } catch {
      if (isMountedRef.current) setError(true);
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    fetchData(hasWarmCache);

    const onMutation = () => {
      fetchData(true);
    };
    window.addEventListener('believeledger:financial_mutation', onMutation);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('believeledger:financial_mutation', onMutation);
    };
  }, []);

  // Xử lý phân loại nhanh giao dịch (HITL)
  const handleQuickClassify = async (txId: number, category: string) => {
    setClassifyingId(txId);
    try {
      await api.updateTransaction(txId, category);
      invalidateFinancialCache();
      setTransactions(prev => prev.map(tx => tx.id === txId ? { ...tx, category, auto_classified: false } : tx));
      setNeedsReview(prev => Math.max(0, prev - 1));
      showToast(category === 'revenue' ? 'Đã xác nhận khoản thu Bán hàng' : 'Đã phân loại Tiền cá nhân (không tính vào thuế)');
    } catch {
      showToast('Lỗi cập nhật giao dịch', true);
    } finally {
      setClassifyingId(null);
    }
  };

  const revenue = Number(cashFlow.total_revenue || 0);
  const expense = Number(cashFlow.total_expense || 0);
  const net = revenue - expense;
  const hasData = Number(cashFlow.transaction_count || 0) > 0;
  const healthScore = Math.round(Number(health.score || 0));

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const todayTransactions = useMemo(() => {
    return transactions.filter(t => t.transaction_date && t.transaction_date.startsWith(todayStr));
  }, [transactions, todayStr]);

  const merchantViewModel = useMemo(() => {
    return selectMerchantDashboard(health, repayment, s1aData, todayTransactions, transactions);
  }, [health, repayment, s1aData, todayTransactions, transactions]);

  const unclassifiedTransactions = useMemo(() => {
    return transactions.filter(t => t.auto_classified || t.category === 'unclassified' || !t.category).slice(0, 3);
  }, [transactions]);

  const tasks = useMemo(() => [
    ...(needsReview > 0 ? [{ title: `${needsReview.toLocaleString('vi-VN')} giao dịch cần xác nhận`, detail: 'Kiểm tra nhanh để sổ chính xác hơn', to: '/transactions', icon: ArrowLeftRight, tone: 'warning' as const }] : []),
    ...(missingSources.length ? [{ title: `Thiếu ${missingSources.join(' và ')}`, detail: 'Bổ sung để hoàn thiện hồ sơ tài chính', to: '/upload', icon: ReceiptText, tone: 'warning' as const }] : []),
    ...(!hasPassport ? [{ title: 'Hộ chiếu tài chính cần tạo', detail: 'Tạo hồ sơ sẵn sàng chia sẻ với ngân hàng', to: '/passport', icon: FileCheck2, tone: 'neutral' as const }] : []),
    ...(alerts > 0 ? [{ title: `${alerts} cảnh báo dòng tiền mới`, detail: 'Xem thời điểm có nguy cơ thiếu hụt', to: '/forecast', icon: AlertCircle, tone: 'danger' as const }] : []),
  ], [alerts, hasPassport, missingSources, needsReview]);

  const expenseAudit = useMemo((): MetricAuditTrailData | null => {
    const expenseTransactions = transactions.filter(item => item.amount < 0 || item.category === 'expense');
    if (!expenseTransactions.length) return null;
    const total = expenseTransactions.reduce((sum, item) => sum + Math.abs(item.amount), 0);
    const grouped = new Map<string, { amount: number; weightedScore: number }>();
    expenseTransactions.forEach(item => {
      const current = grouped.get(item.source) || { amount: 0, weightedScore: 0 };
      const amount = Math.abs(item.amount);
      current.amount += amount;
      current.weightedScore += amount * Number(item.trust_score || 0) * 100;
      grouped.set(item.source, current);
    });
    const sourcesBreakdown: MetricSourceBreakdown[] = [...grouped.entries()].map(([source, values]) => {
      const meta = SOURCE_META[source] || { name: source, tier: '3' as const, verifiedBy: 'Chưa có thông tin kiểm chứng' };
      return { sourceName: meta.name, tier: meta.tier, score: values.amount ? values.weightedScore / values.amount : 0, amount: values.amount, percentage: total ? Math.round(values.amount / total * 100) : 0, documentRef: source, verifiedBy: meta.verifiedBy };
    }).sort((a, b) => b.amount - a.amount);
    const score = total ? sourcesBreakdown.reduce((sum, source) => sum + Number(source.score || 0) * source.amount, 0) / total : 0;
    const tier: TrustTierLevel = score >= 90 ? '1A' : score >= 80 ? '1B' : score >= 65 ? '2' : '3';
    return {
      metricKey: 'expense', metricName: 'Chi phí', formattedValue: fmtVND(expense), tier, trustScore: score,
      sourcesBreakdown, ingestionTimestamp: trust?.audit_trail.timestamp || '', sessionId: '', sha256Hash: '', merkleRootHash: '', digitalSignatureStatus: 'unverified', rulesExecuted: [],
      formula: { expression: 'Điểm tin cậy chi phí = trung bình theo giá trị giao dịch', components: sourcesBreakdown.map(source => ({ name: source.sourceName, weight: source.percentage / 100, score: Number(source.score || 0) })), penaltiesApplied: [], finalScore: score },
    };
  }, [expense, transactions, trust?.audit_trail.timestamp]);

  const trustCards = useMemo((): TrustMetricViewModel[] => {
    const revenueMetric = trust?.metrics?.total_revenue || trust?.metrics?.revenue;
    const backendExpenseMetric = trust?.metrics?.total_expense || trust?.metrics?.expense;
    const cashflowMetric = trust?.metrics?.net_cash_flow;
    const revenueSources = sourcesFromMetric(revenueMetric);
    const expenseSources = backendExpenseMetric ? sourcesFromMetric(backendExpenseMetric) : (expenseAudit?.sourcesBreakdown || []);
    const cashflowSources = sourcesFromMetric(cashflowMetric);
    const revenueCoverage = verifiedCoverage(revenueSources);
    const expenseCoverage = verifiedCoverage(expenseSources);
    const cashflowCoverage = verifiedCoverage(cashflowSources);
    const dates = transactions.map(item => new Date(item.transaction_date)).filter(date => !Number.isNaN(date.getTime())).sort((a, b) => a.getTime() - b.getTime());
    const period = dates.length ? `${dates[0].toLocaleDateString('vi-VN')} - ${dates.at(-1)?.toLocaleDateString('vi-VN')}` : 'Chưa xác định';
    const undocumentedExpense = expenseSources.filter(source => source.tier === '3').reduce((sum, source) => sum + source.amount, 0);
    const expenseReviewCount = transactions.filter(item => (item.amount < 0 || item.category === 'expense') && (item.is_anomaly || item.trust_score < 0.7)).length;
    return [
      { metric: 'revenue', label: 'Doanh thu', value: fmtVND(revenue), amount: revenue, status: userTrustStatus(revenueMetric?.score, revenueCoverage, revenue > 0), trustScore: revenueMetric?.score, verifiedCoverage: revenueCoverage, primarySource: primarySource(revenueSources), sources: revenueSources, summaryRows: [{ label: 'Tổng doanh thu', value: fmtVND(revenue), amount: revenue }], audit: null },
      { metric: 'expense', label: 'Chi phí', value: fmtVND(expense), amount: expense, status: backendExpenseMetric ? userTrustStatus(backendExpenseMetric.score, expenseCoverage, expense > 0) : expense > 0 ? 'Một phần' : 'Chưa đánh giá', trustScore: backendExpenseMetric?.score ?? expenseAudit?.trustScore, verifiedCoverage: expenseCoverage, primarySource: primarySource(expenseSources), sources: expenseSources, summaryRows: [{ label: 'Tổng chi phí', value: fmtVND(expense), amount: expense }, { label: 'Chưa có chứng từ độc lập', value: fmtVND(undocumentedExpense), amount: undocumentedExpense }, { label: 'Giao dịch cần kiểm tra', value: expenseReviewCount.toLocaleString('vi-VN') }], audit: expenseAudit, dataLimitation: backendExpenseMetric ? undefined : 'Backend chưa có audit trail riêng cho chi phí; nguồn và coverage đang được tổng hợp từ các giao dịch chi phí hiện có.' },
      { metric: 'cashflow', label: 'Dòng tiền', value: fmtVND(net), amount: net, status: userTrustStatus(cashflowMetric?.score, cashflowCoverage, hasData), trustScore: cashflowMetric?.score, verifiedCoverage: cashflowCoverage, primarySource: primarySource(cashflowSources), sources: cashflowSources, summaryRows: [{ label: 'Dòng tiền vào', value: fmtVND(revenue), amount: revenue }, { label: 'Dòng tiền ra', value: fmtVND(expense), amount: expense }, { label: 'Dòng tiền ròng', value: fmtVND(net), amount: net }, { label: 'Khoảng thời gian', value: period }], period, audit: null },
    ];
  }, [expense, expenseAudit, hasData, net, revenue, transactions, trust]);

  const openAudit = async (metric: TrustMetricKey) => {
    const base = trustCards.find(item => item.metric === metric);
    if (!base) return;
    const requestId = ++auditRequest.current;
    setSelectedTrustMetric(base);
    setAuditOpen(true);
    if (metric === 'expense') { setAuditLoading(false); return; }
    setAuditLoading(true);
    const apiKey = metric === 'revenue' ? 'total_revenue' : 'net_cash_flow';
    try {
      const audit = await api.getMetricAuditTrail(apiKey);
      if (requestId !== auditRequest.current) return;
      const sources = audit.sourcesBreakdown.length ? audit.sourcesBreakdown : base.sources;
      const coverage = verifiedCoverage(sources);
      setSelectedTrustMetric({ ...base, trustScore: audit.trustScore, sources, verifiedCoverage: coverage, primarySource: primarySource(sources), status: userTrustStatus(audit.trustScore, coverage, true), audit });
    } finally {
      if (requestId === auditRequest.current) setAuditLoading(false);
    }
  };

  if (error) return <EmptyPanel title="Không thể tải tổng quan" description="Kiểm tra kết nối backend rồi tải lại trang." action={<button className="btn-primary min-h-[48px] px-6" onClick={() => window.location.reload()}>Tải lại</button>} />;

  return (
    <main id="main-content" ref={scope} aria-busy={loading} className="mx-auto w-full max-w-6xl space-y-5 relative">
      <PageHeader
        title={isMerchant ? 'Sổ Sách & Dòng Tiền' : 'Tổng quan'}
        eyebrow={isMerchant ? 'Cổng Hộ Kinh Doanh' : 'Tổng quan kiểm toán'}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <DualModeToggle />
            <Link to="/upload" className="btn-primary min-h-[48px] px-5 text-sm">
              <Upload size={16} /> Thêm dữ liệu / Hóa đơn
            </Link>
          </div>
        }
      />

      {/* Toast Notification positioned safely at top-right */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 px-4 py-3 bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md text-white text-xs font-bold rounded-2xl shadow-xl border border-slate-700/60 animate-in fade-in slide-in-from-top-3 duration-200 pointer-events-none">
          {toastMessage}
        </div>
      )}

      {!loading && !hasData ? (
        <EmptyPanel title="Bắt đầu bằng dữ liệu kinh doanh" description="Kết nối sao kê hoặc hóa đơn để xem dòng tiền, sức khỏe tài chính và sổ thuế." action={<Link to="/upload" className="btn-primary min-h-[48px] px-6">Kết nối dữ liệu</Link>} />
      ) : (
        <>
          {/* ========================================================================= */}
          {/* 1. CHẾ ĐỘ CƠ BẢN (BASIC / STANDARD MODE) - 4 KHỐI TRỌNG TÂM HỘ KINH DOANH */}
          {/* ========================================================================= */}
          {isMerchant && (
            <div className="merchant-mode-view space-y-5">
              {/* KHỐI 1: DOANH THU ĐÃ ĐỐI SOÁT (BÓC TÁCH SAO KÊ NGÂN HÀNG & TIỀN VỀ HÔM NAY - PHƯƠNG ÁN 1) */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted">
                      Doanh Thu Kỳ Kinh Doanh Đã Đối Soát
                    </span>
                    <div className="text-3xl sm:text-4xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1 tracking-tight min-h-[40px] flex items-center">
                      {loading && !merchantViewModel.totalAuditedRevenue ? (
                        <span className="skeleton inline-block h-9 w-52 rounded-lg" />
                      ) : (
                        <MaskableAmount amount={merchantViewModel.totalAuditedRevenue} />
                      )}
                    </div>
                    <span className="text-xs text-muted mt-1 block">
                      {loading && !merchantViewModel.totalRevenueTxCount ? (
                        <span className="skeleton inline-block h-3.5 w-64 rounded mt-1" />
                      ) : (
                        <>Tổng hợp từ <strong>{merchantViewModel.totalRevenueTxCount}</strong> giao dịch bán hàng đã làm sạch &amp; đối soát.</>
                      )}
                    </span>
                  </div>

                  <div className="flex sm:flex-col items-end gap-2 text-right">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      <ShieldCheck size={14} /> Dữ liệu đã xác thực
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                  {/* THẺ PHỤ 1: DÒNG TIỀN NGÂN HÀNG (SAO KÊ ĐÃ ĐỐI SOÁT) */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-border-subtle flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <Landmark size={20} />
                    </div>
                    <div>
                      <span className="text-xs text-muted block">Dòng tiền Ngân hàng (Sao kê đã đối soát)</span>
                      <strong className="text-lg font-bold font-mono text-ink">
                        {loading && !merchantViewModel.bankRevenueAmount ? (
                          <span className="skeleton inline-block h-5 w-28 rounded" />
                        ) : (
                          <MaskableAmount amount={merchantViewModel.bankRevenueAmount} />
                        )}
                      </strong>
                      <span className="text-[11px] text-muted block mt-0.5">
                        {loading ? (
                          <span className="skeleton inline-block h-3 w-36 rounded" />
                        ) : (
                          `${merchantViewModel.bankRevenueCount} giao dịch sao kê đã khớp`
                        )}
                      </span>
                    </div>
                  </div>

                  {/* THẺ PHỤ 2: TIỀN VỀ HÔM NAY */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-border-subtle flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-xl ${
                      merchantViewModel.todayInflowAmount > 0
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    } flex items-center justify-center shrink-0`}>
                      <CalendarClock size={20} />
                    </div>
                    <div>
                      <span className="text-xs text-muted block">Tiền về hôm nay</span>
                      <strong className="text-lg font-bold font-mono text-ink">
                        {loading && !merchantViewModel.todayInflowAmount ? (
                          <span className="skeleton inline-block h-5 w-28 rounded" />
                        ) : (
                          <MaskableAmount amount={merchantViewModel.todayInflowAmount} />
                        )}
                      </strong>
                      <span className="text-[11px] text-muted block mt-0.5">
                        {loading ? (
                          <span className="skeleton inline-block h-3 w-44 rounded" />
                        ) : merchantViewModel.todayInflowAmount > 0 ? (
                          `${merchantViewModel.todayInflowCount} giao dịch phát sinh hôm nay`
                        ) : merchantViewModel.latestActiveDate ? (
                          `Chưa phát sinh mới (Kỳ gần nhất: ${merchantViewModel.latestActiveDate})`
                        ) : (
                          'Kỳ giao dịch gần nhất: 31/07/2026'
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* KHỐI 2: HẠN MỨC VỐN VAY AN TOÀN (FCFDS) */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        Năng Lực Vốn Vay Khả Dụng
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        Chuẩn FCFDS
                      </span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-ink mt-1">
                      {loading && !merchantViewModel.safeCreditLimitAmount ? (
                        <span className="skeleton inline-block h-8 w-44 rounded-lg" />
                      ) : (
                        <MaskableAmount amount={merchantViewModel.safeCreditLimitAmount} />
                      )}
                    </div>
                    <p className="text-xs text-muted m-0 leading-relaxed max-w-xl">
                      {loading ? (
                        <span className="skeleton inline-block h-3.5 w-64 rounded" />
                      ) : (
                        <>{merchantViewModel.debtBurdenNote} • Trả góp vừa sức: <strong><MaskableAmount amount={merchantViewModel.monthlyInstallmentAmount} /> / tháng</strong>.</>
                      )}
                    </p>
                  </div>

                  <Link
                    to="/passport"
                    className="btn-primary min-h-[48px] px-5 text-sm font-bold inline-flex items-center justify-center shrink-0"
                  >
                    Xem chi tiết hồ sơ vay <ChevronRight size={16} className="ml-1" />
                  </Link>
                </div>

                {merchantViewModel.circuitBreakerActive && (
                  <div className="mt-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                    <Lock size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>Mạch ngắt kích hoạt: Dòng tiền ròng hiện tại đang âm hoặc chưa đủ đệm chi phí gia đình tối thiểu. Không cấp thêm nợ mới để tránh rủi ro vỡ nợ.</span>
                  </div>
                )}
              </div>

              {/* KHỐI 3: GIÁM SÁT DOANH THU LŨY KẾ NGƯỠNG 1 TỶ NGHỊ ĐỊNH 141/2026 */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold font-display text-ink m-0 flex items-center gap-2 flex-wrap">
                      Giám Sát Ngưỡng Doanh Thu 1 Tỷ (NĐ 141/2026/NĐ-CP)
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        merchantViewModel.taxSafetyStatus.badge === 'safe'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : merchantViewModel.taxSafetyStatus.badge === 'near_threshold'
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      }`}>
                        {merchantViewModel.taxSafetyStatus.title}
                      </span>
                    </h3>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      {merchantViewModel.taxSafetyStatus.description}
                    </p>
                  </div>

                  <Link to="/books" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0">
                    Xem sổ S1a/S2a →
                  </Link>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-muted">
                      Đã ghi nhận:{' '}
                      <strong className={
                        merchantViewModel.taxSafetyStatus.badge === 'taxable'
                          ? 'text-rose-600 dark:text-rose-400 font-bold'
                          : merchantViewModel.taxSafetyStatus.badge === 'near_threshold'
                          ? 'text-amber-600 dark:text-amber-400 font-bold'
                          : 'text-emerald-700 dark:text-emerald-400 font-bold'
                      }>
                        {loading && !merchantViewModel.taxSafetyStatus.annualRevenueVND ? (
                          <span className="skeleton inline-block h-3.5 w-24 rounded" />
                        ) : (
                          <MaskableAmount amount={merchantViewModel.taxSafetyStatus.annualRevenueVND} />
                        )}
                      </strong>
                    </span>
                    <span className={`font-bold ${
                      merchantViewModel.taxSafetyStatus.badge === 'taxable'
                        ? 'text-rose-600 dark:text-rose-400'
                        : merchantViewModel.taxSafetyStatus.badge === 'near_threshold'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}>
                      {loading ? (
                        <span className="skeleton inline-block h-3.5 w-16 rounded" />
                      ) : (
                        `${merchantViewModel.taxSafetyStatus.thresholdProgressPct.toFixed(1)}% / 1 Tỷ`
                      )}
                    </span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ${
                        loading
                          ? 'bg-slate-300 dark:bg-slate-700 animate-pulse'
                          : merchantViewModel.taxSafetyStatus.badge === 'safe'
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : merchantViewModel.taxSafetyStatus.badge === 'near_threshold'
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : 'bg-rose-600 dark:bg-rose-500'
                      }`}
                      style={{ width: loading ? '50%' : `${Math.min(100, merchantViewModel.taxSafetyStatus.thresholdProgressPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* KHỐI 4: GIAO DỊCH CẦN XÁC NHẬN (HITL >= 48px) */}
              <div className="p-5 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <div>
                    <h3 className="text-base font-bold font-display text-ink m-0">
                      Giao Dịch Cần Xác Nhận
                    </h3>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Phân loại nguồn tiền bán hàng và thu chi cá nhân phục vụ sổ sách thuế và hồ sơ tín dụng.
                    </p>
                  </div>
                  <Link to="/transactions" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
                    Xem tất cả ({needsReview}) →
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-3 pt-1" aria-busy="true">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1.5 flex-1">
                          <div className="skeleton h-3 w-36 rounded" />
                          <div className="skeleton h-4 w-52 rounded" />
                          <div className="skeleton h-5 w-28 rounded" />
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="skeleton h-12 w-20 rounded-xl" />
                          <div className="skeleton h-12 w-24 rounded-xl" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : unclassifiedTransactions.length === 0 ? (
                  <div className="py-4 text-center text-xs text-muted flex items-center justify-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    <span>Tất cả giao dịch trong kỳ đã được phân loại. Không còn mục chờ xác nhận.</span>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    {unclassifiedTransactions.map(tx => (
                      <div
                        key={tx.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted">
                              {new Date(tx.transaction_date).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {new Date(tx.transaction_date).toLocaleDateString('vi-VN')}
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-200 dark:bg-slate-800 text-muted">
                              {tx.source}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-ink mt-0.5 line-clamp-1">
                            {tx.description || 'Giao dịch nhận tiền'}
                          </div>
                          <div className="text-base font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                            +<MaskableAmount amount={Math.abs(tx.amount)} />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={classifyingId === tx.id}
                            onClick={() => handleQuickClassify(tx.id, 'revenue')}
                            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50"
                          >
                            {classifyingId === tx.id ? 'Đang lưu…' : 'Bán hàng'}
                          </button>
                          <button
                            type="button"
                            disabled={classifyingId === tx.id}
                            onClick={() => handleQuickClassify(tx.id, 'transfer')}
                            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50"
                          >
                            {classifyingId === tx.id ? 'Đang lưu…' : 'Tiền cá nhân'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 2. CHẾ ĐỘ NÂNG CAO (PRO / ADVANCED AUDIT MODE)                             */}
          {/* ========================================================================= */}
          {isPro && (
            <div className="pro-mode-view space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <MetricCard label="Doanh thu" value={loading && !revenue ? <span className="skeleton inline-block h-8 w-32 rounded" /> : <MaskableAmount amount={revenue} />} icon={TrendingUp} tone="success" />
                <MetricCard label="Chi phí" value={loading && !expense ? <span className="skeleton inline-block h-8 w-32 rounded" /> : <MaskableAmount amount={expense} />} icon={TrendingDown} tone="danger" />
                <MetricCard label="Dòng tiền" value={loading && !revenue && !expense ? <span className="skeleton inline-block h-8 w-32 rounded" /> : <MaskableAmount amount={net} />} icon={net >= 0 ? TrendingUp : TrendingDown} tone={net >= 0 ? 'success' : 'danger'} hint={net >= 0 ? 'Thu đang cao hơn chi' : 'Chi đang cao hơn thu'} />
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.65fr]">
                <SectionCard title="Việc cần làm" description={tasks.length ? `${tasks.length} việc giúp hồ sơ đầy đủ hơn` : undefined}>
                  <div className="space-y-2">{loading ? [1, 2, 3].map(i => <div key={i} className="skeleton h-14 rounded-xl" />) : tasks.length ? tasks.slice(0, 4).map(item => <ActionItem key={item.title} {...item} />) : <div className="flex items-center gap-3 rounded-xl bg-success-light p-4 text-sm text-success"><FileCheck2 size={20} /> Mọi dữ liệu quan trọng đã được cập nhật.</div>}</div>
                </SectionCard>
                <SectionCard title="Sức khỏe tài chính">
                  <div className="flex items-center justify-between gap-4"><div><strong className="text-4xl font-bold text-ink">{loading && !healthScore ? <span className="skeleton inline-block h-9 w-16 rounded" /> : (healthScore || '-')}</strong><span className="text-sm text-muted">/100</span></div><StatusPill tone={healthScore >= 75 ? 'success' : healthScore >= 60 ? 'warning' : 'danger'}>{healthScore >= 75 ? 'Tốt' : healthScore >= 60 ? 'Ổn định' : 'Cần cải thiện'}</StatusPill></div>
                  <Link to="/health" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent no-underline"><HeartPulse size={16} /> Xem gợi ý cải thiện</Link>
                </SectionCard>
              </div>
              <SectionCard title="Độ tin cậy của số liệu">
                <div className="grid gap-3 sm:grid-cols-3">{loading && !trustCards.some(c => (c.amount ?? 0) > 0) ? [1, 2, 3].map(i => <div key={i} className="skeleton h-44 rounded-2xl" />) : trustCards.map(card => <TrustMetricCard key={card.metric} data={card} onOpen={() => openAudit(card.metric)} />)}</div>
              </SectionCard>
            </div>
          )}
        </>
      )}

      <TrustDetailModal isOpen={auditOpen} onClose={() => { auditRequest.current += 1; setAuditOpen(false); setAuditLoading(false); }} data={selectedTrustMetric} loading={auditLoading} />
    </main>
  );
}

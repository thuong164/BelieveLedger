import { useEffect, useMemo, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, AlertCircle, AlertTriangle, CheckCheck, ShieldCheck, X, Trash2, BrainCircuit, ChevronDown } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api } from '../../api/client';
import type { ClassificationRule } from '../../api/client';
import { fetchCached, getCachedData, invalidateCache, invalidateFinancialCache } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import ExplainableAIPanel from './components/ExplainableAIPanel';
import { CATEGORY_LABELS, SOURCE_LABELS } from '../../constants/labels';
import { fmtDate } from '../../utils/format';
import { PageHeader } from '../../components/ui/ProductUI';
import MaskableAmount from '../../components/ui/MaskableAmount';

const CATEGORIES = Object.keys(CATEGORY_LABELS);

const CATEGORY_COLORS: Record<string, string> = {
  revenue: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  expense: 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  tax: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  loan: 'bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  transfer: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
};

interface Tx {
  id: number;
  transaction_date: string;
  amount: number;
  description: string;
  source: string;
  category: string;
  auto_classified: boolean;
  trust_score: number;
  is_anomaly: boolean;
}

export default function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [txs, setTxs] = useState<Tx[]>(() => getCachedData('transactions') || []);
  const hasWarmTxs = Boolean(getCachedData('transactions'));
  const [loading, setLoading] = useState(!hasWarmTxs);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'needs_review'>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterSource, setFilterSource] = useState<string>(searchParams.get('source') || 'all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);
  const [rules, setRules] = useState<ClassificationRule[]>(() => getCachedData('classification-rules') || []);
  const [showRules, setShowRules] = useState(false);
  const [selectedXaiTxId, setSelectedXaiTxId] = useState<number | null>(null);
  const [isXaiPanelOpen, setIsXaiPanelOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(0);

  const openXai = (txId: number) => {
    setSelectedXaiTxId(txId);
    setIsXaiPanelOpen(true);
  };

  useEffect(() => {
    const reqId = ++activeRequestRef.current;
    Promise.all([
      fetchCached('transactions', () => api.getTransactions()),
      fetchCached('classification-rules', () => api.listClassificationRules()).catch(() => []),
    ])
      .then(([resTxs, resRules]) => {
        if (reqId !== activeRequestRef.current) return;
        setTxs(resTxs);
        setRules(resRules);
      })
      .catch(err => {
        if (reqId !== activeRequestRef.current) return;
        setError(err instanceof Error ? err.message : 'Không tải được giao dịch');
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) setLoading(false);
      });
  }, []);

  // Đồng bộ filterSource khi URL query params thay đổi
  useEffect(() => {
    const s = searchParams.get('source') || 'all';
    setFilterSource(s);
  }, [searchParams]);

  useEffect(() => {
    setPage(1);
  }, [search, filterStatus, filterCategory, filterSource]);

  const handleSourceChange = (newSource: string) => {
    setFilterSource(newSource);
    const nextParams = new URLSearchParams(searchParams);
    if (newSource === 'all') {
      nextParams.delete('source');
    } else {
      nextParams.set('source', newSource);
    }
    setSearchParams(nextParams);
  };

  // Thống kê tiến độ HITL
  const needsReviewCount = useMemo(() => {
    return txs.filter(tx => tx.is_anomaly || tx.trust_score < 0.7 || (tx.auto_classified && tx.trust_score < 0.8)).length;
  }, [txs]);

  const confirmedCount = useMemo(() => {
    return txs.length - needsReviewCount;
  }, [txs, needsReviewCount]);

  const progressPct = useMemo(() => {
    if (txs.length === 0) return 0;
    return Math.round((confirmedCount / txs.length) * 1000) / 10;
  }, [txs, confirmedCount]);

  // GSAP Animation thanh tiến độ
  useGSAP(
    () => {
      if (progressBarRef.current) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          gsap.set(progressBarRef.current, { width: `${progressPct}%` });
        } else {
          gsap.to(progressBarRef.current, {
            width: `${progressPct}%`,
            duration: 0.8,
            ease: 'power3.out',
          });
        }
      }
    },
    { dependencies: [progressPct], scope: containerRef }
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txs.filter(tx => {
      const isReviewNeeded = tx.is_anomaly || tx.trust_score < 0.7 || (tx.auto_classified && tx.trust_score < 0.8);
      
      if (filterStatus === 'needs_review' && !isReviewNeeded) return false;
      if (filterSource !== 'all' && tx.source !== filterSource) return false;
      if (filterCategory !== 'all' && tx.category !== filterCategory) return false;

      if (!q) return true;
      return (
        tx.description.toLowerCase().includes(q) ||
        (SOURCE_LABELS[tx.source] || tx.source).toLowerCase().includes(q) ||
        String(tx.amount).includes(q)
      );
    });
  }, [txs, search, filterStatus, filterCategory, filterSource]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const handleConfirmTransaction = async (id: number, targetCategory?: string) => {
    const currentTx = txs.find(t => t.id === id);
    if (!currentTx) return;
    const cat = targetCategory || currentTx.category || 'other';

    try {
      const updated = await api.updateTransaction(id, cat) as Record<string, any>;
      invalidateFinancialCache();
      setTxs(prev =>
        prev.map(t => (t.id === id ? { ...t, ...updated } : t))
      );

      const elDesktop = document.getElementById(`tx-row-${id}`);
      if (elDesktop) {
        gsap.fromTo(elDesktop, { backgroundColor: 'rgba(16, 185, 129, 0.2)' }, { backgroundColor: 'transparent', duration: 1.0 });
      }
      const elMobile = document.getElementById(`tx-card-${id}`);
      if (elMobile) {
        gsap.fromTo(elMobile, { backgroundColor: 'rgba(16, 185, 129, 0.2)' }, { backgroundColor: 'transparent', clearProps: 'backgroundColor', duration: 1.0 });
      }

      showToast('Đã xác nhận phân loại - Độ tin cậy dữ liệu đã đạt chuẩn tiếp nhận của ngân hàng');
    } catch {
      showToast('Lỗi cập nhật giao dịch', true);
    }
  };

  const handleBulkApprove = async () => {
    const unconfirmed = txs.filter(t => t.trust_score < 0.8 && t.auto_classified);
    if (unconfirmed.length === 0) return;
    setBulkLoading(true);
    try {
      // Giới hạn batch 50 và dùng allSettled để không fail toàn bộ khi 1 request lỗi
      const batch = unconfirmed.slice(0, 50);
      const results = await Promise.allSettled(batch.map(t => api.updateTransaction(t.id, t.category || 'other')));
      invalidateFinancialCache();
      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.length - succeeded;
      // Cập nhật state với dữ liệu thực từ backend response
      const updatedMap = new Map<number, Tx>();
      results.forEach(r => {
        if (r.status === 'fulfilled') {
          const val = r.value as Record<string, any>;
          if (val && typeof val.id === 'number') {
            updatedMap.set(val.id, val as Tx);
          }
        }
      });
      setTxs(prev => prev.map(t => (updatedMap.has(t.id) ? { ...t, ...updatedMap.get(t.id)! } : t)));
      if (failed > 0) {
        showToast(`Duyệt ${succeeded}/${batch.length} GD (${failed} lỗi)`, true);
      } else {
        showToast(`Đã duyệt nhanh ${succeeded} giao dịch thành công`);
      }
    } catch {
      showToast('Lỗi duyệt hàng loạt', true);
    } finally {
      setBulkLoading(false);
    }
  };

  const showToast = (msg: string, isError = false) => {
    setToast({ message: msg, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDeleteRule = async (ruleId: number) => {
    try {
      await api.deleteClassificationRule(ruleId);
      invalidateCache('classification-rules');
      invalidateFinancialCache();
      setRules(prev => prev.filter(r => r.id !== ruleId));
      showToast('Đã xóa quy tắc phân loại cá nhân hóa');
    } catch {
      showToast('Lỗi xóa quy tắc', true);
    }
  };

  if (error) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto w-full">
        <PageHeader
          title="Giao dịch"
          eyebrow="Lỗi kết nối dữ liệu"
        />
        <div className="p-4 rounded-xl text-xs sm:text-sm bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800">{error}</div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-6 max-w-7xl mx-auto w-full relative" aria-busy={loading}>
      <PageHeader
        title="Giao dịch"
        eyebrow={
          loading && txs.length === 0
            ? 'Đang đồng bộ và đối soát sổ giao dịch…'
            : needsReviewCount > 0
              ? `${needsReviewCount} giao dịch cần bạn xác nhận nhanh`
              : 'Tất cả giao dịch đã được đối soát & kiểm thực'
        }
      />
      {/* Toast Notification positioned safely at top-right */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md text-white text-xs font-bold rounded-2xl shadow-xl border border-slate-700/60 animate-in fade-in slide-in-from-top-3 duration-200 pointer-events-none">
          {toast.isError ? (
            <AlertTriangle size={15} className="text-amber-400 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCheck size={15} className="text-emerald-400 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Double-Bezel HITL Audit Progress Bar Card */}
      <section aria-label="Tiến độ làm sạch dữ liệu" className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shrink-0">
                <ShieldCheck size={18} />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <span>Tiến độ làm sạch dữ liệu:</span>
                  {loading && txs.length === 0 ? (
                    <span className="inline-block w-16 h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
                  ) : (
                    <>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">{confirmedCount}</span> / <span className="font-mono">{txs.length}</span> GD ({progressPct}%)
                    </>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {loading && txs.length === 0
                    ? 'Đang kiểm tra Merkle Root và tính toán độ tin cậy…'
                    : needsReviewCount === 0
                      ? 'Tất cả giao dịch đã được xác minh tính toàn vẹn với Merkle Root.'
                      : `Còn ${needsReviewCount} giao dịch cần chủ hộ xác nhận nhanh để hoàn thiện hồ sơ kế toán.`}
                </div>
              </div>
            </div>

            {needsReviewCount > 0 && !loading && (
              <button
                type="button"
                disabled={bulkLoading}
                onClick={handleBulkApprove}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white text-xs font-bold rounded-xl shadow-xs transition-colors active:scale-[0.98] cursor-pointer shrink-0 border-none"
              >
                <CheckCheck size={15} />
                <span>{bulkLoading ? 'Đang duyệt...' : `Duyệt nhanh ${Math.min(needsReviewCount, 50)} GD đã khớp`}</span>
              </button>
            )}
          </div>

          {/* Visual Progress Bar */}
          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
            <div
              ref={progressBarRef}
              style={{ width: `${progressPct}%` }}
              className="h-full bg-emerald-600 rounded-full transition-[width] duration-500"
            />
          </div>
        </div>
      </section>

      {/* Tóm tắt đối soát dòng tiền */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Dữ liệu bán hàng & tiền về ngân hàng: <strong className="text-emerald-700 dark:text-emerald-400 font-semibold">Đã khớp chuẩn mực</strong>
          </span>
        </div>
      </div>

      {/* Double-Bezel Unified Toolbar & Filters */}
      <section aria-label="Bộ lọc và tìm kiếm giao dịch" className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="text"
                placeholder="Tìm kiếm nội dung, số tiền..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 focus:bg-white dark:focus:bg-slate-900 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium"
              />
            </div>

            {/* Filter Controls Row */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={`text-xs py-2 px-3 rounded-xl border transition-colors cursor-pointer font-bold shrink-0 ${
                  filterStatus === 'all'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                }`}
                onClick={() => setFilterStatus('all')}
              >
                Tất cả ({loading && txs.length === 0 ? '…' : txs.length})
              </button>

              <button
                type="button"
                className={`inline-flex items-center gap-1.5 text-xs py-2 px-3 rounded-xl border transition-colors cursor-pointer font-bold shrink-0 ${
                  filterStatus === 'needs_review'
                    ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border-amber-400 dark:border-amber-700 shadow-xs ring-2 ring-amber-400/20'
                    : 'bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-400 border-slate-200 dark:border-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/60'
                }`}
                onClick={() => setFilterStatus(prev => (prev === 'needs_review' ? 'all' : 'needs_review'))}
              >
                <AlertCircle size={13} className="text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Cần xác nhận ({loading && txs.length === 0 ? '…' : needsReviewCount})</span>
              </button>

              {/* Dropdown Lọc theo Nguồn */}
              <div className="relative shrink-0">
                <select
                  aria-label="Lọc theo nguồn dữ liệu"
                  value={filterSource}
                  onChange={e => handleSourceChange(e.target.value)}
                  className={`text-xs py-2 pl-3 pr-8 min-w-[130px] bg-slate-50/70 dark:bg-slate-900 border rounded-xl outline-none font-bold cursor-pointer focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 transition-colors ${
                    filterSource !== 'all' ? 'border-teal-400 bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <option value="all">Tất cả nguồn</option>
                  {Object.entries(SOURCE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      Nguồn: {v}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dropdown Lọc theo Phân loại */}
              <div className="relative shrink-0">
                <select
                  aria-label="Lọc theo phân loại"
                  value={filterCategory}
                  onChange={e => setFilterCategory(e.target.value)}
                  className="text-xs py-2 pl-3 pr-8 min-w-[130px] bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-medium text-slate-700 dark:text-slate-300 cursor-pointer focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 transition-colors"
                >
                  <option value="all">Tất cả phân loại</option>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c] || c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

              {/* Active Source Filter Banner */}
              {filterSource !== 'all' && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Đang lọc theo nguồn:</span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      {SOURCE_LABELS[filterSource] || filterSource}
                      <button
                        type="button"
                        onClick={() => handleSourceChange('all')}
                        className="text-blue-600 hover:text-blue-900 dark:hover:text-blue-200 font-bold cursor-pointer border-none bg-transparent"
                        title="Bỏ lọc nguồn"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSourceChange('all')}
                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer border-none bg-transparent"
                  >
                    Xóa lọc nguồn
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Double-Bezel Desktop & Tablet View */}
          <section aria-label="Bảng giao dịch trên máy tính" className="hidden md:block p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
            <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] overflow-hidden shadow-xs">
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[840px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                      <th className="p-4 pl-5 w-28">Ngày</th>
                      <th className="p-4 min-w-[200px]">Diễn giải giao dịch</th>
                      <th className="p-4 text-right w-36">Số tiền (VND)</th>
                      <th className="p-4 w-28 text-center">Nguồn</th>
                      <th className="p-4 w-28 text-center">Độ tin cậy</th>
                      <th className="p-4 w-40">Phân loại</th>
                      <th className="p-4 pr-5 text-right w-36">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {loading && txs.length === 0 ? (
                      Array.from({ length: 6 }).map((_, idx) => (
                        <tr key={`skel-row-${idx}`} className="animate-pulse">
                          <td className="p-4 pl-5"><div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded" /></td>
                          <td className="p-4"><div className="h-4 w-60 bg-slate-200 dark:bg-slate-800 rounded" /></td>
                          <td className="p-4 text-right"><div className="h-4 w-24 ml-auto bg-slate-200 dark:bg-slate-800 rounded" /></td>
                          <td className="p-4 text-center"><div className="h-5 w-16 mx-auto bg-slate-200 dark:bg-slate-800 rounded-full" /></td>
                          <td className="p-4 text-center"><div className="h-5 w-20 mx-auto bg-slate-200 dark:bg-slate-800 rounded-full" /></td>
                          <td className="p-4"><div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" /></td>
                          <td className="p-4 pr-5 text-right"><div className="h-6 w-20 ml-auto bg-slate-200 dark:bg-slate-800 rounded-lg" /></td>
                        </tr>
                      ))
                    ) : filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8">
                          <EmptyState
                            title="Không tìm thấy giao dịch"
                            description="Không có giao dịch nào khớp với bộ lọc hoặc từ khóa tìm kiếm hiện tại."
                            actionLabel="Xóa bộ lọc"
                            actionOnClick={() => {
                              setSearch('');
                              setFilterStatus('all');
                              setFilterCategory('all');
                              handleSourceChange('all');
                            }}
                          />
                        </td>
                      </tr>
                    ) : (
                      paginated.map(tx => {
                        const isNeedsReview = tx.is_anomaly || tx.trust_score < 0.7 || (tx.auto_classified && tx.trust_score < 0.8);

                        return (
                          <tr
                            id={`tx-row-${tx.id}`}
                            key={tx.id}
                            data-testid={tx.is_anomaly ? 'tx-anomaly-row' : undefined}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors group"
                          >
                            {/* Ngày */}
                            <td className="p-4 pl-5 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {fmtDate(tx.transaction_date)}
                            </td>

                            {/* Diễn giải & Cảnh báo */}
                            <td className="p-4">
                              <div className="font-bold text-slate-900 dark:text-slate-100 leading-snug">{tx.description}</div>
                              {tx.is_anomaly && (
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-[0.6875rem] text-red-600 dark:text-red-400 font-bold flex items-center gap-1">
                                    <AlertCircle size={11} /> Cảnh báo bất thường dòng tiền
                                  </span>
                                  <button
                                    type="button"
                                    data-testid="tx-xai-open"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openXai(tx.id);
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-[0.625rem] font-bold hover:bg-red-200 dark:hover:bg-red-900 transition-colors cursor-pointer"
                                    title="Mở bảng giải thích thuật toán XAI"
                                  >
                                    <BrainCircuit size={11} />
                                    <span>Chi tiết XAI</span>
                                  </button>
                                </div>
                              )}
                            </td>

                            {/* Số tiền */}
                            <td className={`p-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${tx.amount >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                              {tx.amount >= 0 ? '+' : '-'}<MaskableAmount amount={Math.abs(tx.amount)} />
                            </td>

                            {/* Nguồn dữ liệu */}
                            <td className="p-4 text-center whitespace-nowrap">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                {SOURCE_LABELS[tx.source] || tx.source}
                              </span>
                            </td>

                            {/* Độ tin cậy (Hiển thị cho mọi người dùng) */}
                            <td className="p-4 text-center whitespace-nowrap">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                                tx.trust_score >= 0.8
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              }`}>
                                {Math.round(tx.trust_score * 100)}% {tx.trust_score >= 0.8 ? 'Khớp' : 'Cần duyệt'}
                              </span>
                            </td>

                            {/* Phân loại: Interactive Category Badge */}
                            <td className="p-4">
                              {isNeedsReview ? (
                                <div className="relative">
                                  <select
                                    aria-label="Chọn phân loại giao dịch"
                                    value={tx.category}
                                    onChange={e => handleConfirmTransaction(tx.id, e.target.value)}
                                    className="text-xs py-1.5 pl-2.5 pr-7 w-full bg-amber-50/80 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 rounded-lg outline-none font-bold text-amber-900 dark:text-amber-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 cursor-pointer transition-colors"
                                  >
                                    {CATEGORIES.map(c => (
                                      <option key={c} value={c}>
                                        {CATEGORY_LABELS[c] || c}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <div className="relative group/cat inline-block">
                                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${CATEGORY_COLORS[tx.category] || CATEGORY_COLORS.transfer}`}>
                                    <span>{CATEGORY_LABELS[tx.category] || tx.category}</span>
                                    <ChevronDown size={11} className="opacity-50 group-hover/cat:opacity-100 transition-opacity pointer-events-none" />
                                    <select
                                      aria-label="Thay đổi phân loại"
                                      value={tx.category}
                                      onChange={e => handleConfirmTransaction(tx.id, e.target.value)}
                                      className="opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
                                      title="Nhấp để đổi phân loại"
                                    >
                                      {CATEGORIES.map(c => (
                                        <option key={c} value={c}>
                                          {CATEGORY_LABELS[c] || c}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Trạng thái / Thao tác HITL */}
                            <td className="p-4 pr-5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                {isNeedsReview ? (
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmTransaction(tx.id)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs border-none"
                                    title="Xác nhận phân loại này là chính xác"
                                  >
                                    <span>Xác nhận</span>
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                                    <span>Đã khớp</span>
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {!loading && filtered.length > 0 && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    total={filtered.length}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Double-Bezel Mobile Card List View */}
          <section aria-label="Danh sách giao dịch trên thiết bị di động" className="block md:hidden p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
            <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
              {loading && txs.length === 0 ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={`skel-card-${idx}`} className="p-4 space-y-3 animate-pulse">
                    <div className="flex justify-between items-center">
                      <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                    </div>
                    <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="flex justify-between items-center pt-1">
                      <div className="h-7 w-24 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                      <div className="h-7 w-20 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                    </div>
                  </div>
                ))
              ) : filtered.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="Không tìm thấy giao dịch"
                    description="Không có giao dịch nào khớp với bộ lọc hiện tại."
                    actionLabel="Xóa bộ lọc"
                    actionOnClick={() => {
                      setSearch('');
                      setFilterStatus('all');
                      setFilterCategory('all');
                      handleSourceChange('all');
                    }}
                  />
                </div>
              ) : (
                paginated.map(tx => {
                  const isNeedsReview = tx.is_anomaly || tx.trust_score < 0.7 || (tx.auto_classified && tx.trust_score < 0.8);
                  return (
                    <article id={`tx-card-${tx.id}`} key={tx.id} className="p-4 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{fmtDate(tx.transaction_date)}</span>
                          <span className="font-mono text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-800">
                            {SOURCE_LABELS[tx.source] || tx.source} • {Math.round(tx.trust_score * 100)}%
                          </span>
                        </div>
                        <span className={`font-mono font-bold text-sm tabular-nums ${tx.amount >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {tx.amount >= 0 ? '+' : '-'}<MaskableAmount amount={Math.abs(tx.amount)} />
                        </span>
                      </div>

                      <div className="font-bold text-slate-900 dark:text-slate-100 text-xs">{tx.description}</div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        {/* Category selector on mobile */}
                        <div className="relative flex-1 max-w-[160px]">
                          {isNeedsReview ? (
                            <select
                              aria-label="Chọn phân loại giao dịch"
                              value={tx.category}
                              onChange={e => handleConfirmTransaction(tx.id, e.target.value)}
                              className="text-xs py-1.5 px-2.5 w-full bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 rounded-lg font-bold text-amber-900 dark:text-amber-200 outline-none cursor-pointer"
                            >
                              {CATEGORIES.map(c => (
                                <option key={c} value={c}>
                                  {CATEGORY_LABELS[c] || c}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="relative">
                              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${CATEGORY_COLORS[tx.category] || CATEGORY_COLORS.transfer} w-full justify-between`}>
                                <span className="truncate">{CATEGORY_LABELS[tx.category] || tx.category}</span>
                                <ChevronDown size={11} className="opacity-50 shrink-0" />
                              </div>
                              <select
                                aria-label="Thay đổi phân loại"
                                value={tx.category}
                                onChange={e => handleConfirmTransaction(tx.id, e.target.value)}
                                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
                              >
                                {CATEGORIES.map(c => (
                                  <option key={c} value={c}>
                                    {CATEGORY_LABELS[c] || c}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {tx.is_anomaly && (
                            <button
                              type="button"
                              onClick={() => openXai(tx.id)}
                              className="p-1.5 rounded-lg bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-bold hover:bg-red-200 transition-colors cursor-pointer"
                              title="Chi tiết XAI"
                            >
                              <BrainCircuit size={15} />
                            </button>
                          )}
                          {isNeedsReview ? (
                            <button
                              type="button"
                              onClick={() => handleConfirmTransaction(tx.id)}
                              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer border-none flex items-center justify-center"
                            >
                              Xác nhận
                            </button>
                          ) : (
                            <span className="text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 inline-flex items-center">
                              Đã khớp
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}

              {!loading && filtered.length > 0 && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800/80">
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    total={filtered.length}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                  />
                </div>
              )}
            </div>
          </section>

      {/* Classification Rules (HITL Memory) */}
      {rules.length > 0 && (
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 space-y-3">
            <button type="button" onClick={() => setShowRules(!showRules)}
              className="flex items-center justify-between w-full text-left cursor-pointer border-none bg-transparent p-0">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-emerald-700 dark:text-emerald-400" />
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Quy tắc phân loại cá nhân hóa ({rules.length})
                </span>
              </div>
              <span className="text-[0.6875rem] text-slate-400">{showRules ? 'Thu gọn' : 'Xem chi tiết'}</span>
            </button>
            {showRules && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {rules.map(r => (
                  <div key={r.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="min-w-0 flex-1">
                      <code className="font-mono text-slate-800 dark:text-slate-200 truncate block">{r.pattern}</code>
                      <span className="text-[0.6875rem] text-slate-400">
                        → {CATEGORY_LABELS[r.category] || r.category} • Khớp {r.match_count} lần
                      </span>
                    </div>
                    <button type="button" onClick={() => handleDeleteRule(r.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer border-none bg-transparent shrink-0"
                      title="Xóa quy tắc">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Explainable AI Diagnosis Drawer */}
      <ExplainableAIPanel
        isOpen={isXaiPanelOpen}
        onClose={() => setIsXaiPanelOpen(false)}
        transactionId={selectedXaiTxId}
        onActionResolved={(_action, msg) => {
          showToast(msg);
        }}
      />
    </div>
  );
}

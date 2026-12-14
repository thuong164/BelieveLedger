import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Download, ReceiptText, AlertTriangle, ShieldCheck, FileSpreadsheet } from 'lucide-react';
import { api, type S1aExportData, type S2aExportData } from '../../api/client';
import { fetchCached, getCachedData } from '../../api/queryCache';
import { EmptyPanel, MetricCard, PageHeader, SectionCard } from '../../components/ui/ProductUI';
import { MaskableAmount } from '../../components/ui/MaskableAmount';
import { IndustryGroupModal } from './components/IndustryGroupModal';
import { ErrorBoundary } from '../../components/ui/ErrorBoundary';
import { fmtVND } from '../../utils/format';
import { LEGAL_REFS } from '../../constants/legal';

const TAX_THRESHOLD = LEGAL_REFS.TAX_THRESHOLD_1B_VND;
const NEAR_THRESHOLD = LEGAL_REFS.TAX_THRESHOLD_NEAR_VND;

export default function BooksTaxPage() {
  const [s1a, setS1a] = useState<S1aExportData | null>(() => getCachedData('s1a') || null);
  const [s2a, setS2a] = useState<S2aExportData | null>(() => getCachedData('s2a') || null);
  const hasWarm = Boolean(getCachedData('s1a') || getCachedData('s2a'));
  const [loading, setLoading] = useState(!hasWarm);
  const [showIndustryModal, setShowIndustryModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const activeRequestRef = useRef(0);

  useEffect(() => {
    const reqId = ++activeRequestRef.current;
    if (!hasWarm) setLoading(true);
    Promise.all([
      fetchCached('s1a', () => api.exportS1a('2026').catch(() => null)),
      fetchCached('s2a', () => api.exportS2a('2026').catch(() => null)),
    ])
      .then(([book, tax]) => {
        if (reqId !== activeRequestRef.current) return;
        setS1a(book);
        setS2a(tax);
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) setLoading(false);
      });
  }, [hasWarm]);

  const annualRevenue = Number(s1a?.annual_revenue ?? s2a?.total_revenue ?? 0);
  const estimatedTax = Number(s2a?.estimated_tax?.total_tax || 0);
  const isTaxable = annualRevenue >= TAX_THRESHOLD;
  const isNearThreshold = annualRevenue >= NEAR_THRESHOLD && annualRevenue < TAX_THRESHOLD;
  const applicableForm = isTaxable ? s2a?.form || 'S2a-HKD' : 'S1a-HKD';
  const progressPct = Math.min(100, Math.round((annualRevenue / TAX_THRESHOLD) * 100));
  const remainingAmount = Math.max(0, TAX_THRESHOLD - annualRevenue);

  const downloadJson = (payload: unknown, name: string) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleExportClick = () => {
    if (applicableForm === 'S2a-HKD') {
      setShowIndustryModal(true);
    } else {
      downloadJson(s1a, 'So-Doanh-Thu-S1a-HKD-2026.json');
    }
  };

  const handleConfirmIndustryGroup = async (groupKey: string) => {
    setExporting(true);
    try {
      // Xuất S2a với industry_group chuẩn xác theo Thông tư 152/2025/TT-BTC
      const data = await api.exportS2a('2026', groupKey);
      downloadJson(data, `So-Doanh-Thu-Thue-S2a-HKD-2026-${groupKey}.json`);
      setShowIndustryModal(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Xuất sổ S2a-HKD thất bại. Vui lòng kiểm tra lại thông tin nhóm ngành.';
      alert(msg);
    } finally {
      setExporting(false);
    }
  };

  return (
    <ErrorBoundary fallbackTitle="Không thể tải trang Sổ & Thuế">
      <main className="mx-auto w-full max-w-6xl space-y-6 pb-8">
        <PageHeader
          title="Sổ Sách Kế Toán & Giám Sát Thuế"
          eyebrow={loading ? 'Đang tổng hợp dữ liệu sổ sách kế toán thuế...' : `${LEGAL_REFS.TAX_THRESHOLD_1B} & ${LEGAL_REFS.TAX_ACCOUNTING} • Kỳ đánh giá: Cả năm 2026`}
          action={
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Niên độ tính thuế: 2026
              </span>
              <button
                type="button"
                className="btn-primary min-h-[48px] px-5 text-sm font-bold flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={handleExportClick}
                disabled={loading || (!s1a && !s2a)}
              >
                <Download size={18} />
                <span>Xuất Sổ {applicableForm}</span>
              </button>
            </div>
          }
        />

        {loading ? (
          <div className="space-y-6" aria-busy="true">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="p-5 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                  <div className="skeleton h-4 w-32 rounded" />
                  <div className="skeleton h-8 w-40 rounded" />
                  <div className="skeleton h-3 w-48 rounded" />
                </div>
              ))}
            </div>
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="skeleton h-5 w-64 rounded" />
              <div className="skeleton h-3 w-full rounded-full" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 skeleton h-40" />
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 skeleton h-40" />
            </div>
          </div>
        ) : !s1a && !s2a ? (
          <EmptyPanel
            title="Chưa thể lập sổ kế toán"
            description="Vui lòng kết nối dữ liệu bán hàng hoặc hóa đơn điện tử để hệ thống tự động lập sổ kế toán thuế theo quy định."
            action={
              <Link to="/upload" className="btn-primary min-h-[48px]">
                Kết nối dữ liệu bán hàng
              </Link>
            }
          />
        ) : (
          <>
            {/* Cảnh báo HĐĐT máy tính tiền khi tiệm cận hoặc vượt ngưỡng 1 tỷ */}
            {(isNearThreshold || isTaxable) && (
              <aside
                role="alert"
                aria-live="polite"
                className={`p-4.5 rounded-2xl border flex items-start gap-3.5 ${
                  isTaxable
                    ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                    : 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                }`}
              >
            <AlertTriangle
              size={22}
              className={`shrink-0 mt-0.5 ${isTaxable ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}
            />
            <div className="text-xs sm:text-sm leading-relaxed">
              <strong className="font-bold">
                {isTaxable
                  ? 'Bắt buộc áp dụng Hóa đơn điện tử máy tính tiền & Sổ S2a-HKD'
                  : 'Cảnh báo: Doanh thu tiệm cận 80% ngưỡng chịu thuế (800 triệu)'}
                :
              </strong>{' '}
              {isTaxable
                ? `Doanh thu năm 2026 đã vượt 01 tỷ đồng theo ${LEGAL_REFS.DECREE_141_2026}. Cơ sở kinh doanh thuộc diện áp dụng HĐĐT khởi tạo từ máy tính tiền có kết nối dữ liệu với cơ quan thuế và lập ${LEGAL_REFS.FORM_S2A} (nộp thuế theo % doanh thu).`
                : 'Cơ sở kinh doanh đã đạt trên 80% ngưỡng miễn thuế 1 tỷ đồng. Hãy chuẩn bị phương án kết nối giải pháp HĐĐT máy tính tiền để bảo đảm tuân thủ quy định khi phát sinh doanh thu vượt ngưỡng.'}
            </div>
          </aside>
        )}

        {/* 3 Metric Cards */}
        <section aria-label="Chỉ số kế toán và thuế then chốt" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            label="Doanh thu lũy kế 2026"
            value={<MaskableAmount value={annualRevenue} />}
            icon={BookOpen}
            tone="info"
            hint={isTaxable ? 'Đã vượt ngưỡng 1 tỷ đồng' : `Còn ${remainingAmount.toLocaleString('vi-VN')} đ trước ngưỡng`}
          />
          <MetricCard
            label="Chế độ kế toán áp dụng"
            value={applicableForm}
            hint={isTaxable ? `Sổ tính thuế theo % (${LEGAL_REFS.SHORT.CIRCULAR_152_MICRO})` : `Sổ doanh thu miễn thuế (${LEGAL_REFS.SHORT.CIRCULAR_152_MICRO})`}
            icon={ReceiptText}
          />
          <MetricCard
            label="Thuế GTGT & TNCN dự kiến"
            value={<MaskableAmount value={estimatedTax} />}
            hint={isTaxable ? 'Tính theo tỷ lệ % nhóm ngành' : 'Được miễn 100% thuế'}
            tone={isTaxable ? 'warning' : 'success'}
          />
        </section>

        {/* Section: Giám sát ngưỡng 1 tỷ NĐ 141/2026 */}
        <SectionCard title={`Giám Sát Ngưỡng Doanh Thu 1 Tỷ Đồng (${LEGAL_REFS.TAX_THRESHOLD_1B})`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-ink">
                Hạn mức miễn thuế theo quy định: {fmtVND(LEGAL_REFS.TAX_THRESHOLD_1B_VND)}/năm
              </p>
              <p className="mt-1 text-xs text-muted">
                Áp dụng cơ chế tự kê khai theo doanh thu thực tế (đã xóa bỏ thuế khoán theo {LEGAL_REFS.TAX_ACCOUNTING})
              </p>
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                isTaxable
                  ? 'badge-outdoor-danger'
                  : isNearThreshold
                  ? 'badge-outdoor-warning'
                  : 'badge-outdoor-safe'
              }`}
            >
              {isTaxable
                ? 'ĐÃ VƯỢT NGƯỠNG (Nộp theo %)'
                : isNearThreshold
                ? 'CẢNH BÁO TIỆM CẬN (80%)'
                : 'TRONG HẠN MỨC MIỄN THUẾ'}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex justify-between text-xs font-semibold text-ink-secondary mb-1.5">
              <span>Tiến trình tích lũy: {Math.round((annualRevenue / TAX_THRESHOLD) * 100)}%</span>
              <span className={`font-mono ${
                isTaxable
                  ? 'text-rose-600 dark:text-rose-400 font-bold'
                  : isNearThreshold
                  ? 'text-amber-600 dark:text-amber-400 font-bold'
                  : 'text-emerald-700 dark:text-emerald-400 font-bold'
              }`}>
                {Math.round(annualRevenue).toLocaleString('vi-VN')} đ / 1.000.000.000 đ
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-[width] duration-500 ${
                  isTaxable ? 'bg-rose-500 dark:bg-rose-600' : isNearThreshold ? 'bg-amber-500 dark:bg-amber-400' : 'bg-emerald-600 dark:bg-emerald-500'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </SectionCard>

        {/* Section: Biểu mẫu sổ kế toán theo Thông tư 152/2025/TT-BTC */}
        <SectionCard
          title={`Biểu Mẫu Sổ Kế Toán (${LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR})`}
          description="Lựa chọn biểu mẫu phù hợp để xem bảng kê chi tiết và in ấn lưu trữ hồ sơ theo luật định"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              to="/s1a"
              className={`rounded-2xl border p-5 no-underline transition-colors flex items-start gap-4 ${
                applicableForm === 'S1a-HKD'
                  ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-sm'
                  : 'border-border bg-surface hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 shrink-0">
                <FileSpreadsheet size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  {applicableForm === 'S1a-HKD' ? 'Biểu Mẫu Đang Áp Dụng' : 'Biểu Mẫu Tham Khảo'}
                </span>
                <strong className="mt-1 block text-base font-bold text-ink">
                  Sổ Doanh Thu Bán Hàng (S1a-HKD)
                </strong>
                <span className="mt-1 block text-xs text-ink-secondary leading-relaxed">
                  Dành cho hộ kinh doanh có doanh thu dưới 1 tỷ đồng/năm. Không chịu thuế GTGT & TNCN, theo dõi chi tiết doanh thu theo từng kỳ kê khai.
                </span>
              </div>
            </Link>

            <Link
              to="/s2a"
              className={`rounded-2xl border p-5 no-underline transition-colors flex items-start gap-4 ${
                applicableForm === 'S2a-HKD'
                  ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-sm'
                  : 'border-border bg-surface hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="p-3 rounded-xl bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 shrink-0">
                <ShieldCheck size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs font-bold text-blue-800 dark:text-blue-300">
                  {applicableForm === 'S2a-HKD' ? 'Biểu Mẫu Bắt Buộc' : 'Biểu Mẫu Doanh Thu > 1 Tỷ'}
                </span>
                <strong className="mt-1 block text-base font-bold text-ink">
                  Sổ Chi Tiết Doanh Thu & Thuế (S2a-HKD)
                </strong>
                <span className="mt-1 block text-xs text-ink-secondary leading-relaxed">
                  Dành cho hộ có doanh thu vượt 1 tỷ đồng/năm. Tự động tính thuế GTGT và thuế TNCN theo tỷ lệ % doanh thu tương ứng 4 nhóm ngành kinh doanh.
                </span>
              </div>
            </Link>
          </div>
        </SectionCard>
        </>
      )}

        {/* Modal chọn nhóm ngành khi xuất S2a */}
        <IndustryGroupModal
          isOpen={showIndustryModal}
          onClose={() => setShowIndustryModal(false)}
          onConfirm={handleConfirmIndustryGroup}
          isProcessing={exporting}
        />
      </main>
    </ErrorBoundary>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload as UploadIcon,
  FileSpreadsheet,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Landmark,
  Store,
  ShoppingBag,
  FileCode,
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api, type UploadPreviewResult } from '../../api/client';
import { fetchCached, invalidateFinancialCache } from '../../api/queryCache';
import { SOURCE_LABELS, STATUS_LABELS } from '../../constants/labels';
import { fmtDate } from '../../utils/format';
import { PageHeader } from '../../components/ui/ProductUI';

interface UploadSource {
  key: string;
  label: string;
  desc: string;
  tierBadge: string;
  badgeColor: string;
  icon: typeof Landmark;
  iconColor: string;
  iconBg: string;
  formatPills: Array<{ label: string; highlight?: boolean }>;
}

const SOURCES: UploadSource[] = [
  {
    key: 'bank_statement',
    label: 'Sao kê ngân hàng',
    desc: 'Tệp sao kê giao dịch từ tài khoản thanh toán kinh doanh',
    tierBadge: 'Cấp 2 (iBanking)',
    badgeColor: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    icon: Landmark,
    iconColor: 'text-blue-600 dark:text-blue-400',
    iconBg: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200/80 dark:border-blue-800/80',
    formatPills: [{ label: 'CSV' }, { label: 'XLSX' }, { label: 'Sao kê số' }],
  },
  {
    key: 'invoice',
    label: 'Hóa đơn điện tử',
    desc: 'Hóa đơn có mã CQT hoặc bảng kê GTGT đầu ra / đầu vào',
    tierBadge: 'Cấp 1B • Ưu tiên XML CQT',
    badgeColor: 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 ring-1 ring-indigo-500/20',
    icon: FileCode,
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200/80 dark:border-indigo-800/80',
    formatPills: [{ label: 'XML CQT (Tier 1B)', highlight: true }, { label: 'CSV' }, { label: 'XLSX' }],
  },
  {
    key: 'pos',
    label: 'POS / Bán hàng',
    desc: 'Báo cáo doanh thu phần mềm quản lý bán lẻ, nhà hàng',
    tierBadge: 'Cấp 2 (POS)',
    badgeColor: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: Store,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/80 dark:border-emerald-800/80',
    formatPills: [{ label: 'KiotViet' }, { label: 'Sapo' }, { label: 'CSV / Excel' }],
  },
  {
    key: 'ecommerce',
    label: 'Sàn TMĐT',
    desc: 'Báo cáo quyết toán doanh thu bán lẻ đa kênh trực tuyến',
    tierBadge: 'Cấp 2 (Sàn TMĐT)',
    badgeColor: 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-800',
    icon: ShoppingBag,
    iconColor: 'text-amber-600 dark:text-amber-400',
    iconBg: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200/80 dark:border-amber-800/80',
    formatPills: [{ label: 'Shopee' }, { label: 'TikTok Shop' }, { label: 'Lazada' }],
  },
];

const SOURCE_COLORS: Record<string, string> = {
  bank_statement: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  invoice: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
  pos: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  ecommerce: 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-800',
  manual: 'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800',
};

function getSourceBadgeInfo(source: string, filename: string): { label: string; cls: string } {
  if (source === 'invoice') {
    if (filename.toLowerCase().endsWith('.xml')) {
      return {
        label: 'HĐĐT XML CQT (Tier 1B)',
        cls: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      };
    }
    return {
      label: 'Bảng kê Hóa đơn (Tier 2)',
      cls: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    };
  }
  return {
    label: SOURCE_LABELS[source] || source,
    cls: SOURCE_COLORS[source] || 'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800',
  };
}

function getFileIcon(source: string, filename: string) {
  if (filename.toLowerCase().endsWith('.xml')) {
    return {
      Icon: FileCode,
      cls: 'text-indigo-600 dark:text-indigo-400',
    };
  }
  if (source === 'bank_statement') {
    return {
      Icon: Landmark,
      cls: 'text-blue-600 dark:text-blue-400',
    };
  }
  if (source === 'pos') {
    return {
      Icon: Store,
      cls: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (source === 'ecommerce') {
    return {
      Icon: ShoppingBag,
      cls: 'text-amber-600 dark:text-amber-400',
    };
  }
  return {
    Icon: FileSpreadsheet,
    cls: 'text-emerald-700 dark:text-emerald-400',
  };
}

function getDocumentStatusBadgeInfo(statusRaw?: string) {
  const norm = (statusRaw || 'PENDING').toUpperCase();
  if (norm === 'PROCESSED' || norm === 'COMPLETED') {
    return {
      label: STATUS_LABELS.processed || 'Hoàn tất',
      badgeCls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      iconCls: 'text-emerald-700 dark:text-emerald-400',
      Icon: CheckCircle2,
    };
  }
  if (norm === 'FAILED' || norm === 'ERROR') {
    return {
      label: STATUS_LABELS.failed || 'Lỗi xử lý',
      badgeCls: 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      iconCls: 'text-rose-700 dark:text-rose-400',
      Icon: XCircle,
    };
  }
  // Mặc định cho PENDING / PROCESSING / UPLOADED -> Màu Amber "Đang xử lý"
  return {
    label: STATUS_LABELS.pending || 'Đang xử lý',
    badgeCls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    iconCls: 'text-amber-700 dark:text-amber-400 animate-spin',
    Icon: RefreshCw,
  };
}

export default function UploadPage() {
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [docs, setDocs] = useState<Array<Record<string, unknown>>>([]);
  const [uploading, setUploading] = useState<string | null>(null);
  const [activeDragKey, setActiveDragKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<UploadPreviewResult | null>(null);
  const [pendingFile, setPendingFile] = useState<{ source: string; file: File } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeDocsRequestRef = useRef(0);
  const previewRequestRef = useRef(0);

  const loadDocs = () => {
    const reqId = ++activeDocsRequestRef.current;
    return fetchCached('documents', () => api.getDocuments())
      .then(data => {
        if (reqId !== activeDocsRequestRef.current) return;
        setDocs(data);
      })
      .catch(() => {
        if (reqId !== activeDocsRequestRef.current) return;
        setDocs([]);
      })
      .finally(() => {
        if (reqId === activeDocsRequestRef.current) setLoading(false);
      });
  };

  useEffect(() => {
    loadDocs();
  }, []);

  // GSAP Motion Choreography
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          noReduce: '(prefers-reduced-motion: no-preference)',
          reduce: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { reduce } = context.conditions!;
          if (reduce) return;

          gsap.fromTo(
            '.upload-zone-card',
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: 'power3.out', clearProps: 'all' }
          );
        }
      );
      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const handleUpload = async (source: string, file: File) => {
    setUploading(source);
    setMessage(null);
    try {
      const res = await api.uploadFile(source, file) as { transactions_imported: number };
      invalidateFinancialCache();
      setPreview(null);
      setPendingFile(null);
      setMessage({
        type: 'success',
        text: `Đã nạp thành công ${res.transactions_imported} giao dịch từ "${file.name}". Dữ liệu đã sẵn sàng trên trang tổng quan, mục đối soát giao dịch và Sổ S1a.`,
      });
      loadDocs();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Tải lên thất bại. Kiểm tra định dạng file và thử lại.',
      });
    } finally {
      setUploading(null);
    }
  };

  const startPreview = async (source: string, file: File) => {
    const reqId = ++previewRequestRef.current;
    setPreviewLoading(true);
    setMessage(null);
    setPendingFile({ source, file });
    try {
      const result = await api.previewUpload(source, file);
      if (reqId !== previewRequestRef.current) return;
      setPreview(result);
    } catch (err) {
      if (reqId !== previewRequestRef.current) return;
      setPendingFile(null);
      setPreview(null);
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xem trước chuẩn hóa file.',
      });
    } finally {
      if (reqId === previewRequestRef.current) {
        setPreviewLoading(false);
      }
    }
  };

  const confirmUpload = () => {
    if (pendingFile) {
      handleUpload(pendingFile.source, pendingFile.file);
    }
  };

  const cancelPreview = () => {
    setPreview(null);
    setPendingFile(null);
  };

  const onFileSelected = (source: string, file: File) => {
    startPreview(source, file);
  };

  const handleDragOver = (e: React.DragEvent, sourceKey: string) => {
    e.preventDefault();
    setActiveDragKey(sourceKey);
  };

  const handleDragLeave = () => {
    setActiveDragKey(null);
  };

  const handleDrop = (e: React.DragEvent, sourceKey: string) => {
    e.preventDefault();
    setActiveDragKey(null);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(sourceKey, file);
    }
  };

  const openFilePicker = (sourceKey: string) => {
    if (uploading) return;
    fileRefs.current[sourceKey]?.click();
  };

  return (
    <main id="main-content" ref={containerRef} className="space-y-6 max-w-7xl mx-auto w-full">
      <PageHeader title="Bạn muốn thêm dữ liệu từ đâu?" eyebrow="Kết nối dữ liệu" action={<Link to="/consent" className="btn-ghost">Kết nối ngân hàng <ArrowRight size={14} /></Link>} />

      {message && (
        <div className={`p-4 rounded-2xl text-xs sm:text-sm border shadow-xs ${message.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800' : 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-200 dark:border-red-800'}`}>
          {message.text}
        </div>
      )}

      {/* Stepper thông báo khi đang xử lý file */}
      {uploading && (
        <div className="p-2 rounded-[2rem] bg-emerald-100/60 dark:bg-emerald-950/40 ring-1 ring-emerald-300/80 dark:ring-emerald-800/60 shadow-lg mb-6">
          <div className="bg-white dark:bg-[#0c111c] border border-emerald-200 dark:border-emerald-800/80 rounded-[calc(2rem-0.5rem)] p-5 space-y-3">
            <div className="flex items-center gap-3">
              <RefreshCw size={18} className="text-emerald-700 dark:text-emerald-400 animate-spin" />
              <strong className="text-sm font-bold text-slate-900 dark:text-slate-100">Đang kiểm tra cấu trúc và giải mã tệp dữ liệu…</strong>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center text-xs">
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-300 shadow-xs">
                1. Giải mã cấu trúc CSV/Excel
              </div>
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-300 shadow-xs">
                2. Tạo mã băm toàn vẹn SHA-256
              </div>
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-300 shadow-xs">
                3. Đối chiếu quy tắc kế toán S1a-HKD (TT 152)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chuẩn hóa dữ liệu - xem trước trước khi nạp */}
      {(previewLoading || preview) && (
        <div className="p-2 rounded-[2rem] bg-blue-100/60 dark:bg-blue-950/40 ring-1 ring-blue-300/80 dark:ring-blue-800/60 shadow-lg">
          <div className="bg-white dark:bg-[#0c111c] border border-blue-200 dark:border-blue-800/80 rounded-[calc(2rem-0.5rem)] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">Bước chuẩn hóa dữ liệu</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {previewLoading ? 'Đang phân tích file…' : `File: ${preview?.filename} - cột: ${preview?.detected_columns.date}, ${preview?.detected_columns.amount}`}
                </p>
              </div>
              {preview && !previewLoading && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={cancelPreview}
                    className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={confirmUpload}
                    disabled={preview.summary.valid_rows === 0 || !!uploading}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white border-none cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    Xác nhận nạp {preview.summary.valid_rows} dòng hợp lệ
                  </button>
                </div>
              )}
            </div>

            {previewLoading ? (
              <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500">Đang chuẩn hóa và kiểm tra dữ liệu…</div>
            ) : preview && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                  <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200">
                    <strong className="text-sm font-mono">{preview.summary.total_rows}</strong><br /><span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">Tổng dòng</span>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                    <strong className="text-sm font-mono">{preview.summary.valid_rows}</strong><br /><span className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400">Hợp lệ</span>
                  </div>
                  <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300">
                    <strong className="text-sm font-mono">{preview.summary.error_rows}</strong><br /><span className="text-[0.6875rem] text-red-600 dark:text-red-400">Lỗi</span>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                    <strong className="text-sm font-mono">{preview.summary.changed_rows}</strong><br /><span className="text-[0.6875rem] text-amber-600 dark:text-amber-400">Đã chỉnh</span>
                  </div>
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300">
                    <strong className="text-sm font-mono">{preview.anomaly_threshold_preview ? `${(preview.anomaly_threshold_preview / 1e6).toFixed(0)}M` : '-'}</strong><br /><span className="text-[0.6875rem] text-blue-600 dark:text-blue-400">Ngưỡng MAD</span>
                  </div>
                </div>
                {preview.summary.truncated && (
                  <p className="text-[0.6875rem] text-amber-700 dark:text-amber-400 m-0">Hiển thị {preview.summary.preview_rows}/{preview.summary.total_rows} dòng đầu. Ngưỡng MAD tính trên toàn file.</p>
                )}
                <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-left text-[0.6875rem] min-w-[640px]">
                    <thead className="bg-slate-50 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
                      <tr>
                        <th className="p-2.5">#</th>
                        <th className="p-2.5">Trạng thái</th>
                        <th className="p-2.5">Gốc (ngày / tiền / mô tả)</th>
                        <th className="p-2.5">Sau chuẩn hóa</th>
                        <th className="p-2.5">Thay đổi / Lỗi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-800 dark:text-slate-200">
                      {preview.rows.map(row => (
                        <tr key={row.row_index} className={row.status === 'error' ? 'bg-red-50/50 dark:bg-red-950/30' : row.changes.length ? 'bg-amber-50/30 dark:bg-amber-950/20' : ''}>
                          <td className="p-2.5 font-mono text-slate-500 dark:text-slate-400">{row.row_index}</td>
                          <td className="p-2.5 font-bold">{row.status === 'ok' ? <CheckCircle2 size={16} className="text-emerald-700 dark:text-emerald-400 inline" aria-label="Hợp lệ" /> : <XCircle size={16} className="text-red-700 dark:text-red-400 inline" aria-label="Lỗi" />}</td>
                          <td className="p-2.5 font-mono text-slate-700 dark:text-slate-300">
                            {row.original.date} · {row.original.amount}<br />
                            <span className="text-slate-500 dark:text-slate-400">{row.original.description || '-'}</span>
                          </td>
                          <td className="p-2.5 font-mono text-slate-900 dark:text-slate-100 font-semibold">
                            {row.normalized ? (
                              <>
                                {row.normalized.date} · {row.normalized.amount.toLocaleString('vi-VN')}<br />
                                <span className="text-slate-600 dark:text-slate-400 font-normal">{row.normalized.description || '-'}</span>
                              </>
                            ) : '-'}
                          </td>
                          <td className="p-2.5">
                            {row.changes.map((c, i) => (
                              <div key={i} className="text-amber-800 dark:text-amber-300 font-medium">{c.field}: {String(c.from)} → {String(c.to)}</div>
                            ))}
                            {row.errors.map((e, i) => (
                              <div key={i} className="text-red-700 dark:text-red-400 font-medium">{e}</div>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 4 Flat Haptic Drop Canvas Cards (Linear/Stripe-Grade) */}
      <section aria-label="Vùng tải lên chứng từ" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SOURCES.map(s => {
          const isDragActive = activeDragKey === s.key;
          const isThisUploading = uploading === s.key;
          const Icon = s.icon;
          return (
            <div
              key={s.key}
              className={`upload-zone-card relative flex flex-col justify-between p-5 rounded-2xl border transition-[transform,colors,box-shadow] duration-200 cursor-pointer group select-none ${
                isDragActive
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/50 scale-[1.01] shadow-lg'
                  : 'bg-white dark:bg-[#0c111c] border-slate-200/90 dark:border-slate-800/90 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md'
              }`}
              onDragOver={e => handleDragOver(e, s.key)}
              onDragLeave={handleDragLeave}
              onDrop={e => handleDrop(e, s.key)}
              onClick={() => openFilePicker(s.key)}
            >
              <div>
                {/* Header: Icon + Single Balanced Badge */}
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shadow-xs transition-transform group-hover:scale-105 shrink-0 ${s.iconBg}`}>
                    <Icon size={19} className={s.iconColor} />
                  </div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border shrink-0 ${s.badgeColor}`}>
                    {s.tierBadge}
                  </span>
                </div>

                {/* Card Title & Description */}
                <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 mb-1.5">
                  {s.label}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed min-h-[36px] line-clamp-2 mb-3.5">
                  {s.desc}
                </p>

                {/* Minimalist Format Pills */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {s.formatPills.map((pill, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[0.6875rem] transition-colors ${
                        pill.highlight
                          ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold'
                          : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/60 font-medium'
                      }`}
                    >
                      {pill.label}
                    </span>
                  ))}
                </div>
              </div>

              <input
                ref={el => { fileRefs.current[s.key] = el; }}
                type="file"
                accept={s.key === 'invoice' ? '.xml,.csv,.xlsx,.xls,text/xml,application/xml,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : '.csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
                hidden
                onClick={e => e.stopPropagation()}
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) onFileSelected(s.key, f);
                  e.target.value = '';
                }}
              />

              {/* Bottom Interaction Prompt */}
              <div
                role="presentation"
                className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {isThisUploading ? (
                    <RefreshCw size={13} className="animate-spin text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <UploadIcon size={13} className="shrink-0" />
                  )}
                  <span>{isThisUploading ? 'Đang xử lý tệp…' : 'Kéo thả hoặc bấm để tải tệp'}</span>
                </span>
                <span className="text-[0.6875rem] font-mono opacity-80 group-hover:opacity-100">
                  Tối đa 15MB
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Double-Bezel Hardware History Table */}
      <div className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg mt-8">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] overflow-hidden shadow-xs">
          <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">
                Lịch sử tài liệu đã nạp & gán nhãn
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dữ liệu được bóc tách, niêm phong mã băm SHA-256 và đối soát đa nguồn.
              </p>
            </div>
            <span className="text-xs text-slate-600 dark:text-slate-300 font-bold bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl self-start sm:self-auto">
              {loading ? 'Đang kiểm tra…' : `${docs.length} tệp đã nạp`}
            </span>
          </div>

          {/* Desktop & Tablet Table View */}
          <div className="hidden sm:block w-full overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Tên file</th>
                  <th className="p-4">Nguồn dữ liệu</th>
                  <th className="p-4 text-center">Số giao dịch</th>
                  <th className="p-4">Ngày nạp</th>
                  <th className="p-4 text-center">Trạng thái</th>
                  <th className="p-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80" aria-busy={loading}>
                {loading ? (
                  [1, 2, 3, 4, 5].map(i => (
                    <tr key={`skeleton-${i}`} className="animate-pulse">
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <div className="skeleton w-4 h-4 rounded shrink-0" />
                          <div className="skeleton h-4 w-44 rounded" />
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="skeleton h-5 w-28 rounded-full" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="skeleton h-4 w-14 mx-auto rounded" />
                      </td>
                      <td className="p-4">
                        <div className="skeleton h-4 w-20 rounded" />
                      </td>
                      <td className="p-4 text-center">
                        <div className="skeleton h-5 w-24 mx-auto rounded-full" />
                      </td>
                      <td className="p-4 text-right">
                        <div className="skeleton h-4 w-16 ml-auto rounded" />
                      </td>
                    </tr>
                  ))
                ) : docs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                      Chưa có tài liệu nào được nạp. Hãy chọn một nguồn ở trên để tải lên giao dịch.
                    </td>
                  </tr>
                ) : (
                  docs.map((d, i) => {
                    const filename = String(d.filename || 'data-file.csv');
                    const source = String(d.source || d.source_type || 'bank_statement');
                    const count = Number(d.transaction_count || (d.meta as { row_count?: number; rows?: number })?.row_count || (d.meta as { row_count?: number; rows?: number })?.rows || 0);
                    const created = String(d.created_at || new Date().toISOString());
                    const status = String(d.status || 'PENDING');
                    const statusBadge = getDocumentStatusBadgeInfo(status);
                    const StatusIcon = statusBadge.Icon;
                    const { label: sourceLabel, cls: badgeCls } = getSourceBadgeInfo(source, filename);
                    const { Icon: FileTypeIcon, cls: iconCls } = getFileIcon(source, filename);

                    return (
                      <tr key={i} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-2.5 font-bold text-slate-900 dark:text-slate-100">
                            <FileTypeIcon size={16} className={`${iconCls} shrink-0`} />
                            <span className="truncate max-w-xs" title={filename}>{filename}</span>
                          </div>
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold border ${badgeCls}`}>
                            {sourceLabel}
                          </span>
                        </td>
                        <td className="p-4 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {count > 0 ? `${count} GD` : 'Đã nạp'}
                        </td>
                        <td className="p-4 text-xs text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">{fmtDate(created)}</td>
                        <td className="p-4 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold border ${statusBadge.badgeCls}`}>
                            <StatusIcon size={12} className={statusBadge.iconCls} />
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <Link
                            to={`/transactions?source=${encodeURIComponent(source)}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-300 no-underline"
                            title={`Xem danh sách ${count} giao dịch từ nguồn ${sourceLabel}`}
                          >
                            <span>Xem GD</span>
                            <ArrowRight size={13} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="block sm:hidden divide-y divide-slate-100 dark:divide-slate-800/80" aria-busy={loading}>
            {loading ? (
              [1, 2, 3].map(i => (
                <div key={`mobile-skeleton-${i}`} className="p-4 space-y-2.5 animate-pulse">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="skeleton w-4 h-4 rounded shrink-0" />
                      <div className="skeleton h-4 w-36 rounded" />
                    </div>
                    <div className="skeleton h-4 w-16 rounded-full" />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="skeleton h-4 w-28 rounded-full" />
                    <div className="skeleton h-4 w-14 rounded" />
                  </div>
                </div>
              ))
            ) : docs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                Chưa có tài liệu nào được nạp. Hãy chọn một nguồn ở trên để bắt đầu.
              </div>
            ) : (
              docs.map((d, i) => {
                const filename = String(d.filename || 'data-file.csv');
                const source = String(d.source || d.source_type || 'bank_statement');
                const count = Number(d.transaction_count || (d.meta as { row_count?: number; rows?: number })?.row_count || (d.meta as { row_count?: number; rows?: number })?.rows || 0);
                const created = String(d.created_at || new Date().toISOString());
                const status = String(d.status || 'PENDING');
                const statusBadge = getDocumentStatusBadgeInfo(status);
                const MobileStatusIcon = statusBadge.Icon;
                const { label: sourceLabel, cls: badgeCls } = getSourceBadgeInfo(source, filename);
                const { Icon: FileTypeIcon, cls: iconCls } = getFileIcon(source, filename);

                return (
                  <div key={i} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 text-xs">
                        <FileTypeIcon size={16} className={`${iconCls} shrink-0`} />
                        <span className="truncate max-w-[200px]" title={filename}>{filename}</span>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border shrink-0 ${statusBadge.badgeCls}`}>
                        <MobileStatusIcon size={11} className={`shrink-0 ${statusBadge.iconCls}`} />
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[0.6875rem] font-bold border ${badgeCls} whitespace-nowrap`}>
                          {sourceLabel}
                        </span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {count > 0 ? `${count} GD` : 'Đã nạp'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[0.6875rem] text-slate-400 dark:text-slate-500 font-mono">{fmtDate(created)}</span>
                        <Link
                          to={`/transactions?source=${encodeURIComponent(source)}`}
                          className="inline-flex items-center gap-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 no-underline"
                        >
                          <span>Xem</span>
                          <ArrowRight size={12} />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

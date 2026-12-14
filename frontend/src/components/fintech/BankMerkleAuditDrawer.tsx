import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  Calculator,
  Shield,
  Network,
  RefreshCw,
  ExternalLink,
  Layers,
  ArrowRight,
} from 'lucide-react';
import type { MetricAuditTrailData } from '../../types';
import { useMerkleVerification } from '../../hooks/useMerkleVerification';
import CrossReferenceMatrix from '../trust/CrossReferenceMatrix';
import { TRUST_TIER_LABELS } from '../../constants/labels';
import { LEGAL_REFS } from '../../constants/legal';

export interface BankMerkleAuditDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  ownerId: number;
  consentAllowed: boolean;
  sharingStatus?: string;
  metricKey?: string;
  metricName?: string;
  data?: MetricAuditTrailData | null;
}

function formatAuditTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return (
      new Intl.DateTimeFormat('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(d) + ' (GMT+7)'
    );
  } catch {
    return iso;
  }
}

export default function BankMerkleAuditDrawer({
  isOpen,
  onClose,
  ownerId,
  consentAllowed,
  sharingStatus,
  metricKey = 'financial_health_score',
  metricName = 'Sức Khỏe Tài Chính (FHS) & Độ Tin Cậy',
  data: initialData,
}: BankMerkleAuditDrawerProps) {
  const isConsentActive = Boolean(
    consentAllowed && (sharingStatus === 'ACTIVE' || !sharingStatus)
  );

  const [activeTab, setActiveTab] = useState<'merkle' | 'rules' | 'matrix' | 'formula'>('merkle');
  const [copiedLeaf, setCopiedLeaf] = useState(false);
  const [copiedRoot, setCopiedRoot] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  const {
    auditTrail,
    proof,
    loading,
    verifying,
    verifyResult,
    error,
    verifyProof,
    exportAuditJson,
    loadProof,
  } = useMerkleVerification(ownerId, {
    metricKey,
    enabled: isOpen && isConsentActive,
    initialData,
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyLeafHash = () => {
    if (proof?.leafHash) {
      navigator.clipboard.writeText(proof.leafHash);
      setCopiedLeaf(true);
      setTimeout(() => setCopiedLeaf(false), 2000);
    }
  };

  const handleCopyRootHash = () => {
    const root = proof?.merkleRootHash || auditTrail?.merkleRootHash;
    if (root) {
      navigator.clipboard.writeText(root);
      setCopiedRoot(true);
      setTimeout(() => setCopiedRoot(false), 2000);
    }
  };

  const handleCopyHash = () => {
    if (auditTrail?.sha256Hash) {
      navigator.clipboard.writeText(auditTrail.sha256Hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const meta = auditTrail ? (TRUST_TIER_LABELS[auditTrail.tier] || TRUST_TIER_LABELS['3']) : TRUST_TIER_LABELS['3'];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bank-merkle-audit-title"
      onClick={onClose}
    >
      {/* Sliding Drawer Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl sm:max-w-3xl h-full flex flex-col bg-white dark:bg-[#0c1322] border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in slide-in-from-right duration-200"
      >
        {/* Deep Sapphire Navy Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#080d18] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-950 text-sky-400 border border-sky-800 flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="bank-merkle-audit-title" className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100 m-0">
                  Bàn Làm Việc Kiểm Toán Mật Mã & Đối Soát Tam Giác
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[0.6875rem] font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 font-mono">
                  Hồ sơ #{ownerId}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chỉ báo thẩm định: <strong className="text-slate-800 dark:text-slate-200">{metricName}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-150 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* CONSENT GATE CHECK */}
        {!isConsentActive ? (
          /* Consent Denial Barrier */
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-lg">
              <ShieldAlert size={32} />
            </div>

            <div className="space-y-2 max-w-lg">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                <ShieldAlert size={14} /> DỮ LIỆU ĐÃ ĐƯỢC BẢO VỆ
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Dữ liệu bị hạn chế theo quy định bảo vệ dữ liệu cá nhân
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed text-justify sm:text-center">
                Căn cứ <strong>Điều 13 Khoản 3 Luật Các tổ chức tín dụng số 32/2024/QH15</strong>, <strong>Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15</strong> và <strong>Nghị định số 356/2025/NĐ-CP</strong> (kế thừa Nghị định 13/2023/NĐ-CP): Hồ sơ này chưa được chủ hộ kinh doanh kích hoạt ủy quyền trích xuất dữ liệu tín dụng (hoặc ủy quyền đã hết hiệu lực / bị thu hồi). Dữ liệu sổ cái mật mã và chi tiết dòng tiền được bảo vệ bằng cơ chế mã hóa và khóa truy cập.
              </p>
            </div>

            {/* Masked Leaf Proof Representation */}
            <div className="w-full max-w-md p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-left space-y-2">
              <div className="flex justify-between items-center text-[0.6875rem]">
                <span className="text-slate-400 font-bold uppercase">Mã băm giao dịch (Leaf Hash):</span>
                <span className="text-amber-600 dark:text-amber-400 font-bold">KHÓA TUÂN THỦ</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-200/50 dark:bg-slate-950 font-mono text-[0.6875rem] text-slate-400 break-all select-none">
                ••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••
              </div>
              <div className="flex justify-between items-center text-[0.625rem] text-slate-400">
                <span>Trạng thái: Chưa được cấp quyền</span>
                <span>Thông tư 64/2024/TT-NHNN</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to={`/bank/requests?profile=${ownerId}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-colors duration-150 shadow-md no-underline"
              >
                <span>Gửi yêu cầu cấp quyền ủy quyền</span>
                <ArrowRight size={14} />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors duration-150 cursor-pointer"
              >
                Đóng cửa sổ
              </button>
            </div>
          </div>
        ) : (
          /* Consent Approved: 4 High-Density Technical Tabs */
          <>
            {/* Sub-Navigation Tabs */}
            <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0a0f1d]">
              <div className="flex gap-1 overflow-x-auto text-xs font-semibold scrollbar-none">
                {[
                  { id: 'merkle', label: 'Cây Merkle RFC 6962 & O(log N)', icon: Network },
                  { id: 'rules', label: 'Đối soát Tam giác (6 Quy tắc)', icon: Shield },
                  { id: 'matrix', label: 'Ma trận 3 Nguồn & Bán lẻ', icon: Layers },
                  { id: 'formula', label: 'Công thức FHS & Minh bạch', icon: Calculator },
                ].map((t) => {
                  const Icon = t.icon;
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id as any)}
                      className={`py-1.5 px-3 rounded-lg font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-sky-600 text-white shadow-xs font-bold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon size={14} />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Drawer Body Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm">
              {/* TAB 1: CÂY MERKLE RFC 6962 & THẨM TRA O(LOG N) */}
              {activeTab === 'merkle' && (
                <div className="space-y-4">
                  {/* Executive Underwriter Memo Banner */}
                  <div className="p-4 rounded-xl bg-gradient-to-r from-sky-500/10 via-emerald-500/10 to-transparent border border-sky-200 dark:border-sky-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 font-bold text-[0.6875rem]">
                          RFC 6962 Standard
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          Chứng Chỉ Thẩm Tra Merkle Inclusion Proof O(log N)
                        </span>
                      </div>
                      <p className="text-[0.75rem] text-slate-600 dark:text-slate-400 leading-relaxed">
                        Thẩm tra tính hiện diện của giao dịch trong Sổ cái đã niêm phong với độ phức tạp O(log N) &lt; 0.5 ms. Ngăn chặn chèn khống hoặc sửa đổi dữ liệu đơn hàng.
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => loadProof()}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-colors duration-150 shadow-xs disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                        <span>{loading ? 'Đang thẩm tra...' : proof ? 'Thẩm tra lại' : 'Tải Merkle Proof'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Error Notice */}
                  {error && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Proof Path Visualizer */}
                  {proof ? (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
                          <div className="flex items-center gap-2">
                            <Network size={16} className="text-sky-600" />
                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                              Sơ Đồ Đường Dẫn Bằng Chứng (Merkle Proof Path)
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[0.6875rem] text-slate-500">
                            <span>Độ sâu cây: <strong className="text-slate-800 dark:text-slate-200">{proof.proofLength} tầng</strong></span>
                            <span>•</span>
                            <span>Tổng số giao dịch: <strong className="text-slate-800 dark:text-slate-200">{proof.treeSize}</strong></span>
                          </div>
                        </div>

                        {/* Steps */}
                        <div className="space-y-2 pt-1">
                          {/* 1. Leaf Node */}
                          <div className="p-3 rounded-xl bg-white dark:bg-[#111726] border border-sky-300 dark:border-sky-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 text-[0.625rem] font-bold uppercase">
                                  Nút Lá (Leaf #{proof.leafIndex})
                                </span>
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                  Giao dịch đối soát: {proof.transactionId ? `#${proof.transactionId}` : 'Tổng hợp'}
                                </span>
                                <span className="text-[0.625rem] text-slate-400 font-mono">
                                  Prefix 0x00 (RFC 6962)
                                </span>
                              </div>
                              <div className="font-mono text-[0.6875rem] text-slate-600 dark:text-slate-400 break-all select-all flex items-center gap-1.5">
                                <span className="font-bold text-sky-700 dark:text-sky-400">{proof.leafHash}</span>
                                <button
                                  type="button"
                                  onClick={handleCopyLeafHash}
                                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                                  title="Sao chép mã Leaf Hash"
                                >
                                  {copiedLeaf ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                </button>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[0.6875rem] font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                                <CheckCircle2 size={12} /> Bắt đầu băm
                              </span>
                            </div>
                          </div>

                          {/* 2. Sibling Intermediate Nodes */}
                          {proof.proof.map((sibling, idx) => (
                            <div key={idx} className="flex items-center gap-2 pl-4 sm:pl-8">
                              <div className="text-slate-400 text-xs font-mono">↓</div>
                              <div className="flex-1 p-2.5 rounded-xl bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2 overflow-hidden">
                                  <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 font-mono text-[0.625rem] font-bold shrink-0">
                                    Tầng {idx + 1} ({sibling.position === 'left' ? 'L: Ghép Trái' : 'R: Ghép Phải'})
                                  </span>
                                  <span className="font-mono text-[0.6875rem] text-slate-500 truncate" title={sibling.hash}>
                                    Sibling: {sibling.hash.slice(0, 24)}...
                                  </span>
                                </div>
                                <span className="text-[0.625rem] text-slate-400 font-mono shrink-0">
                                  0x01 || {sibling.position === 'left' ? 'Sib || Cur' : 'Cur || Sib'}
                                </span>
                              </div>
                            </div>
                          ))}

                          {/* 3. Merkle Root Hash */}
                          <div className="flex items-center gap-2 pl-4 sm:pl-8">
                            <div className="text-slate-400 text-xs font-mono">↓</div>
                            <div className="flex-1 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 dark:border-emerald-500/40 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[0.625rem] font-bold uppercase">
                                    Đỉnh Cây (Merkle Root)
                                  </span>
                                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                    Con Dấu Niêm Phong Sổ Cái
                                  </span>
                                </div>
                                <div className="font-mono text-[0.6875rem] text-emerald-800 dark:text-emerald-300 break-all select-all flex items-center gap-1.5">
                                  <span className="font-bold">{proof.merkleRootHash}</span>
                                  <button
                                    type="button"
                                    onClick={handleCopyRootHash}
                                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                                    title="Sao chép Merkle Root Hash"
                                  >
                                    {copiedRoot ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                  </button>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
                                  Đã Khóa Sổ Cái
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Independent Verification Console */}
                      <div className="p-4 rounded-2xl bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                              <Shield size={16} className="text-sky-600" />
                              <span>Thẩm Tra Độc Lập Merkle Proof</span>
                            </h4>
                            <p className="text-[0.6875rem] text-slate-500">
                              Xác thực toán học RFC 6962: Tái băm từ Leaf Hash qua Proof Path đến Root
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => verifyProof()}
                            disabled={verifying}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
                          >
                            <CheckCircle2 size={13} />
                            <span>{verifying ? 'Đang thẩm tra...' : 'Xác thực tính toàn vẹn'}</span>
                          </button>
                        </div>

                        {/* Verification Result Card */}
                        {verifyResult && (
                          <div
                            className={`p-3.5 rounded-xl border transition-colors duration-150 ${
                              verifyResult.valid
                                ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200'
                                : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/80 text-rose-900 dark:text-rose-200'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {verifyResult.valid ? (
                                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                                ) : (
                                  <AlertCircle size={18} className="text-rose-600 shrink-0" />
                                )}
                                <div>
                                  <strong className="text-xs sm:text-sm font-bold block">
                                    {verifyResult.valid
                                      ? 'XÁC THỰC THÀNH CÔNG: MÃ BĂM KHỚP MERKLE ROOT'
                                      : 'CẢNH BÁO: PHÁT HIỆN DỮ LIỆU ĐÃ BỊ SỬA ĐỔI!'}
                                  </strong>
                                  <span className="text-[0.6875rem] opacity-90 block mt-0.5">
                                    {verifyResult.message}
                                  </span>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="text-[0.625rem] font-mono uppercase block text-slate-400">Thời gian thẩm tra</span>
                                <span className="font-mono font-bold text-xs">{verifyResult.elapsedMs ?? '< 0.5'} ms</span>
                              </div>
                            </div>

                            <div className="mt-2.5 pt-2 border-t border-current/10 font-mono text-[0.6875rem] space-y-1">
                              <div className="flex justify-between">
                                <span className="opacity-75">Root tính toán:</span>
                                <span className="font-bold truncate max-w-[17.5rem]">{verifyResult.computedRoot || '(Lỗi)'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="opacity-75">Root niêm phong:</span>
                                <span className="font-bold truncate max-w-[17.5rem]">{verifyResult.expectedRoot}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Complexity & Audit Speed Metrics */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                            <span className="text-[0.6875rem] text-slate-400 block font-semibold">Độ phức tạp thẩm tra</span>
                            <div className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              O(log₂ N) = {proof.proofLength} phép băm
                            </div>
                            <span className="text-[0.625rem] text-emerald-600 dark:text-emerald-400">Độ trễ &lt; 0.5 ms</span>
                          </div>

                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                            <span className="text-[0.6875rem] text-slate-400 block font-semibold">Tiêu chuẩn mật mã</span>
                            <div className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              RFC 6962 (SHA-256)
                            </div>
                            <span className="text-[0.625rem] text-sky-600 dark:text-sky-400">Tiền tố 0x00 / 0x01</span>
                          </div>

                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                            <span className="text-[0.6875rem] text-slate-400 block font-semibold">Trách nhiệm giải trình</span>
                            <div className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                              Thông tư 64/2024/TT-NHNN
                            </div>
                            <span className="text-[0.625rem] text-teal-700 dark:text-teal-400">Bảo vệ trước thanh tra</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3 bg-slate-50/50 dark:bg-slate-900/20">
                      <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400 mx-auto flex items-center justify-center">
                        <Network size={24} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          Sẵn Sàng Thẩm Tra Bằng Chứng Merkle Inclusion Proof
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                          Nhấp nút bên dưới để tạo bằng chứng toán học O(log N) cho giao dịch cấu thành chỉ báo.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => loadProof()}
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-colors duration-150 shadow-xs cursor-pointer"
                      >
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                        <span>{loading ? 'Đang thẩm tra...' : 'Bắt đầu thẩm tra Merkle Proof'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ĐỐI SOÁT TAM GIÁC (6 QUY TẮC) */}
              {activeTab === 'rules' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[0.6875rem] font-bold">Tầng 4</span>
                      Quy Tắc Đối Soát Triangulation ({auditTrail?.rulesExecuted?.length || 0} Quy Tắc)
                    </h3>
                    <span className="text-[0.6875rem] text-slate-400">Kiểm định tự động chống kê khống</span>
                  </div>

                  <div className="space-y-2.5">
                    {(auditTrail?.rulesExecuted || []).map((rule) => {
                      const isPassed = rule.status === 'passed';
                      const isWarning = rule.status === 'warning';
                      return (
                        <div
                          key={rule.ruleId}
                          className={`p-3.5 rounded-xl border transition-colors ${
                            isPassed
                              ? 'bg-emerald-50/30 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/70'
                              : isWarning
                              ? 'bg-amber-50/30 dark:bg-amber-950/15 border-amber-200 dark:border-amber-800/70'
                              : 'bg-red-50/30 dark:bg-red-950/15 border-red-200 dark:border-red-800/70'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {isPassed ? (
                                <CheckCircle2 size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                              ) : isWarning ? (
                                <AlertCircle size={16} className="text-amber-700 dark:text-amber-400 shrink-0" />
                              ) : (
                                <AlertCircle size={16} className="text-red-700 dark:text-red-400 shrink-0" />
                              )}
                              <strong className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                                {rule.ruleName}
                              </strong>
                            </div>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[0.625rem] font-bold uppercase tracking-wider ${
                                isPassed
                                  ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                                  : isWarning
                                  ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200'
                                  : 'bg-red-100 dark:bg-red-900/60 text-red-800 dark:text-red-200'
                              }`}
                            >
                              {isPassed ? 'ĐẠT CHUẨN' : isWarning ? 'CẢNH BÁO' : 'KHÔNG ĐẠT'}
                            </span>
                          </div>

                          {rule.description && (
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 pl-6">
                              {rule.description}
                            </p>
                          )}

                          <div className="mt-2 pl-6">
                            <div className="p-2 rounded-lg bg-white/80 dark:bg-[#070b13]/80 border border-slate-200/80 dark:border-slate-800/80 text-[0.75rem] text-slate-800 dark:text-slate-200">
                              <span className="font-semibold text-emerald-800 dark:text-emerald-300">Đo lường đối soát: </span>
                              <span>{rule.details}</span>
                            </div>
                          </div>

                          <div className="mt-1.5 pl-6 text-[0.6875rem] text-slate-400 dark:text-slate-500 flex items-center justify-between font-mono">
                            <span>Mã chuẩn: {rule.ruleId}</span>
                            <span>Chuẩn NHNN & Tổng cục Thuế</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: MA TRẬN ĐỐI SOÁT 3 NGUỒN & BÁN LẺ */}
              {activeTab === 'matrix' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Layers size={16} className="text-sky-600" />
                      <span>Động Cơ Đối Soát Chéo Tam Giác & Dữ Liệu Bán Lẻ</span>
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Phân tích đối soát dòng tiền giữa 3 nguồn: POS / Sàn TMĐT ↔ Sao kê Ngân hàng ↔ Hóa đơn điện tử eTax CQT. Tích hợp bộ 3 chỉ báo bán lẻ: Ticket Size Range (TSR), Settlement Gap T+1..T+3 và Kiểm định Luật Benford.
                    </p>
                  </div>

                  <CrossReferenceMatrix ownerId={ownerId} />
                </div>
              )}

              {/* TAB 4: CÔNG THỨC FHS & MINH BẠCH TRỌNG SỐ */}
              {activeTab === 'formula' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-[0.6875rem] font-bold">Tầng 5</span>
                      Công Thức Tính Điểm & Trọng Số Thành Phần
                    </h3>
                    <span className="text-[0.6875rem] text-slate-400">Minh bạch thuật toán (XAI)</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#070b13] border border-slate-300 dark:border-slate-700 font-mono text-xs text-sky-700 dark:text-sky-300">
                      <code>{auditTrail?.formula?.expression || 'FHS = 0.35 * Rev + 0.25 * Net + 0.20 * Repay + 0.20 * Trust'}</code>
                    </div>

                    <div className="space-y-2 text-xs">
                      {(auditTrail?.formula?.components || []).map((comp, idx) => (
                        <div key={idx} className="flex justify-between items-center p-2 rounded-lg hover:bg-slate-100/50 dark:hover:bg-slate-800/40 transition-colors">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">{comp.name}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-slate-400 text-[0.6875rem]">Trọng số: {Math.round(comp.weight * 100)}%</span>
                            <strong className="font-mono text-slate-900 dark:text-slate-100">{comp.score}/100</strong>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
                      <span className="font-bold text-slate-900 dark:text-slate-100">Điểm FHS tổng hợp:</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-bold font-mono text-sky-600 dark:text-sky-400 tabular-nums">
                          {auditTrail ? auditTrail.trustScore.toFixed(1) : '0.0'}/100
                        </span>
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          ({meta.badgeName})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* SHA-256 Hash Chain & Timestamp */}
                  {auditTrail && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex justify-between items-center text-[0.6875rem]">
                        <span className="font-bold text-slate-500 dark:text-slate-400">MÃ BĂM TOÀN VẸN DỮ LIỆU (SHA-256 HASH CHAIN):</span>
                        <span className="text-slate-400">FIPS 180-4</span>
                      </div>
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-[#070b13] border border-slate-300 dark:border-slate-700 font-mono text-[0.6875rem] text-sky-800 dark:text-sky-300 break-all select-all">
                        <span className="flex-1 font-bold">{auditTrail.sha256Hash}</span>
                        <button
                          type="button"
                          onClick={handleCopyHash}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer shrink-0"
                          title="Sao chép mã SHA-256"
                        >
                          {copiedHash ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                        </button>
                      </div>
                      <div className="flex justify-between text-[0.6875rem] text-slate-400 pt-1">
                        <span>Thời gian: {formatAuditTimestamp(auditTrail.ingestionTimestamp)}</span>
                        <span>Phiên: {auditTrail.sessionId}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080d18] gap-3">
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ExternalLink size={13} className="text-slate-400 shrink-0" />
                <span>Tuân thủ {LEGAL_REFS.BANKING_CREDIT_LAW} & {LEGAL_REFS.SHORT.LAW_91}.</span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={exportAuditJson}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-semibold text-xs transition-colors duration-150 shadow-xs cursor-pointer"
                >
                  <Download size={14} />
                  <span>Tải JSON Toàn Vẹn</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs transition-colors duration-150 shadow-xs cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

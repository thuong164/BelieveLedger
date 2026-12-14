import {
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileWarning,
  ShieldCheck,
} from 'lucide-react';
import type { BankProfile } from '../../pages/bank/shared';

export interface StickyDecisionBarProps {
  profile?: BankProfile | null;
  userId?: string | number | null;
  saving?: boolean;
  onOpenApproveModal?: () => void;
  onOpenRejectModal?: () => void;
  onOpenMissingModal?: () => void;
  onPrevProfile?: () => void;
  onNextProfile?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export function StickyDecisionBar({
  profile,
  userId,
  saving = false,
  onOpenApproveModal,
  onOpenRejectModal,
  onOpenMissingModal,
  onPrevProfile,
  onNextProfile,
  hasPrev = false,
  hasNext = false,
}: StickyDecisionBarProps) {
  const approver1 = profile?.review?.approved_by_1;
  const approver2 = profile?.review?.approved_by_2;
  const approverCount = (approver1 ? 1 : 0) + (approver2 ? 1 : 0);
  const isMissing = Boolean(profile?.review?.marked_missing_documents);
  const isSelfSecondApproval = approverCount === 1 && Boolean(userId) && String(approver1) === String(userId);
  const canApprove = Boolean(profile) && approverCount < 2 && !isSelfSecondApproval && !isMissing && !saving;

  const displayName = profile ? (profile.owner.business || profile.owner.name) : 'Đang tải hồ sơ...';

  return (
    <div
      role="toolbar"
      aria-label="Thanh quyết định thẩm định tín dụng 4-Eyes"
      className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:left-6 sm:right-6 lg:left-auto lg:right-10 lg:max-w-4xl z-30 transition-[transform,opacity] duration-200"
    >
      <div className="p-1 rounded-2xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 shadow-2xl shadow-slate-900/15 dark:shadow-black/60 text-slate-900 dark:text-white">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3 py-2 sm:px-4 sm:py-2.5">
          {/* Left: HKD identity & Nav */}
          <div className="flex items-center gap-2.5 min-w-0 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onPrevProfile}
                disabled={!hasPrev || saving}
                title="Hồ sơ trước [phím [ ]"
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={onNextProfile}
                disabled={!hasNext || saving}
                title="Hồ sơ tiếp theo [phím ] ]"
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="min-w-0 pr-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[140px] sm:max-w-[200px]" title={displayName}>
                  {displayName}
                </span>
                {profile?.owner?.tax_code && (
                  <span className="text-[0.625rem] font-mono text-slate-500 dark:text-slate-400 hidden md:inline">
                    {profile.owner.tax_code}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[0.6875rem] text-slate-600 dark:text-slate-400">
                {!profile ? (
                  <span>Đang nạp dữ liệu...</span>
                ) : (
                  <>
                    {approverCount === 0 && <span>Chưa phê duyệt</span>}
                    {approverCount === 1 && <span className="text-amber-700 dark:text-amber-300 font-medium">Chờ phê duyệt kép (1/2)</span>}
                    {approverCount >= 2 && <span className="text-emerald-700 dark:text-emerald-400 font-medium">Đã đủ 2 phê duyệt (2/2)</span>}
                    {isMissing && <span className="text-amber-700 dark:text-amber-400 font-medium">• Thiếu chứng từ</span>}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: 4-Eyes Actions */}
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={!profile || saving}
              onClick={onOpenMissingModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 disabled:opacity-50 cursor-pointer transition-colors"
              title="Đánh dấu thiếu chứng từ (Alt+M)"
            >
              <FileWarning size={13} className={isMissing ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'} />
              <span className="hidden sm:inline">{isMissing ? 'Bỏ thiếu HS' : 'Thiếu HS'}</span>
              <kbd className="hidden lg:inline text-[0.625rem] font-mono opacity-80 bg-slate-200 dark:bg-slate-900 text-slate-700 dark:text-slate-300 px-1 py-0.5 rounded">Alt+M</kbd>
            </button>

            <button
              type="button"
              disabled={!profile || saving}
              onClick={onOpenRejectModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/80 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800/80 disabled:opacity-50 cursor-pointer transition-colors"
              title="Từ chối hồ sơ (Alt+R)"
            >
              <span>Từ chối</span>
              <kbd className="hidden lg:inline text-[0.625rem] font-mono opacity-80 bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 px-1 py-0.5 rounded">Alt+R</kbd>
            </button>

            {approverCount >= 2 ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-bold shadow-xs">
                <CheckCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
                <span>Đã phê duyệt</span>
              </span>
            ) : isSelfSecondApproval ? (
              <button
                type="button"
                disabled
                title="Quy tắc 4-Eyes: Cán bộ phê duyệt lần 1 không được tự phê duyệt lần 2. Chờ cán bộ khác."
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 text-xs font-bold cursor-not-allowed opacity-75"
              >
                <ShieldCheck size={14} />
                <span>Chờ cán bộ khác</span>
              </button>
            ) : isMissing ? (
              <button
                type="button"
                disabled
                title="Không thể phê duyệt khi hồ sơ đang bị gắn nhãn Thiếu chứng từ"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 text-xs font-bold cursor-not-allowed opacity-75"
              >
                <span>Phê duyệt</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="bank-approve"
                disabled={!canApprove}
                onClick={onOpenApproveModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0c4a6e] hover:bg-[#073954] dark:bg-[#38bdf8] dark:hover:bg-[#7dd3fc] text-white dark:text-[#041c2c] text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title={approverCount === 1 ? 'Phê duyệt lần 2 (Alt+A)' : 'Phê duyệt lần 1 (Alt+A)'}
              >
                <CheckCircle2 size={14} />
                <span>{approverCount === 1 ? 'Phê duyệt (lần 2)' : 'Phê duyệt'}</span>
                <kbd className="hidden lg:inline text-[0.625rem] font-mono opacity-90 bg-[#073954] dark:bg-[#0284c7] text-sky-100 dark:text-white px-1 py-0.5 rounded">Alt+A</kbd>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StickyDecisionBar;

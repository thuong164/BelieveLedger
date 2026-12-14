import { useEffect, useState } from 'react';
import {
  X,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  FileWarning,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { XAIAnomalyDetail } from '../../../types';
import { api } from '../../../api/client';
import { fmtDate } from '../../../utils/format';
import MaskableAmount from '../../../components/ui/MaskableAmount';
import { XAI_TYPE_LABELS, CATEGORY_LABELS, HITL_ACTION_LABELS } from '../../../constants/labels';

export interface ExplainableAIPanelProps {
  isOpen: boolean;
  onClose: () => void;
  transactionId?: number | null;
  detail?: XAIAnomalyDetail | null;
  onActionResolved?: (action: string, message: string) => void;
}

export default function ExplainableAIPanel({
  isOpen,
  onClose,
  transactionId,
  detail: propDetail,
  onActionResolved,
}: ExplainableAIPanelProps) {
  const [data, setData] = useState<XAIAnomalyDetail | null>(propDetail || null);
  const [loading, setLoading] = useState<boolean>(!propDetail && Boolean(transactionId));
  const [resolvingAction, setResolvingAction] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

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

  useEffect(() => {
    if (propDetail) {
      setData(propDetail);
      setFeedbackMessage(null);
      return;
    }
    if (transactionId) {
      setLoading(true);
      setFeedbackMessage(null);
      api
        .getTransactionAnomalyXAI(transactionId)
        .then((res) => setData(res))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [transactionId, propDetail]);

  if (!isOpen) return null;

  const handleAction = async (action: 'confirm_classification' | 'reclassify_equity' | 'request_field_audit') => {
    if (!data) return;
    setResolvingAction(action);
    try {
      const res = await api.resolveTransactionAnomaly(data.transactionId, action);
      setFeedbackMessage(res.message);
      if (onActionResolved) {
        onActionResolved(action, res.message);
      }
    } catch (err) {
      setFeedbackMessage(err instanceof Error ? err.message : 'Không thể xử lý bất thường. Vui lòng thử lại.');
    } finally {
      setResolvingAction(null);
    }
  };

  const typeMeta = data ? XAI_TYPE_LABELS[data.anomalyType] || {
    title: 'Cảnh báo Bất Thường Dữ Liệu',
    severity: 'high' as const,
    color: 'text-amber-700 bg-amber-50 border-amber-200',
  } : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="xai-panel-title"
      onClick={onClose}
    >
      {/* Slide-Over Drawer Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl h-full flex flex-col bg-white dark:bg-[#0c111c] border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in slide-in-from-right duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0 shadow-xs">
              <BrainCircuit size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="xai-panel-title" className="text-base font-bold font-display text-slate-900 dark:text-slate-100 m-0">
                  Căn cứ phân loại giao dịch
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[0.625rem] font-bold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  <ShieldCheck size={11} /> Quy tắc đối soát
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Đối chiếu quy tắc đối soát và ghi nhận ý kiến xác nhận của chủ hộ.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng panel"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        {loading || !data ? (
          <div className="flex-1 p-6 space-y-4 animate-pulse">
            <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl" />
            <div className="h-40 bg-slate-100 dark:bg-slate-800 rounded-xl" />
            <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-xl" />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs sm:text-sm">
            {/* Transaction Overview Card */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[0.6875rem] font-bold uppercase text-slate-400 font-mono">
                      GD #{data.transactionId}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">•</span>
                    <span className="text-[0.6875rem] text-slate-500 font-mono">
                      {fmtDate(data.transactionDate)}
                    </span>
                  </div>
                  <strong className="text-slate-900 dark:text-slate-100 text-xs sm:text-sm block">
                    {data.description}
                  </strong>
                </div>

                <div className="text-right">
                  <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    <MaskableAmount amount={data.amount} />
                  </div>
                  <span className="text-[0.6875rem] font-semibold text-slate-500">
                    Phân loại: {CATEGORY_LABELS[data.category] || data.category}
                  </span>
                </div>
              </div>

              {/* Anomaly Badge & Score Banner */}
              <div className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${typeMeta?.color}`}>
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span className="font-bold text-xs">{typeMeta?.title}</span>
                </div>
                <div className="font-mono text-xs font-bold shrink-0">
                  Điểm nghi vấn: {(data.anomalyScore * 100).toFixed(0)}%
                </div>
              </div>
            </div>

            {/* Root Cause Natural Language Diagnosis */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 m-0 flex items-center gap-1.5">
                <ShieldAlert size={14} className="text-red-600" />
                Chẩn Đoán Nguyên Nhân Gốc (Root Cause Diagnosis)
              </h4>
              <div className="p-4 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/60 space-y-2">
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed m-0 font-medium">
                  {data.rootCauseDiagnosis}
                </p>
                <div className="pt-2 border-t border-red-200/60 dark:border-red-800/40 text-[0.6875rem] text-slate-600 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-300">Bằng chứng toán học: </strong>
                  {data.evidenceSummary}
                </div>
              </div>
            </div>

            {/* SHAP-Like Feature Importance Contribution Weights */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 m-0 flex items-center gap-1.5">
                  <Scale size={14} className="text-indigo-600" />
                  Mức độ tác động của các chỉ số rủi ro
                </h4>
                <span className="text-[0.6875rem] text-slate-400 font-mono">Trọng số giải trình</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                {data.featureWeights.map((fw, idx) => {
                  const isRiskIncreasing = fw.direction === 'risk_increasing';
                  const barWidth = Math.min(100, Math.abs(fw.contribution) * 150);

                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{fw.label}</span>
                        <span
                          className={`font-mono font-bold text-xs ${
                            isRiskIncreasing ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isRiskIncreasing ? `+${fw.contribution.toFixed(2)}` : fw.contribution.toFixed(2)}
                        </span>
                      </div>

                      {/* Bar Visualization */}
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isRiskIncreasing ? 'bg-red-500' : 'bg-emerald-600'}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      <div className="flex justify-between text-[0.625rem] text-slate-400">
                        <span>Baseline: {fw.baselineValue}</span>
                        <span>Thực tế: <strong className="text-slate-600 dark:text-slate-300">{fw.observedValue}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recommended Action & Regulatory Reference */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 m-0 flex items-center gap-1.5">
                <FileWarning size={14} className="text-emerald-600" />
                Hướng xử lý đề xuất
              </h4>
              <div className="p-3.5 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5">
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed m-0 font-medium">
                  {data.recommendedAction}
                </p>
                {data.regulatoryReference && (
                  <div className="text-[0.6875rem] text-emerald-800 dark:text-emerald-300 font-semibold pt-1">
                    Căn cứ pháp lý: {data.regulatoryReference}
                  </div>
                )}
              </div>
            </div>

            {/* Feedback Message Toast */}
            {feedbackMessage && (
              <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-100 border border-emerald-300 dark:border-emerald-700 flex items-center gap-2 text-xs font-semibold animate-in fade-in duration-200">
                <CheckCircle2 size={16} className="text-emerald-700 dark:text-emerald-300 shrink-0" />
                <span>{feedbackMessage}</span>
              </div>
            )}
          </div>
        )}

        {/* Interactive Human-In-The-Loop Action Bar Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
          <div className="text-[0.6875rem] font-bold uppercase text-slate-400 tracking-wider mb-1">
            Xác nhận phân loại từ chủ cơ sở:
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              disabled={Boolean(resolvingAction)}
              onClick={() => handleAction('confirm_classification')}
              className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors shadow-xs disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
            >
              <CheckCircle2 size={13} />
              <span>{HITL_ACTION_LABELS.CONFIRM_CLASSIFICATION.label}</span>
            </button>

            <button
              type="button"
              data-testid="xai-hitl-reclassify-equity"
              disabled={Boolean(resolvingAction)}
              onClick={() => handleAction('reclassify_equity')}
              className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 font-semibold text-xs transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
            >
              <span>{HITL_ACTION_LABELS.RECLASSIFY_EQUITY.label}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(resolvingAction)}
              onClick={() => handleAction('request_field_audit')}
              className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-semibold text-xs transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
            >
              <span>{HITL_ACTION_LABELS.REQUEST_FIELD_AUDIT.label}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

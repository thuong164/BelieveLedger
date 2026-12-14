import React from 'react';
import { Wallet, Lock, CheckCircle2, AlertTriangle } from 'lucide-react';
import MaskableAmount from '../ui/MaskableAmount';
import { LEGAL_REFS } from '../../constants/legal';
import { CIRCUIT_BREAKER_LABELS } from '../../constants/labels';

interface RepaymentStressTestPanelProps {
  circuitBreakerTriggered: boolean;
  circuitBreakerReason?: string | null;
  netMonthly: number;
  economicRegion: number;
  familyAllowance: number;
  fcfdsValue: number;
  seasonalHaircut: number;
  safeLimit: number;
  repaymentCapacity: number;
}

export const RepaymentStressTestPanel: React.FC<RepaymentStressTestPanelProps> = ({
  circuitBreakerTriggered,
  circuitBreakerReason,
  netMonthly,
  economicRegion,
  familyAllowance,
  fcfdsValue,
  seasonalHaircut,
  safeLimit,
  repaymentCapacity,
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
      {/* Tiêu đề & Trạng thái Circuit Breaker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
            <Wallet size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold font-display text-slate-900 dark:text-slate-100 m-0">
              {CIRCUIT_BREAKER_LABELS.SECTION_TITLE}
            </h3>
            <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400 m-0">
              {CIRCUIT_BREAKER_LABELS.SECTION_SUBTITLE}
            </p>
          </div>
        </div>

        <div>
          {circuitBreakerTriggered ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800">
              <Lock size={13} className="text-red-600 dark:text-red-400" />
              {CIRCUIT_BREAKER_LABELS.TRIGGERED_BADGE}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400" />
              {CIRCUIT_BREAKER_LABELS.READY_BADGE}
            </span>
          )}
        </div>
      </div>

      {circuitBreakerTriggered && (
        <div className="p-3.5 rounded-xl bg-red-50/80 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-900 dark:text-red-200 flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">{CIRCUIT_BREAKER_LABELS.ALERT_TITLE}</strong>
            <span className="text-[0.6875rem] text-red-800 dark:text-red-300">
              {circuitBreakerReason || CIRCUIT_BREAKER_LABELS.DEFAULT_TRIGGERED_REASON}
            </span>
          </div>
        </div>
      )}

      {/* Grid 4 thẻ bóc tách FCFDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase">
            Tiền Ròng Trung Bình (NCF)
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
            <MaskableAmount amount={netMonthly} />/th
          </div>
          <div className="text-[0.625rem] text-slate-400 mt-1">Tổng thu trừ tổng chi thực tế</div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase">
            Sinh Hoạt Gia Đình (Vùng {economicRegion})
          </div>
          <div className="text-lg font-bold font-mono text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
            -<MaskableAmount amount={familyAllowance} />/th
          </div>
          <div className="text-[0.625rem] text-slate-400 mt-1">Định mức {LEGAL_REFS.MINIMUM_WAGE_DECREE}</div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase">
            Dòng Tiền Tự Do FCFDS
          </div>
          <div
            className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
              fcfdsValue > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <MaskableAmount amount={fcfdsValue} />/th
          </div>
          <div className="text-[0.625rem] text-slate-400 mt-1">
            Đệm mùa vụ: -{(seasonalHaircut * 100).toFixed(0)}%
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase">
            Hạn Mức An Toàn 12T (Lvay)
          </div>
          <div className="text-lg font-bold font-mono text-indigo-700 dark:text-indigo-400 tabular-nums mt-0.5">
            <MaskableAmount amount={safeLimit} />
          </div>
          <div className="text-[0.625rem] text-slate-400 mt-1">
            RC: <MaskableAmount amount={repaymentCapacity} />/th (Hệ số 70%)
          </div>
        </div>
      </div>
    </div>
  );
};

export default RepaymentStressTestPanel;

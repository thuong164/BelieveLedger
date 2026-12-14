import React from 'react';
import { CheckCircle2, AlertTriangle, Lock, ShieldAlert } from 'lucide-react';
import MaskableAmount from '../ui/MaskableAmount';
import { SectionCard } from '../ui/ProductUI';
import { LEGAL_REFS } from '../../constants/legal';

interface LoanScenarioChipsProps {
  selectedLoanChip: number | 'max';
  onSelectChip: (value: number | 'max') => void;
  safeLimit: number;
  currentSelectedAmount: number;
  estimatedMonthlyInstallment: number;
  repaymentCapacity: number;
  circuitBreakerTriggered?: boolean;
  circuitBreakerReason?: string | null;
}

export const LoanScenarioChips: React.FC<LoanScenarioChipsProps> = ({
  selectedLoanChip,
  onSelectChip,
  safeLimit,
  currentSelectedAmount,
  estimatedMonthlyInstallment,
  repaymentCapacity,
  circuitBreakerTriggered = false,
  circuitBreakerReason,
}) => {
  const isLocked = circuitBreakerTriggered || safeLimit <= 0;

  return (
    <SectionCard
      title={isLocked ? 'Khả năng vay vốn & Chốt an toàn mạch ngắt' : 'Chọn nhanh nhu cầu vốn & Xem trước khoản trả góp'}
      description={
        isLocked
          ? 'Hệ thống kiểm định dòng tiền tự do (FCFDS) để bảo vệ hộ kinh doanh không rơi vào bẫy nợ quá sức.'
          : 'Ước tính số tiền gốc và lãi hàng tháng theo từng hạn mức vốn vay.'
      }
    >
      {isLocked ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/80 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 shrink-0 mt-0.5">
              <Lock size={18} />
            </div>
            <div className="space-y-1">
              <strong className="text-sm font-bold text-amber-950 dark:text-amber-200 block">
                Tạm Khóa Mô Phỏng Vay Vốn: Chốt An Toàn Mạch Ngắt (Circuit Breaker) Kích Hoạt
              </strong>
              <p className="text-xs text-amber-900/90 dark:text-amber-300/90 leading-relaxed m-0">
                {circuitBreakerReason || `Dòng tiền ròng vận hành âm hoặc không có thặng dư tự do (NCF ≤ 0 đ). Hệ thống tự động khóa cấp hạn mức tín chấp theo chuẩn Basel III & ${LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR} để bảo vệ an toàn thanh khoản cho cơ sở.`}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/90 dark:border-amber-900/50 space-y-2">
            <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5 m-0">
              <ShieldAlert size={14} className="text-amber-600 dark:text-amber-400" />
              Lộ trình 2 bước để khôi phục hạn mức tín dụng:
            </h5>
            <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 pl-4 list-disc m-0 leading-relaxed">
              <li>
                <strong>Bước 1: Kiểm soát chi phí định kỳ:</strong> Rà soát chi phí nhập hàng và chi phí vận hành để đưa Dòng Tiền Ròng (NCF) về mức thặng dư dương.
              </li>
              <li>
                <strong>Bước 2: Gia tăng giao dịch có mỏ neo:</strong> Khuyến khích thanh toán qua VietQR / Chuyển khoản ngân hàng (Tier 1A) để tạo đệm doanh thu đối soát liên tục trong tối thiểu 30 ngày.
              </li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: '30 Triệu', value: 30_000_000 },
              { label: '50 Triệu', value: 50_000_000 },
              { label: '100 Triệu', value: 100_000_000 },
              { label: 'Tối Đa', value: 'max' as const },
            ].map(chip => {
              const isSelected = selectedLoanChip === chip.value;
              const isOverSafe = chip.value !== 'max' && safeLimit > 0 && chip.value > safeLimit;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => onSelectChip(chip.value)}
                  className={`min-h-[48px] px-4 py-3 rounded-xl font-bold text-sm transition-colors duration-150 cursor-pointer flex flex-col items-center justify-center border ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-500/30'
                      : 'bg-surface hover:bg-surface-raised text-ink border-border'
                  }`}
                >
                  <span>{chip.label}</span>
                  {chip.value === 'max' && (
                    <span className={`text-[11px] font-mono mt-0.5 ${isSelected ? 'text-emerald-100' : 'text-muted'}`}>
                      <MaskableAmount amount={safeLimit} />
                    </span>
                  )}
                  {isOverSafe && !isSelected && (
                    <span className="text-[10px] text-amber-600 font-normal">Vượt hạn mức an toàn</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Bảng ước tính trả nợ theo gói đã chọn */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-muted">Khoản vốn dự kiến:</div>
              <div className="text-xl font-bold font-mono text-ink">
                <MaskableAmount amount={currentSelectedAmount} />
              </div>
              <div className="text-xs text-muted">
                Kỳ hạn vay ước tính: <strong>12 tháng</strong> (Lãi suất tham chiếu ~ 1.1%/tháng)
              </div>
            </div>

            <div className="sm:border-l border-slate-200 dark:border-slate-700 sm:pl-6 space-y-1">
              <div className="text-xs text-muted">Số tiền trả góp hàng tháng (Gốc + Lãi):</div>
              <div className={`text-xl font-bold font-mono ${
                estimatedMonthlyInstallment <= repaymentCapacity && repaymentCapacity > 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}>
                <MaskableAmount amount={estimatedMonthlyInstallment} /> / tháng
              </div>
              <div className="text-xs">
                {estimatedMonthlyInstallment <= repaymentCapacity && repaymentCapacity > 0 ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                    <CheckCircle2 size={14} /> Trong vùng chi trả an toàn của bạn
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400 font-semibold inline-flex items-center gap-1">
                    <AlertTriangle size={14} /> Vượt quá đệm dòng tiền an toàn (<MaskableAmount amount={repaymentCapacity} />/tháng)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </SectionCard>
  );
};

export default LoanScenarioChips;

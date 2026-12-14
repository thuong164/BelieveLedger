import React from 'react';
import { useDualMode } from '../../contexts/DualModeContext';
import { Store, ShieldCheck, Eye, EyeOff } from 'lucide-react';

export interface PrivacyShieldToggleProps {
  className?: string;
}

/**
 * Nút bật/tắt Chế độ Bảo Mật Số Tiền (Privacy Shield)
 * Dùng cho Global Topbar để che/hiện số dư trên mọi trang.
 */
export const PrivacyShieldToggle: React.FC<PrivacyShieldToggleProps> = ({ className = '' }) => {
  const { isPrivacyMasked, togglePrivacyMask } = useDualMode();

  return (
    <button
      type="button"
      data-testid="privacy-shield-toggle"
      onClick={togglePrivacyMask}
      className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[48px] sm:min-w-[48px] rounded-xl border transition-colors duration-150 cursor-pointer ${
        isPrivacyMasked
          ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-400 dark:border-amber-700 shadow-sm'
          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
      } ${className}`}
      title={isPrivacyMasked ? 'Đang bật chế độ bảo mật số tiền (Bấm để hiện)' : 'Ẩn số dư nhạy cảm'}
      aria-label={isPrivacyMasked ? 'Hiện số tiền' : 'Bảo mật số tiền hiển thị'}
    >
      {isPrivacyMasked ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );
};

export interface DualModeToggleProps {
  showPrivacyShield?: boolean;
  className?: string;
}

/**
 * Cụm Toggle Chuyển Chế Độ Kép (Cơ Bản vs Nâng Cao)
 * Dùng cục bộ (Contextual) tại PageHeader của các trang có 2 góc nhìn đối nghịch:
 * Dashboard, Passport, Transactions.
 */
export const DualModeToggle: React.FC<DualModeToggleProps> = ({
  showPrivacyShield = false,
  className = '',
}) => {
  const { mode, isPro, toggleMode } = useDualMode();

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {showPrivacyShield && <PrivacyShieldToggle />}

      <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700 min-h-[44px]">
        <button
          type="button"
          onClick={() => mode !== 'merchant' && toggleMode()}
          className={`flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer border-none ${
            !isPro
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-transparent'
          }`}
          title="Chế độ Cơ bản: Trực quan, tinh gọn cho Hộ kinh doanh"
        >
          <Store size={15} />
          <span>Cơ Bản</span>
        </button>

        <button
          type="button"
          onClick={() => mode !== 'pro' && toggleMode()}
          className={`flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer border-none ${
            isPro
              ? 'bg-blue-600 text-white shadow-xs' /* intentional-ai-blue */
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 bg-transparent'
          }`}
          title="Chế độ Nâng cao: Đầy đủ phân tích chuyên sâu & kiểm toán (Tự động hoàn nguyên sau 30 phút)"
        >
          <ShieldCheck size={15} />
          <span>Nâng Cao</span>
        </button>
      </div>
    </div>
  );
};

export default DualModeToggle;


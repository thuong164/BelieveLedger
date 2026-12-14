import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, ShieldCheck, Share2 } from 'lucide-react';
import { SectionCard } from '../../../components/ui/ProductUI';
import { FINANCE_PRESET_ITEMS, type FinanceShareSource } from '../../../constants/consent';
import { financeShareConsentUrl } from '../../../utils/consentShare';
import { LEGAL_REFS } from '../../../constants/legal';

type ShareWithBankCardProps = {
  from: FinanceShareSource;
  highlight?: React.ReactNode;
};

export default function ShareWithBankCard({ from, highlight }: ShareWithBankCardProps) {
  return (
    <SectionCard
      title="Chia sẻ với ngân hàng"
      description="Gói Tài chính gom các chỉ số bạn đang xem - ngân hàng chỉ thấy phần bạn chọn và có thể thu hồi bất cứ lúc nào."
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3 max-w-2xl">
          {highlight && (
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{highlight}</div>
          )}
          <div className="flex flex-wrap gap-2 pt-0.5">
            {FINANCE_PRESET_ITEMS.map(item => (
              <span
                key={item.key}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs"
              >
                <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
          <Link
            to={financeShareConsentUrl(from)}
            className="btn-primary min-h-[44px] px-6 text-sm font-bold inline-flex items-center justify-center gap-2 no-underline shadow-sm hover:shadow transition-colors active:scale-[0.98]"
          >
            <Building2 size={16} />
            Chia sẻ gói Tài chính
            <ArrowRight size={15} />
          </Link>
          <div className="flex items-center gap-1.5 text-[11px] text-muted font-medium">
            <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Ký số SHA-256 • Thu hồi quyền tức thì</span>
          </div>
        </div>
      </div>

      <p className="m-0 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 text-xs text-muted">
        <Share2 size={13} className="shrink-0" />
        <span>Tuân thủ {LEGAL_REFS.SHORT.LAW_91} - bạn chọn ngân hàng và thời hạn ủy quyền tại bước tiếp theo.</span>
      </p>
    </SectionCard>
  );
}

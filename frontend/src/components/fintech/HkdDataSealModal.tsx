import { useEffect } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Building2,
  TrendingUp,
  FileCheck2,
  Lock,
} from 'lucide-react';
import type { MetricAuditTrailData } from '../../types';
import { TRUST_TIER_LABELS } from '../../constants/labels';
import { LEGAL_REFS } from '../../constants/legal';

export interface HkdDataSealModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: MetricAuditTrailData | null;
  title?: string;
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

export default function HkdDataSealModal({
  isOpen,
  onClose,
  data,
  title = 'Chứng Nhận Niêm Phong Dữ Liệu Số',
}: HkdDataSealModalProps) {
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

  if (!isOpen || !data) return null;

  const meta = TRUST_TIER_LABELS[data.tier] || TRUST_TIER_LABELS['3'];

  // Data-driven calculations
  const totalAmount = data.sourcesBreakdown.reduce((sum, s) => sum + s.amount, 0);
  const anchorAmount = data.sourcesBreakdown
    .filter((s) => s.tier === '1A' || s.tier === '1B')
    .reduce((sum, s) => sum + s.amount, 0);
  const anchorPct =
    totalAmount > 0
      ? Math.round((anchorAmount / totalAmount) * 100)
      : data.sourcesBreakdown
          .filter((s) => s.tier === '1A' || s.tier === '1B')
          .reduce((sum, s) => sum + s.percentage, 0);

  const passedRulesCount = data.rulesExecuted.filter((r) => r.status === 'passed').length;
  const totalRulesCount = data.rulesExecuted.length;

  // Semantic Severity Mapping based on actual score
  const score = data.trustScore;
  const isHigh = score >= 75;
  const isMedium = score >= 60 && score < 75;

  const scoreTone = isHigh
    ? {
        text: 'text-emerald-700 dark:text-emerald-400',
        bgLight: 'bg-emerald-50 dark:bg-emerald-950/60',
        border: 'border-emerald-200 dark:border-emerald-800',
        badge: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
        cardBg: 'bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-300/70 dark:border-emerald-800/70',
        headerIconBg: 'bg-emerald-600 text-white',
        readinessStatus: 'Sẵn sàng thẩm định',
        readinessValue: 'Hồ sơ số hóa độc lập',
        readinessDesc: 'Dữ liệu mỏ neo vững chắc, đạt chuẩn thẩm định tín dụng.',
        rankLabel: 'Độ tin cậy mỏ neo cao (Dữ liệu Cấp 1 & 2)',
      }
    : isMedium
    ? {
        text: 'text-amber-700 dark:text-amber-400',
        bgLight: 'bg-amber-50 dark:bg-amber-950/60',
        border: 'border-amber-200 dark:border-amber-800',
        badge: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800',
        cardBg: 'bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border-amber-300/70 dark:border-amber-800/70',
        headerIconBg: 'bg-amber-600 text-white',
        readinessStatus: 'Cần củng cố mỏ neo',
        readinessValue: 'Cần bổ sung chứng từ',
        readinessDesc: 'Nên bổ sung thêm hóa đơn điện tử hoặc sao kê ngân hàng đối soát.',
        rankLabel: 'Độ tin cậy mỏ neo trung bình (Cần bổ sung)',
      }
    : {
        text: 'text-rose-600 dark:text-rose-400',
        bgLight: 'bg-rose-50 dark:bg-rose-950/60',
        border: 'border-rose-200 dark:border-rose-800',
        badge: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800',
        cardBg: 'bg-gradient-to-br from-rose-500/10 via-rose-500/5 to-transparent border-rose-300/70 dark:border-rose-900/70',
        headerIconBg: 'bg-rose-600 text-white',
        readinessStatus: 'Dưới chuẩn khuyến nghị',
        readinessValue: 'Chưa đạt chuẩn thẩm định',
        readinessDesc: 'Thiếu mỏ neo đối soát độc lập; cần củng cố nguồn trước khi nộp hồ sơ.',
        rankLabel: 'Mỏ neo cơ bản (Cần kiểm soát rủi ro)',
      };

  // Context-aware pillar metrics
  const getPillarConfigs = () => {
    switch (data.metricKey) {
      case 'tax_readiness':
        return {
          p1Title: 'Hóa đơn eTax CQT',
          p1Icon: FileCheck2,
          p1Value: `${anchorPct}%`,
          p1Desc: 'Tỷ trọng hóa đơn điện tử có mã CQT theo TT 78/2021.',
          p2Title: 'Đối soát 6 quy tắc',
          p2Icon: CheckCircle2,
          p2Value: `${passedRulesCount}/${totalRulesCount} quy tắc`,
          p2Desc: 'Chuẩn hóa số liệu doanh thu và chi phí theo TT 152/2025.',
          p3Title: scoreTone.readinessStatus,
          p3Icon: TrendingUp,
          p3Value: scoreTone.readinessValue,
          p3Desc: scoreTone.readinessDesc,
        };
      case 'repayment_capacity':
      case 'safe_credit_limit':
        return {
          p1Title: 'Nguồn tiền mỏ neo',
          p1Icon: Building2,
          p1Value: data.formattedValue,
          p1Desc: isHigh
            ? 'Khả năng trả nợ an toàn sau dự phòng sinh hoạt tối thiểu.'
            : isMedium
            ? 'Khả năng trả nợ thận trọng theo dòng tiền ròng.'
            : 'Khóa hạn mức do dòng tiền âm hoặc chốt rủi ro.',
          p2Title: 'Đối soát 6 quy tắc',
          p2Icon: CheckCircle2,
          p2Value: `${passedRulesCount}/${totalRulesCount} quy tắc`,
          p2Desc: 'Kiểm soát khả năng trả nợ theo chuẩn ngân hàng thương mại.',
          p3Title: scoreTone.readinessStatus,
          p3Icon: TrendingUp,
          p3Value: scoreTone.readinessValue,
          p3Desc: scoreTone.readinessDesc,
        };
      default:
        return {
          p1Title: 'Nguồn tiền mỏ neo',
          p1Icon: Building2,
          p1Value: `${anchorPct}%`,
          p1Desc: 'Dòng tiền đối soát từ sao kê ngân hàng và hóa đơn eTax.',
          p2Title: 'Đối soát 6 quy tắc',
          p2Icon: CheckCircle2,
          p2Value: `${passedRulesCount}/${totalRulesCount} quy tắc`,
          p2Desc: 'Kiểm tra đối soát tam giác kế toán và thuế.',
          p3Title: scoreTone.readinessStatus,
          p3Icon: TrendingUp,
          p3Value: scoreTone.readinessValue,
          p3Desc: scoreTone.readinessDesc,
        };
    }
  };
  const pillars = getPillarConfigs();
  const P1Icon = pillars.p1Icon;
  const P2Icon = pillars.p2Icon;
  const P3Icon = pillars.p3Icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hkd-data-seal-title"
      onClick={onClose}
    >
      {/* Modal Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Certificate Style Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl ${scoreTone.headerIconBg} flex items-center justify-center shrink-0 shadow-md`}>
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="hkd-data-seal-title" className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100 m-0">
                  {title}
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[0.6875rem] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono border border-slate-200 dark:border-slate-700">
                  #BL-PASSPORT-2026
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Chỉ báo: <strong className="text-slate-900 dark:text-slate-200">{data.metricName}</strong> • Giá trị: <span className={`font-mono font-bold ${scoreTone.text}`}>{data.formattedValue}</span>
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

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm">
          {/* Main Trust Scorecard with Semantic Dynamic Palette */}
          <div className={`p-5 rounded-2xl border space-y-3 ${scoreTone.cardBg}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${scoreTone.badge}`}>
                  <ShieldCheck size={13} /> {scoreTone.rankLabel}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Chứng nhận niêm phong nguồn dữ liệu gốc
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Dữ liệu chỉ số đã được niêm phong mật mã và đối soát với các mỏ neo tài chính độc lập.
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0 bg-white/90 dark:bg-slate-900/90 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <span className="text-[0.6875rem] uppercase font-bold text-slate-400 block">Điểm tin cậy</span>
                <span className={`text-2xl sm:text-3xl font-mono font-bold ${scoreTone.text}`}>
                  {data.trustScore.toFixed(1)}<span className="text-xs text-slate-400 font-sans">/100</span>
                </span>
              </div>
            </div>

            {/* 3 Practical HKD Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800">
                <div className={`flex items-center gap-2 ${scoreTone.text} mb-1`}>
                  <P1Icon size={16} />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{pillars.p1Title}</span>
                </div>
                <div className={`text-base sm:text-lg font-bold font-mono ${scoreTone.text}`}>
                  {pillars.p1Value}
                </div>
                <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-0.5">
                  {pillars.p1Desc}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800">
                <div className={`flex items-center gap-2 ${scoreTone.text} mb-1`}>
                  <P2Icon size={16} />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{pillars.p2Title}</span>
                </div>
                <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-slate-100">
                  {pillars.p2Value}
                </div>
                <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-0.5">
                  {pillars.p2Desc}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800">
                <div className={`flex items-center gap-2 ${scoreTone.text} mb-1`}>
                  <P3Icon size={16} />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{pillars.p3Title}</span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {pillars.p3Value}
                </div>
                <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-0.5">
                  {pillars.p3Desc}
                </p>
              </div>
            </div>
          </div>

          {/* Cryptographic Data Seal Badge */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock size={16} className="text-slate-700 dark:text-slate-300" />
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                  Con Dấu Mật Mã Niêm Phong Sổ Cái
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
                ĐÃ KHÓA SỔ CÁI MẬT MÃ
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Clock size={13} />
                  Thời điểm đóng dấu niêm phong:
                </span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {formatAuditTimestamp(data.ingestionTimestamp)}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-slate-600 dark:text-slate-400" />
                  Cơ chế bảo chứng toàn vẹn:
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Sổ cái mỏ neo RFC 6962 & SHA-256
                </span>
              </div>
            </div>
          </div>

          {/* Legal Citations & Privacy Rights */}
          <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <FileCheck2 size={15} className="text-slate-700 dark:text-slate-300" />
              Căn cứ pháp lý & Bảo vệ dữ liệu cá nhân:
            </h4>
            <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 pl-5 list-disc leading-relaxed">
              <li>
                <strong>{LEGAL_REFS.DATA_PROTECTION}:</strong> Dữ liệu chỉ được chia sẻ khi bạn kích hoạt ủy quyền tại Consent Hub. Bạn có quyền thu hồi ủy quyền bất kỳ lúc nào.
              </li>
              <li>
                <strong>{LEGAL_REFS.OPEN_API_TECHNICAL}:</strong> Ngân hàng kết nối thẩm định dữ liệu tuân thủ chuẩn Open API và bảo mật phiên trực tuyến.
              </li>
              <li>
                <strong>{LEGAL_REFS.SHORT.E_TRANSACTION_SHORT} & {LEGAL_REFS.SHORT.CIRCULAR_152_SHORT}:</strong> Giá trị pháp lý của thông điệp dữ liệu điện tử và chế độ sổ kế toán hộ kinh doanh.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 gap-3">
          <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
            Cấp độ mỏ neo: <strong>{meta.tier}</strong> • {meta.name}
          </div>

          <div className="flex items-center justify-end w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold text-xs transition-colors duration-150 shadow-xs cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

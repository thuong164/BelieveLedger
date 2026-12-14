import React, { useState, useEffect } from 'react';
import { BookOpen, Check, X } from 'lucide-react';
import { LEGAL_REFS } from '../../../constants/legal';
import { TAX_INDUSTRY_GROUP_LIST, type TaxIndustryGroupMeta } from '../../../constants/labels';

export type IndustryGroupOption = TaxIndustryGroupMeta;
export const INDUSTRY_GROUPS: TaxIndustryGroupMeta[] = TAX_INDUSTRY_GROUP_LIST;

interface IndustryGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selectedKey: string) => void;
  initialKey?: string;
  isProcessing?: boolean;
}

export const IndustryGroupModal: React.FC<IndustryGroupModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  initialKey = 'manufacturing_transport_fb',
  isProcessing = false,
}) => {
  const normalizedInitial = initialKey === 'services_fb' ? 'manufacturing_transport_fb' : initialKey;
  const [selectedKey, setSelectedKey] = useState<string>(normalizedInitial);

  // Lắng nghe phím Escape để đóng modal an toàn
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isProcessing, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="industry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          disabled={isProcessing}
          className="absolute top-3 right-3 min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Đóng modal"
        >
          <X size={20} />
        </button>

        <div className="flex items-start gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 shrink-0">
            <BookOpen size={24} />
          </div>
          <div className="flex-1 pr-6">
            <h3 id="industry-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
              Chọn Nhóm Ngành Xuất Sổ S2a-HKD
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Theo quy định tại {LEGAL_REFS.TAX_RATES_BY_INDUSTRY}, {LEGAL_REFS.FORM_S2A} & {LEGAL_REFS.TAX_THRESHOLD_1B}, hộ kinh doanh có doanh thu trên 1 tỷ đồng nộp thuế theo tỷ lệ % doanh thu theo từng nhóm ngành.
            </p>
          </div>
        </div>

        {/* Danh sách 4 nhóm ngành */}
        <div className="my-4 space-y-2.5 overflow-y-auto pr-1 flex-1">
          {INDUSTRY_GROUPS.map((grp) => {
            const isSelected = selectedKey === grp.key;
            return (
              <div
                key={grp.key}
                onClick={() => setSelectedKey(grp.key)}
                className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 min-h-[64px] ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div
                  className={`mt-1 min-h-[24px] min-w-[24px] rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                  }`}
                >
                  {isSelected && <Check size={14} strokeWidth={3} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{grp.name}</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold shrink-0">
                      Thuế: {grp.totalRate}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-normal">{grp.description}</p>
                  <div className="mt-1 text-[0.6875rem] text-slate-500 dark:text-slate-400 font-mono">
                    Thuế GTGT: {grp.vatRate} • Thuế TNCN: {grp.pitRate}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 2 nút hành động >= 48px */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="flex-1 min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
          >
            HỦY
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selectedKey)}
            disabled={isProcessing}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            {isProcessing ? 'ĐANG XUẤT SỔ...' : 'XÁC NHẬN & XUẤT SỔ'}
          </button>
        </div>
      </div>
    </div>
  );
};


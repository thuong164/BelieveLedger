import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, AlertTriangle, FileWarning, CheckCircle2, ArrowRight } from 'lucide-react';
import { useBankProfiles } from '../../hooks/useBankProfiles';
import { useRecentProfiles } from '../../hooks/useRecentProfiles';
import { initials, type BankProfile } from '../../pages/bank/shared';
import { fmtVND } from '../../utils/format';

export interface BankCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  activeOrgId?: string | number;
}

export function BankCommandPalette({ isOpen, onClose, activeOrgId }: BankCommandPaletteProps) {
  const navigate = useNavigate();
  const { profiles, loading } = useBankProfiles(activeOrgId, { enabled: isOpen });
  const { addRecentProfile } = useRecentProfiles(activeOrgId);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Focus trap & Escape handling (WCAG 2.1)
  useEffect(() => {
    if (!isOpen) return;

    const handleFocusTrap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleFocusTrap);
    return () => window.removeEventListener('keydown', handleFocusTrap);
  }, [isOpen, onClose]);

  // Return focus on close (WCAG 2.1)
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setSelectedIndex(0);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 30);
      return () => clearTimeout(timer);
    } else {
      previousActiveElement.current?.focus?.();
    }
  }, [isOpen]);

  // Lock body scroll when palette is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return profiles.slice(0, 8);
    return profiles
      .filter((p) => {
        const name = (p.owner.name || '').toLowerCase();
        const business = (p.owner.business || '').toLowerCase();
        const tax = (p.owner.tax_code || '').toLowerCase();
        return name.includes(q) || business.includes(q) || tax.includes(q);
      })
      .slice(0, 10);
  }, [profiles, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filtered.length]);

  const selectProfile = (p: BankProfile) => {
    const passport = p.passport as Record<string, unknown> | null;
    const hasAnomaly = Boolean(
      (p.risk_alerts?.length || 0) > 0 ||
      (passport?.risk_indicators && Object.values(passport.risk_indicators as Record<string, boolean>).some(Boolean))
    );
    addRecentProfile({
      id: p.owner.id,
      name: p.owner.name,
      business: p.owner.business,
      taxCode: p.owner.tax_code,
      hasRiskAlert: hasAnomaly,
      missingDocs: Boolean(p.review?.marked_missing_documents),
    });
    onClose();
    navigate(`/bank/profiles/${p.owner.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : 0));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filtered.length - 1));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        selectProfile(filtered[selectedIndex]);
      }
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector(`[data-index="${selectedIndex}"]`) as HTMLElement | null;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm hồ sơ hộ kinh doanh"
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="w-full max-w-xl bg-white dark:bg-[#0c111c] border border-slate-300 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search header */}
        <div className="flex items-center px-4 py-3 border-b border-slate-200 dark:border-slate-800 gap-3">
          <Search size={18} className="text-portal-text shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm hồ sơ theo tên chủ hộ, tên HKD, mã số thuế..."
            className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer border-none bg-transparent"
            aria-label="Đóng bảng tìm kiếm"
          >
            <X size={18} />
          </button>
        </div>

        {/* Results list */}
        <div ref={listRef} className="overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/60 max-h-96">
          {loading && profiles.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">Đang tải danh mục hồ sơ...</div>
          ) : filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Không tìm thấy hồ sơ phù hợp trong phạm vi ủy quyền hiện tại.
            </div>
          ) : (
            filtered.map((p, idx) => {
              const isSelected = idx === selectedIndex;
              const passport = p.passport as Record<string, unknown> | null;
              const hasAnomaly = Boolean(
                (p.risk_alerts?.length || 0) > 0 ||
                (passport?.risk_indicators && Object.values(passport.risk_indicators as Record<string, boolean>).some(Boolean))
              );
              const isMissing = Boolean(p.review?.marked_missing_documents);
              const safeLimit = passport?.safe_credit_limit;

              return (
                <div
                  key={p.owner.id}
                  data-index={idx}
                  onClick={() => selectProfile(p)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-portal-light text-portal-text'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-portal-badge-bg border border-portal-badge-border text-portal-badge-text font-bold flex items-center justify-center text-xs shrink-0">
                      {initials(p.owner.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm truncate">
                        {p.owner.business || p.owner.name}
                      </div>
                      <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <span>{p.owner.name}</span>
                        {p.owner.tax_code && <span className="font-mono">MST: {p.owner.tax_code}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 pl-2">
                    {typeof safeLimit === 'number' && (
                      <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 hidden sm:inline">
                        {fmtVND(safeLimit)}
                      </span>
                    )}

                    {hasAnomaly ? (
                      <span className="inline-flex items-center gap-1 text-[0.625rem] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 px-2 py-0.5 rounded-full border border-red-200 dark:border-red-800">
                        <AlertTriangle size={10} /> Cảnh báo
                      </span>
                    ) : isMissing ? (
                      <span className="inline-flex items-center gap-1 text-[0.625rem] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                        <FileWarning size={10} /> Thiếu HS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 size={10} /> Sẵn sàng
                      </span>
                    )}

                    <ArrowRight size={14} className={isSelected ? 'text-portal-text' : 'text-slate-300 dark:text-slate-600'} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[0.6875rem] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span><kbd className="font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-1 py-0.5 rounded text-[0.625rem]">↑↓</kbd> Di chuyển</span>
            <span><kbd className="font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-1 py-0.5 rounded text-[0.625rem]">Enter</kbd> Chọn</span>
            <span><kbd className="font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-1 py-0.5 rounded text-[0.625rem]">Esc</kbd> Đóng</span>
          </div>
          <span className="text-[0.625rem]">Chỉ hiển thị hồ sơ đã ủy quyền</span>
        </div>
      </div>
    </div>
  );
}

export default BankCommandPalette;

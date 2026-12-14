import { useEffect } from 'react';

export interface UnderwriterHotkeysOptions {
  onApprove?: () => void;
  onReject?: () => void;
  onMarkMissing?: () => void;
  onPrevProfile?: () => void;
  onNextProfile?: () => void;
  onPrint?: () => void;
  onCloseModal?: () => void;
  isModalOpen?: boolean;
  disabled?: boolean;
}

export function useUnderwriterHotkeys({
  onApprove,
  onReject,
  onMarkMissing,
  onPrevProfile,
  onNextProfile,
  onPrint,
  onCloseModal,
  isModalOpen = false,
  disabled = false,
}: UnderwriterHotkeysOptions) {
  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. IME composing check (IME Telex / VNI safety)
      if (e.isComposing || e.keyCode === 229 || e.defaultPrevented) return;

      // 2. Escape: always handled to close modals
      if (e.key === 'Escape') {
        if (isModalOpen && onCloseModal) {
          e.preventDefault();
          onCloseModal();
        }
        return;
      }

      // 3. Form input / editable / textbox exclusion
      const target = e.target as HTMLElement | null;
      if (
        target && (
          target.isContentEditable ||
          (typeof target.closest === 'function' &&
            Boolean(
              target.closest(
                'input, textarea, select, [contenteditable], [role="textbox"], [role="combobox"], [role="searchbox"]'
              )
            ))
        )
      ) {
        return; // Đang gõ văn bản -> Bỏ qua phím tắt
      }

      // 4. If any modal is open, block all other action hotkeys
      if (isModalOpen) return;

      // 5. Ctrl+P / Cmd+P for Print Memo
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P' || e.code === 'KeyP')) {
        if (onPrint) {
          e.preventDefault();
          onPrint();
        }
        return;
      }

      // 6. Navigation keys: '[' and ']'
      if (!e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (e.key === '[' || e.code === 'BracketLeft') {
          if (onPrevProfile) {
            e.preventDefault();
            onPrevProfile();
          }
          return;
        }
        if (e.key === ']' || e.code === 'BracketRight') {
          if (onNextProfile) {
            e.preventDefault();
            onNextProfile();
          }
          return;
        }
      }

      // 7. Modifiers: Alt + Key (macOS Option + Key safe via e.code)
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const key = e.key.toLowerCase();
        if (key === 'a' || e.code === 'KeyA') {
          if (onApprove) {
            e.preventDefault();
            onApprove();
          }
        } else if (key === 'r' || e.code === 'KeyR') {
          if (onReject) {
            e.preventDefault();
            onReject();
          }
        } else if (key === 'm' || e.code === 'KeyM') {
          if (onMarkMissing) {
            e.preventDefault();
            onMarkMissing();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    onApprove,
    onReject,
    onMarkMissing,
    onPrevProfile,
    onNextProfile,
    onPrint,
    onCloseModal,
    isModalOpen,
    disabled,
  ]);
}

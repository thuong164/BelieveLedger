import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import gsap from 'gsap';

export type ToastVariant = 'success' | 'error' | 'warning';

export interface ToastOptions {
  message: string;
  variant?: ToastVariant;
}

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastItemProps {
  item: ToastItem;
  onDismiss: (id: string) => void;
}

function ToastItemView({ item, onDismiss }: ToastItemProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const dismissRef = useRef(false);

  const handleDismiss = useCallback(() => {
    if (dismissRef.current) return;
    dismissRef.current = true;

    if (elRef.current) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        onDismiss(item.id);
      } else {
        gsap.to(elRef.current, {
          y: 12,
          opacity: 0,
          duration: 0.2,
          ease: 'power2.in',
          onComplete: () => onDismiss(item.id),
        });
      }
    } else {
      onDismiss(item.id);
    }
  }, [item.id, onDismiss]);

  useEffect(() => {
    const el = elRef.current;
    if (el) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      } else {
        gsap.fromTo(
          el,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }
        );
      }
    }

    const timer = setTimeout(() => {
      handleDismiss();
    }, 4000);

    return () => clearTimeout(timer);
  }, [handleDismiss]);

  const variantStyles = {
    success:
      'border-emerald-500/30 bg-emerald-50 text-emerald-900 dark:border-emerald-700/50 dark:bg-emerald-950/95 dark:text-emerald-100 shadow-emerald-900/10',
    error:
      'border-rose-500/30 bg-rose-50 text-rose-900 dark:border-rose-700/50 dark:bg-rose-950/95 dark:text-rose-100 shadow-rose-900/10',
    warning:
      'border-amber-500/30 bg-amber-50 text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/95 dark:text-amber-100 shadow-amber-900/10',
  }[item.variant];

  const IconComponent = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
  }[item.variant];

  const iconColors = {
    success: 'text-emerald-600 dark:text-emerald-400',
    error: 'text-rose-600 dark:text-rose-400',
    warning: 'text-amber-600 dark:text-amber-400',
  }[item.variant];

  return (
    <div
      ref={elRef}
      role="alert"
      className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md transition-shadow ${variantStyles}`}
    >
      <IconComponent size={18} className={`shrink-0 ${iconColors}`} />
      <span className="flex-1 text-xs sm:text-sm leading-relaxed">{item.message}</span>
      <button
        type="button"
        onClick={handleDismiss}
        className="shrink-0 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 focus:outline-none"
        aria-label="Đóng thông báo"
      >
        <X size={15} />
      </button>
    </div>
  );
}

export function ToastContainerComponent({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm w-[calc(100vw-2.5rem)] flex-col gap-2.5"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <ToastItemView key={toast.id} item={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (opts: string | ToastOptions, variantOrUndefined?: ToastVariant) => {
      const message = typeof opts === 'string' ? opts : opts.message;
      const variant =
        typeof opts === 'object' && opts.variant
          ? opts.variant
          : variantOrUndefined || 'error';
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
    },
    []
  );

  const ToastContainer = useCallback(
    () => <ToastContainerComponent toasts={toasts} onDismiss={dismissToast} />,
    [toasts, dismissToast]
  );

  return { showToast, ToastContainer };
}

export default useToast;

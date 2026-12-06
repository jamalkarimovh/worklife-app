import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalSheetProps {
  open?: boolean;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  headerClassName?: string;
  panelClassName?: string;
  closeLabel?: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

export function ModalSheet({
  open = true,
  title,
  subtitle,
  icon,
  headerClassName = '',
  panelClassName = 'border-slate-200 dark:border-slate-700',
  closeLabel = 'Bağla',
  onClose,
  footer,
  children,
}: ModalSheetProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5 sm:p-4 pb-[calc(0.625rem+env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full max-w-md rounded-2xl bg-white dark:bg-[#1E293B] border shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] ${panelClassName}`}
      >
        <div
          className={`px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 ${headerClassName}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="shrink-0">{icon}</span>}
            <div className="min-w-0">
              <h3
                id={titleId}
                className="font-display text-sm font-extrabold text-slate-900 dark:text-white truncate"
              >
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="min-w-10 min-h-10 -mr-1.5 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div data-wl-scroll-target="true" className="p-4 overflow-y-auto flex-1 min-h-0">
          {children}
        </div>

        {footer && (
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

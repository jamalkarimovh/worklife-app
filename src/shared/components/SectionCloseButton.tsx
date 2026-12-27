import { X } from 'lucide-react';

interface SectionCloseButtonProps {
  onClick: () => void;
  label?: string;
  testId?: string;
  variant?: 'dark' | 'adaptive';
  className?: string;
}

export function SectionCloseButton({
  onClick,
  label = 'Bağla',
  testId = 'section-close-x-btn',
  variant = 'adaptive',
  className = '',
}: SectionCloseButtonProps) {
  const toneClass =
    variant === 'dark'
      ? 'bg-slate-800/90 hover:bg-rose-600/90 border border-slate-600/70 hover:border-rose-400 text-slate-100 hover:text-white'
      : 'bg-slate-100 hover:bg-rose-500 border border-slate-300/80 hover:border-rose-500 text-slate-700 hover:text-white dark:bg-slate-800/90 dark:hover:bg-rose-600/90 dark:border-slate-600/80 dark:text-slate-100 dark:hover:text-white';

  return (
    <button
      type="button"
      data-testid={testId}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      title={label}
      className={`!min-w-0 !min-h-0 w-8 h-8 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-xs ${toneClass} ${className}`}
    >
      <X className="w-4 h-4 stroke-[2.5]" />
    </button>
  );
}

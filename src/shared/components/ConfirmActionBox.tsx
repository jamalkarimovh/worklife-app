interface ConfirmActionBoxProps {
  promptText: string;
  confirmText: string;
  cancelText: string;
  confirmTestId?: string;
  cancelTestId?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionBox({
  promptText,
  confirmText,
  cancelText,
  confirmTestId,
  cancelTestId,
  onConfirm,
  onCancel,
}: ConfirmActionBoxProps) {
  return (
    <div className="flex-1 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2">
      <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">{promptText}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          data-testid={confirmTestId}
          onClick={onConfirm}
          className="min-h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
        >
          {confirmText}
        </button>
        <button
          type="button"
          data-testid={cancelTestId}
          onClick={onCancel}
          className="min-h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
        >
          {cancelText}
        </button>
      </div>
    </div>
  );
}

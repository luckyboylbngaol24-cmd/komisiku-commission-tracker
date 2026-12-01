import { useEffect } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Batal',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-6 backdrop-blur-[4px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        className="w-full max-w-[320px] overflow-hidden rounded-[22px] border border-black/[0.06] bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/[0.1] dark:bg-[#1E1E20]/95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-4 text-center">
          <h3
            id="confirm-dialog-title"
            className="text-[17px] font-semibold tracking-tight text-slate-900 dark:text-white"
          >
            {title}
          </h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600 dark:text-[#98989D]">
            {description}
          </p>
        </div>

        <div className="grid grid-cols-2 border-t border-black/[0.08] dark:border-white/[0.1]">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="border-r border-black/[0.08] py-3.5 text-[15px] font-medium text-slate-600 transition active:bg-black/5 disabled:opacity-50 dark:border-white/[0.1] dark:text-[#D1D1D6] dark:active:bg-white/5"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={[
              'py-3.5 text-[15px] font-semibold transition active:bg-black/5 disabled:opacity-50 dark:active:bg-white/5',
              destructive
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400',
            ].join(' ')}
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

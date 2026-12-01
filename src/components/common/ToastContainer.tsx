import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastItem } from '../../hooks/useToast';

interface ToastContainerProps {
  toast: ToastItem | null;
  onDismiss: () => void;
}

export function ToastContainer({ toast, onDismiss }: ToastContainerProps) {
  if (!toast) return null;

  const icon =
    toast.tone === 'success' ? (
      <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
    ) : toast.tone === 'warning' ? (
      <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-500 dark:text-amber-400" />
    ) : toast.tone === 'error' ? (
      <XCircle className="h-4.5 w-4.5 shrink-0 text-red-500 dark:text-red-400" />
    ) : (
      <Info className="h-4.5 w-4.5 shrink-0 text-sky-500 dark:text-sky-400" />
    );

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[max(14px,env(safe-area-inset-top))]"
    >
      <div className="animate-toast pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-2xl border border-black/[0.08] bg-white/95 px-4 py-3 shadow-[0_12px_36px_-10px_rgba(0,0,0,0.20)] backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#242426]/95 dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)]">
        {icon}
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-semibold leading-tight text-slate-900 dark:text-white">
            {toast.message}
          </p>
          {toast.detail && (
            <p className="mt-0.5 text-[12px] leading-snug text-slate-500 dark:text-[#98989D]">
              {toast.detail}
            </p>
          )}
        </div>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="shrink-0 rounded-lg bg-emerald-500/12 px-2.5 py-1.5 text-[12px] font-semibold text-emerald-700 transition active:scale-95 dark:bg-emerald-400/15 dark:text-emerald-300"
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="shrink-0 rounded-full p-1 text-slate-400 hover:text-slate-600 dark:text-[#7C7C82] dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

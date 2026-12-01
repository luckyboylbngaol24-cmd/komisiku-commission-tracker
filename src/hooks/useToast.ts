import { useCallback, useRef, useState } from 'react';

export type ToastTone = 'success' | 'warning' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  detail?: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

export function useToast() {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (
      message: string,
      options?: {
        detail?: string;
        tone?: ToastTone;
        durationMs?: number;
        actionLabel?: string;
        onAction?: () => void;
      },
    ) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToast({
        id,
        message,
        detail: options?.detail,
        tone: options?.tone ?? 'success',
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      });

      const duration = options?.durationMs ?? (options?.onAction ? 4500 : 2800);
      timerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
        timerRef.current = null;
      }, duration);
    },
    [],
  );

  return { toast, showToast, dismissToast };
}

import { Moon, Sun } from 'lucide-react';
import type { ShiftType } from '../../types/transaction';

interface ShiftBadgeProps {
  shift: ShiftType;
  compact?: boolean;
}

export function ShiftBadge({ shift, compact = false }: ShiftBadgeProps) {
  const isMorning = shift === 'pagi';
  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full font-medium whitespace-nowrap',
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]',
        isMorning
          ? 'bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'
          : 'bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300',
      ].join(' ')}
    >
      {isMorning ? (
        <Sun className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={2.2} />
      ) : (
        <Moon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={2.2} />
      )}
      {isMorning ? 'Shift Pagi' : 'Shift Malam'}
    </span>
  );
}

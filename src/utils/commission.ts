import type { ShiftCalculation, ShiftType } from '../types/transaction';

export const SHIFT_RULES = {
  pagi: {
    label: 'Shift Pagi',
    shortLabel: 'Pagi',
    startTime: '09:00',
    endTime: '16:59',
    startMinutes: 9 * 60, // 540
    endMinutes: 16 * 60 + 59, // 1019
    commission: 100_000,
  },
  malam: {
    label: 'Shift Malam',
    shortLabel: 'Malam',
    startTime: '17:00',
    endTime: '21:00',
    startMinutes: 17 * 60, // 1020
    endMinutes: 21 * 60, // 1260
    commission: 150_000,
  },
} as const;

export const OPERATIONAL_HOURS_TEXT = '09:00–21:00 WIB';

/** Parse HH:mm into minutes since 00:00. Returns null if invalid format. */
export function parseTimeToMinutes(timeStr: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/**
 * Automatically determine shift and commission amount from patient handling time (24h HH:mm).
 * - 09:00–16:59 => Shift Pagi, Rp100.000
 * - 17:00–21:00 => Shift Malam, Rp150.000
 * - Outside 09:00–21:00 => Invalid, do NOT auto-populate commission.
 */
export function calculateShiftFromTime(timeStr: string): ShiftCalculation {
  const totalMinutes = parseTimeToMinutes(timeStr);
  if (totalMinutes === null) {
    return {
      isValid: false,
      shift: null,
      commission_amount: null,
      reason: 'Format waktu tidak valid. Gunakan format 24 jam (HH:mm).',
    };
  }

  if (
    totalMinutes >= SHIFT_RULES.pagi.startMinutes &&
    totalMinutes <= SHIFT_RULES.pagi.endMinutes
  ) {
    return {
      isValid: true,
      shift: 'pagi',
      commission_amount: SHIFT_RULES.pagi.commission,
    };
  }

  if (
    totalMinutes >= SHIFT_RULES.malam.startMinutes &&
    totalMinutes <= SHIFT_RULES.malam.endMinutes
  ) {
    return {
      isValid: true,
      shift: 'malam',
      commission_amount: SHIFT_RULES.malam.commission,
    };
  }

  return {
    isValid: false,
    shift: null,
    commission_amount: null,
    reason: `Waktu ${timeStr} di luar jam operasional klinik (${OPERATIONAL_HOURS_TEXT}). Komisi tidak diisi otomatis.`,
  };
}

export function getShiftLabel(shift: ShiftType): string {
  return SHIFT_RULES[shift].label;
}

export function getDefaultCommissionForShift(shift: ShiftType): number {
  return SHIFT_RULES[shift].commission;
}

/** Format integer number as Rupiah without decimals, e.g. 'Rp100.000' */
export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const absFormatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));
  return safe < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

/** Compact Rupiah for chart Y-axis / tight spaces, e.g. '1,5jt', '450rb' */
export function formatCompactIDR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1).replace('.', ',');
    return `${sign}${val}jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}${val}rb`;
  }
  return `${sign}${Math.round(abs)}`;
}

/** Check if a saved transaction has a custom/manually adjusted commission or shift relative to its time */
export function isManuallyAdjusted(time: string, shift: ShiftType, amount: number): boolean {
  const auto = calculateShiftFromTime(time);
  if (!auto.isValid) return true;
  return auto.shift !== shift || auto.commission_amount !== amount;
}

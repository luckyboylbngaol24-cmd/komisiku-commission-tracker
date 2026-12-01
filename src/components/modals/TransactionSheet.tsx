import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Minus,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ShiftType, Transaction } from '../../types/transaction';
import {
  calculateShiftFromTime,
  formatIDR,
  getDefaultCommissionForShift,
  isManuallyAdjusted,
  OPERATIONAL_HOURS_TEXT,
  parseTimeToMinutes,
} from '../../utils/commission';
import {
  formatDateDDMMYYYY,
  getJakartaDateString,
  getJakartaTimeString,
  shiftDays,
} from '../../utils/dateJakarta';
import { SegmentedControl } from '../common/SegmentedControl';
import { ShiftBadge } from '../common/ShiftBadge';

export interface TransactionFormPayload {
  date: string;
  time: string;
  shift: ShiftType;
  commission_amount: number;
}

interface TransactionSheetProps {
  open: boolean;
  editingTransaction: Transaction | null;
  onClose: () => void;
  onSave: (payload: TransactionFormPayload, keepOpen: boolean) => Promise<void>;
}

const QUICK_TIMES = [
  { label: '09:30', value: '09:30' },
  { label: '11:00', value: '11:00' },
  { label: '14:00', value: '14:00' },
  { label: '16:00', value: '16:00' },
  { label: '17:30', value: '17:30' },
  { label: '19:00', value: '19:00' },
  { label: '20:30', value: '20:30' },
] as const;

function nudgeTime(timeStr: string, deltaMinutes: number): string {
  const current = parseTimeToMinutes(timeStr);
  if (current === null) return '09:00';
  const next = Math.max(0, Math.min(23 * 60 + 59, current + deltaMinutes));
  const h = String(Math.floor(next / 60)).padStart(2, '0');
  const m = String(next % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function TransactionSheet({
  open,
  editingTransaction,
  onClose,
  onSave,
}: TransactionSheetProps) {
  const isEditMode = editingTransaction !== null;

  const initialCustomized = editingTransaction
    ? isManuallyAdjusted(
        editingTransaction.time,
        editingTransaction.shift,
        editingTransaction.commission_amount,
      )
    : false;

  const [date, setDate] = useState<string>(
    () => editingTransaction?.date ?? getJakartaDateString(),
  );
  const [time, setTime] = useState<string>(
    () => editingTransaction?.time ?? getJakartaTimeString(),
  );
  const [manualOverride, setManualOverride] = useState<boolean>(initialCustomized);
  const [manualShift, setManualShift] = useState<ShiftType>(
    editingTransaction?.shift ?? 'pagi',
  );
  const [manualAmountText, setManualAmountText] = useState<string>(
    String(editingTransaction?.commission_amount ?? 100_000),
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [justSavedPulse, setJustSavedPulse] = useState<boolean>(false);

  // Strict ref lock prevents duplicate records from rapid double-taps
  const submitLockRef = useRef<boolean>(false);
  const lastSubmitAtRef = useRef<number>(0);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitLockRef.current) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const autoCalc = useMemo(() => calculateShiftFromTime(time), [time]);

  const effectiveShift: ShiftType | null =
    isEditMode && manualOverride ? manualShift : autoCalc.shift;

  const parsedManualAmount = useMemo(() => {
    const cleaned = manualAmountText.replace(/[^\d]/g, '');
    if (!cleaned) return null;
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? num : null;
  }, [manualAmountText]);

  const effectiveAmount: number | null =
    isEditMode && manualOverride ? parsedManualAmount : autoCalc.commission_amount;

  const canSubmit =
    Boolean(date) &&
    effectiveShift !== null &&
    effectiveAmount !== null &&
    !isSubmitting;

  if (!open) return null;

  const todayJakarta = getJakartaDateString();
  const yesterdayJakarta = shiftDays(todayJakarta, -1);

  const handleToggleManual = (enabled: boolean) => {
    setManualOverride(enabled);
    if (enabled) {
      if (autoCalc.isValid && autoCalc.shift && autoCalc.commission_amount !== null) {
        setManualShift(autoCalc.shift);
        setManualAmountText(String(autoCalc.commission_amount));
      } else if (editingTransaction) {
        setManualShift(editingTransaction.shift);
        setManualAmountText(String(editingTransaction.commission_amount));
      }
    }
  };

  const handleManualShiftChange = (nextShift: ShiftType) => {
    setManualShift(nextShift);
    // If current manual amount matches default of previous shift, update it nicely
    const currentNum = Number(manualAmountText.replace(/[^\d]/g, ''));
    if (currentNum === 100_000 || currentNum === 150_000 || !manualAmountText.trim()) {
      setManualAmountText(String(getDefaultCommissionForShift(nextShift)));
    }
  };

  const handleSubmit = async (keepOpen: boolean) => {
    if (!canSubmit || effectiveShift === null || effectiveAmount === null) return;
    const nowMs = Date.now();
    // Anti-double-tap guard: reject duplicate submits within 350ms
    if (submitLockRef.current || nowMs - lastSubmitAtRef.current < 350) return;

    submitLockRef.current = true;
    lastSubmitAtRef.current = nowMs;
    setIsSubmitting(true);

    try {
      await onSave(
        {
          date,
          time,
          shift: effectiveShift,
          commission_amount: effectiveAmount,
        },
        keepOpen,
      );

      if (keepOpen) {
        setJustSavedPulse(true);
        window.setTimeout(() => setJustSavedPulse(false), 1200);
      }
    } finally {
      setIsSubmitting(false);
      window.setTimeout(() => {
        submitLockRef.current = false;
      }, 300);
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[4px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-sheet-title"
      onClick={() => {
        if (!submitLockRef.current) onClose();
      }}
    >
      <div
        className="animate-sheet-up flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[28px] border border-black/[0.06] bg-[#F2F2F7] shadow-2xl sm:rounded-[28px] dark:border-white/[0.1] dark:bg-[#141416]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="h-1.5 w-10 rounded-full bg-black/15 dark:bg-white/20" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-center justify-between px-5 pt-1 pb-3">
          <div>
            <h2
              id="transaction-sheet-title"
              className="text-[19px] font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {isEditMode ? 'Edit Transaksi' : 'Tambah Pasien'}
            </h2>
            <p className="text-[12.5px] text-slate-500 dark:text-[#98989D]">
              {isEditMode
                ? 'Perbarui tanggal, waktu, atau nominal komisi'
                : 'Shift & komisi dihitung otomatis dari jam penanganan'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-slate-600 transition active:scale-90 dark:bg-white/[0.1] dark:text-[#D1D1D6]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-5 pb-4">
          {/* Live Auto-Calculation Summary Card */}
          <div
            className={[
              'rounded-2xl border p-4 transition-colors',
              effectiveShift !== null && effectiveAmount !== null
                ? 'border-emerald-500/20 bg-emerald-500/[0.07] dark:border-emerald-400/20 dark:bg-emerald-500/[0.10]'
                : 'border-amber-500/30 bg-amber-500/[0.10] dark:border-amber-400/25 dark:bg-amber-500/[0.12]',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#98989D]">
                {isEditMode && manualOverride ? 'Komisi (Manual)' : 'Komisi Otomatis'}
              </span>
              {effectiveShift ? (
                <ShiftBadge shift={effectiveShift} compact />
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                  <AlertTriangle className="h-3 w-3" />
                  Di Luar Jam Operasional
                </span>
              )}
            </div>

            <div className="mt-2 flex items-baseline justify-between">
              <p
                id="tx-preview-amount"
                className={[
                  'tabular-nums text-[30px] font-bold tracking-tight leading-none',
                  effectiveAmount !== null
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-300',
                ].join(' ')}
              >
                {effectiveAmount !== null ? formatIDR(effectiveAmount) : '—'}
              </p>
              <span className="tabular-nums text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]">
                {formatDateDDMMYYYY(date)} · {time} WIB
              </span>
            </div>

            {!autoCalc.isValid && !(isEditMode && manualOverride) && (
              <div
                id="out-of-hours-warning"
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl bg-white/75 p-2.5 text-[12.5px] leading-snug text-amber-900 dark:bg-black/35 dark:text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-semibold">Di luar jam operasional ({OPERATIONAL_HOURS_TEXT})</p>
                  <p className="mt-0.5 opacity-90">
                    Komisi tidak dimasukkan otomatis. Pilih waktu antara 09:00–16:59 (Pagi) atau
                    17:00–21:00 (Malam).
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Date Input Group */}
          <div className="ios-card rounded-2xl p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="input-tx-date"
                className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 dark:text-[#A1A1AA]"
              >
                <Calendar className="h-3.5 w-3.5" />
                Tanggal Penanganan
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDate(todayJakarta)}
                  className={[
                    'rounded-full px-2.5 py-1 text-[11.5px] font-medium transition',
                    date === todayJakarta
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#031F16]'
                      : 'bg-black/[0.05] text-slate-600 dark:bg-white/[0.08] dark:text-[#D1D1D6]',
                  ].join(' ')}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => setDate(yesterdayJakarta)}
                  className={[
                    'rounded-full px-2.5 py-1 text-[11.5px] font-medium transition',
                    date === yesterdayJakarta
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#031F16]'
                      : 'bg-black/[0.05] text-slate-600 dark:bg-white/[0.08] dark:text-[#D1D1D6]',
                  ].join(' ')}
                >
                  Kemarin
                </button>
              </div>
            </div>

            <div className="relative flex items-center justify-between gap-3 rounded-xl bg-[#F2F2F7] px-3.5 py-2.5 transition active:opacity-80 dark:bg-[#2C2C2E]">
              <span className="tabular-nums text-[16px] font-bold text-slate-900 dark:text-white">
                {formatDateDDMMYYYY(date)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[12.5px] font-semibold text-slate-700 ring-1 ring-black/[0.08] dark:bg-[#1C1C1E] dark:text-[#E5E5EA] dark:ring-white/[0.12]">
                <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Ubah Tanggal
              </span>
              <input
                id="input-tx-date"
                type="date"
                value={date}
                onChange={(e) => {
                  if (e.target.value) setDate(e.target.value);
                }}
                aria-label="Pilih tanggal penanganan"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
          </div>

          {/* Time Input Group (Guaranteed 24-Hour WIB + Quick Chips) */}
          <div className="ios-card rounded-2xl p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 dark:text-[#A1A1AA]">
                <Clock className="h-3.5 w-3.5" />
                Waktu Penanganan (24 Jam)
              </span>
              <button
                type="button"
                onClick={() => setTime(getJakartaTimeString())}
                className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[11.5px] font-medium text-slate-700 transition active:scale-95 dark:bg-white/[0.08] dark:text-[#D1D1D6]"
              >
                Sekarang ({getJakartaTimeString()})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi 15 menit"
                onClick={() => setTime((prev) => nudgeTime(prev, -15))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-95 dark:bg-[#2C2C2E] dark:text-white"
              >
                <Minus className="h-4 w-4" />
              </button>

              <div className="flex h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-[#F2F2F7] px-3 dark:bg-[#2C2C2E]">
                <select
                  id="input-tx-hour"
                  aria-label="Jam (24 jam)"
                  value={time.slice(0, 2)}
                  onChange={(e) => setTime(`${e.target.value}:${time.slice(3, 5)}`)}
                  className="tabular-nums cursor-pointer appearance-none rounded-lg bg-white px-2.5 py-1 text-center text-[18px] font-bold text-slate-900 outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-emerald-500 dark:bg-[#1C1C1E] dark:text-white dark:ring-white/[0.1]"
                >
                  {Array.from({ length: 24 }, (_, h) => {
                    const val = String(h).padStart(2, '0');
                    return (
                      <option key={val} value={val}>
                        {val}
                      </option>
                    );
                  })}
                </select>
                <span className="text-[18px] font-bold text-slate-400 dark:text-[#8E8E93]">:</span>
                <select
                  id="input-tx-minute"
                  aria-label="Menit"
                  value={time.slice(3, 5)}
                  onChange={(e) => setTime(`${time.slice(0, 2)}:${e.target.value}`)}
                  className="tabular-nums cursor-pointer appearance-none rounded-lg bg-white px-2.5 py-1 text-center text-[18px] font-bold text-slate-900 outline-none ring-1 ring-black/[0.06] focus:ring-2 focus:ring-emerald-500 dark:bg-[#1C1C1E] dark:text-white dark:ring-white/[0.1]"
                >
                  {Array.from({ length: 60 }, (_, m) => {
                    const val = String(m).padStart(2, '0');
                    return (
                      <option key={val} value={val}>
                        {val}
                      </option>
                    );
                  })}
                </select>
                <span className="ml-1 text-[12px] font-semibold text-slate-400 dark:text-[#8E8E93]">
                  WIB
                </span>
              </div>

              <button
                type="button"
                aria-label="Tambah 15 menit"
                onClick={() => setTime((prev) => nudgeTime(prev, 15))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-95 dark:bg-[#2C2C2E] dark:text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Quick-tap operational hours presets for <5s entry */}
            <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_TIMES.map((preset) => {
                const isSelected = time === preset.value;
                const isNight = preset.value >= '17:00';
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setTime(preset.value)}
                    className={[
                      'tabular-nums shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition active:scale-95',
                      isSelected
                        ? isNight
                          ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                          : 'bg-amber-500 text-white dark:bg-amber-400 dark:text-slate-950'
                        : 'bg-[#F2F2F7] text-slate-700 hover:bg-black/[0.08] dark:bg-[#2C2C2E] dark:text-[#D1D1D6]',
                    ].join(' ')}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manual Adjustment Section (Edit Mode Only per Section 6) */}
          {isEditMode && (
            <div className="ios-card rounded-2xl p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-slate-500 dark:text-[#98989D]" />
                  <div>
                    <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                      Edit Shift & Nominal Manual
                    </p>
                    <p className="text-[11.5px] text-slate-500 dark:text-[#98989D]">
                      Override aturan otomatis untuk transaksi ini
                    </p>
                  </div>
                </div>
                <button
                  id="toggle-manual-override"
                  type="button"
                  role="switch"
                  aria-checked={manualOverride}
                  onClick={() => handleToggleManual(!manualOverride)}
                  className={[
                    'relative inline-flex h-[28px] w-[48px] shrink-0 items-center rounded-full transition-colors',
                    manualOverride ? 'bg-emerald-500' : 'bg-black/15 dark:bg-white/20',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'inline-block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-transform',
                      manualOverride ? 'translate-x-[23px]' : 'translate-x-[3px]',
                    ].join(' ')}
                  />
                </button>
              </div>

              {manualOverride && (
                <div className="mt-3.5 space-y-3 border-t border-black/[0.06] pt-3.5 dark:border-white/[0.08]">
                  <div>
                    <span className="mb-1.5 block text-[12px] font-medium text-slate-500 dark:text-[#98989D]">
                      Kategori Shift
                    </span>
                    <SegmentedControl
                      ariaLabel="Pilih shift manual"
                      value={manualShift}
                      onChange={handleManualShiftChange}
                      options={[
                        { value: 'pagi', label: 'Shift Pagi' },
                        { value: 'malam', label: 'Shift Malam' },
                      ]}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="input-manual-amount"
                      className="mb-1.5 block text-[12px] font-medium text-slate-500 dark:text-[#98989D]"
                    >
                      Nominal Komisi (IDR)
                    </label>
                    <div className="flex items-center rounded-xl bg-[#F2F2F7] px-3.5 dark:bg-[#2C2C2E]">
                      <span className="text-[15px] font-semibold text-slate-500 dark:text-[#98989D]">
                        Rp
                      </span>
                      <input
                        id="input-manual-amount"
                        type="text"
                        inputMode="numeric"
                        value={manualAmountText}
                        onChange={(e) => setManualAmountText(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="100000"
                        className="tabular-nums h-11 w-full bg-transparent px-2 text-[16px] font-bold text-slate-900 outline-none dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Buttons */}
        <div className="safe-bottom border-t border-black/[0.06] bg-white/85 px-5 pt-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#1C1C1E]/90">
          <div className="flex flex-col gap-2">
            <button
              id="btn-save-transaction"
              type="button"
              disabled={!canSubmit}
              onClick={() => void handleSubmit(false)}
              className="flex h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-[15.5px] font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-emerald-500 dark:text-[#031F16] dark:disabled:bg-[#2C2C2E] dark:disabled:text-[#636366]"
            >
              {isSubmitting ? (
                'Menyimpan...'
              ) : isEditMode ? (
                'Simpan Perubahan'
              ) : (
                <>
                  <Check className="h-5 w-5" strokeWidth={2.5} />
                  <span>Simpan Komisi</span>
                </>
              )}
            </button>

            {!isEditMode && (
              <button
                id="btn-save-and-another"
                type="button"
                disabled={!canSubmit}
                onClick={() => void handleSubmit(true)}
                className="flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-black/[0.05] text-[13.5px] font-semibold text-slate-700 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white/[0.08] dark:text-[#E5E5EA]"
              >
                {justSavedPulse ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Tersimpan! Siap input berikutnya
                    </span>
                  </>
                ) : (
                  'Simpan & Tambah Pasien Lagi'
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { Calendar, Pencil, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ShiftType, Transaction } from '../types/transaction';
import { formatIDR, isManuallyAdjusted } from '../utils/commission';
import {
  formatDateDDMMYYYY,
  formatDateGroupHeader,
  getMonthBounds,
  matchesDateSearch,
  shiftDays,
} from '../utils/dateJakarta';
import { computeSummary, groupTransactionsByDate } from '../utils/stats';
import { SegmentedControl } from '../components/common/SegmentedControl';
import { ShiftBadge } from '../components/common/ShiftBadge';

type DateFilterPreset = 'all' | 'today' | '7days' | 'month' | 'specific';
type ShiftFilter = 'all' | ShiftType;

interface HistoryPageProps {
  transactions: Transaction[];
  today: string;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteRequest: (tx: Transaction) => void;
}

export function HistoryPage({
  transactions,
  today,
  onEditTransaction,
  onDeleteRequest,
}: HistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all');
  const [specificDate, setSpecificDate] = useState(today);
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>('all');

  const monthBounds = useMemo(() => getMonthBounds(today), [today]);
  const sevenDaysStart = useMemo(() => shiftDays(today, -6), [today]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (shiftFilter !== 'all' && tx.shift !== shiftFilter) {
        return false;
      }
      if (datePreset === 'today' && tx.date !== today) {
        return false;
      }
      if (datePreset === '7days' && (tx.date < sevenDaysStart || tx.date > today)) {
        return false;
      }
      if (datePreset === 'month' && (tx.date < monthBounds.start || tx.date > monthBounds.end)) {
        return false;
      }
      if (datePreset === 'specific' && tx.date !== specificDate) {
        return false;
      }
      if (searchQuery.trim() && !matchesDateSearch(tx.date, searchQuery)) {
        return false;
      }
      return true;
    });
  }, [
    transactions,
    shiftFilter,
    datePreset,
    today,
    sevenDaysStart,
    monthBounds,
    specificDate,
    searchQuery,
  ]);

  const grouped = useMemo(
    () => groupTransactionsByDate(filteredTransactions),
    [filteredTransactions],
  );

  const filteredSummary = useMemo(
    () => computeSummary(filteredTransactions),
    [filteredTransactions],
  );

  const hasActiveFilter =
    shiftFilter !== 'all' || datePreset !== 'all' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSearchQuery('');
    setDatePreset('all');
    setShiftFilter('all');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-end justify-between pt-1">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]">
            Arsip Pencatatan Lokal
          </p>
          <h1 className="mt-0.5 text-[28px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Riwayat
          </h1>
        </div>
        <div className="text-right">
          <p className="tabular-nums text-[15px] font-bold text-emerald-600 dark:text-emerald-400">
            {formatIDR(filteredSummary.totalCommission)}
          </p>
          <p className="tabular-nums text-[11.5px] text-slate-500 dark:text-[#98989D]">
            {filteredSummary.totalPatients} transaksi
          </p>
        </div>
      </header>

      {/* Search & Filters Card */}
      <section aria-label="Pencarian dan Filter" className="ios-card space-y-3 rounded-[22px] p-3.5">
        {/* Search by Date */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400 dark:text-[#8E8E93]" />
          <input
            id="input-history-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tanggal (contoh: 01/12/2026 atau Desember)"
            className="h-10 w-full rounded-xl bg-[#F2F2F7] pr-9 pl-9 text-[13.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-[#2C2C2E] dark:text-white dark:placeholder:text-[#8E8E93]"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 rounded-full p-1 text-slate-400 hover:text-slate-600 dark:text-[#8E8E93]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Shift Filter Segmented Control */}
        <SegmentedControl
          ariaLabel="Filter shift"
          size="sm"
          value={shiftFilter}
          onChange={setShiftFilter}
          options={[
            { value: 'all', label: 'Semua Shift' },
            { value: 'pagi', label: 'Shift Pagi' },
            { value: 'malam', label: 'Shift Malam' },
          ]}
        />

        {/* Date Preset Pills */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'today', label: 'Hari Ini' },
              { id: '7days', label: '7 Hari' },
              { id: 'month', label: 'Bulan Ini' },
              { id: 'specific', label: 'Pilih Tanggal' },
            ] as const
          ).map((preset) => {
            const active = datePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setDatePreset(preset.id)}
                className={[
                  'shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold transition',
                  active
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#031F16]'
                    : 'bg-[#F2F2F7] text-slate-600 dark:bg-[#2C2C2E] dark:text-[#D1D1D6]',
                ].join(' ')}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Specific Date Picker when chosen */}
        {datePreset === 'specific' && (
          <div className="relative flex items-center justify-between gap-2 rounded-xl bg-[#F2F2F7] px-3.5 py-2.5 transition active:opacity-80 dark:bg-[#2C2C2E]">
            <div className="flex items-center gap-2 text-[14px] font-bold text-slate-900 dark:text-white">
              <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="tabular-nums">{formatDateDDMMYYYY(specificDate)}</span>
            </div>
            <span className="rounded-lg bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-700 ring-1 ring-black/[0.08] dark:bg-[#1C1C1E] dark:text-[#E5E5EA] dark:ring-white/[0.12]">
              Ubah Tanggal
            </span>
            <input
              id="input-history-specific-date"
              type="date"
              value={specificDate}
              onChange={(e) => {
                if (e.target.value) setSpecificDate(e.target.value);
              }}
              aria-label="Filter tanggal spesifik"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        )}
      </section>

      {/* Grouped Transaction List */}
      {grouped.length === 0 ? (
        <div className="ios-card rounded-[22px] px-6 py-10 text-center">
          <p className="text-[15px] font-semibold text-slate-900 dark:text-white">
            {transactions.length === 0
              ? 'Belum ada riwayat transaksi'
              : 'Tidak ada transaksi yang cocok'}
          </p>
          <p className="mt-1 text-[13px] text-slate-500 dark:text-[#98989D]">
            {transactions.length === 0
              ? 'Setiap pasien yang dicatat akan tersimpan otomatis di perangkat ini.'
              : 'Coba ubah filter tanggal, shift, atau kata kunci pencarian.'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center rounded-xl bg-emerald-600/12 px-4 py-2 text-[13px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
            >
              Reset Semua Filter
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <section key={group.date} aria-label={formatDateGroupHeader(group.date, today)}>
              {/* Date Group Header */}
              <div className="mb-1.5 flex items-center justify-between px-1">
                <h2 className="tabular-nums text-[12.5px] font-semibold text-slate-500 dark:text-[#98989D]">
                  {formatDateGroupHeader(group.date, today)}
                </h2>
                <span className="tabular-nums text-[12px] font-semibold text-slate-600 dark:text-[#D1D1D6]">
                  {group.summary.totalPatients} pasien ·{' '}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {formatIDR(group.summary.totalCommission)}
                  </span>
                </span>
              </div>

              {/* iOS Grouped Card List */}
              <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-[20px] dark:divide-white/[0.07]">
                {group.transactions.map((tx) => {
                  const customEdited = isManuallyAdjusted(
                    tx.time,
                    tx.shift,
                    tx.commission_amount,
                  );
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-2 px-4 py-3 transition hover:bg-black/[0.015] dark:hover:bg-white/[0.02]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tabular-nums text-[16px] font-bold tracking-tight text-slate-900 dark:text-white">
                            {tx.time}
                          </span>
                          <ShiftBadge shift={tx.shift} compact />
                          {customEdited && (
                            <span className="rounded-md bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/[0.1] dark:text-[#AEAEB2]">
                              Manual
                            </span>
                          )}
                        </div>
                        <p className="tabular-nums mt-0.5 text-[11.5px] text-slate-400 dark:text-[#8E8E93]">
                          {formatDateDDMMYYYY(tx.date)} · WIB
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="tabular-nums mr-1 text-[15px] font-bold text-emerald-600 dark:text-emerald-400">
                          {formatIDR(tx.commission_amount)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Edit transaksi ${formatDateDDMMYYYY(tx.date)} ${tx.time}`}
                          onClick={() => onEditTransaction(tx)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.04] text-slate-600 transition active:scale-90 dark:bg-white/[0.07] dark:text-[#D1D1D6]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus transaksi ${formatDateDDMMYYYY(tx.date)} ${tx.time}`}
                          onClick={() => onDeleteRequest(tx)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-500/[0.08] text-red-600 transition active:scale-90 dark:bg-red-500/[0.14] dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

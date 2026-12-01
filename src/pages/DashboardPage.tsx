import {
  AlertCircle,
  CalendarDays,
  ChevronRight,
  Moon,
  Pencil,
  Sun,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { AppTab, Transaction } from '../types/transaction';
import {
  calculateShiftFromTime,
  formatIDR,
  OPERATIONAL_HOURS_TEXT,
} from '../utils/commission';
import {
  formatDateDDMMYYYY,
  formatDateShort,
  formatMonthYear,
  getJakartaGreeting,
  getMonthBounds,
  getWeekBounds,
} from '../utils/dateJakarta';
import {
  buildLast7DaysSeries,
  computeSummary,
  filterByDateRange,
  sortTransactionsDesc,
} from '../utils/stats';
import { WeeklyRevenueChart } from '../components/charts/WeeklyRevenueChart';
import { SegmentedControl } from '../components/common/SegmentedControl';
import { ShiftBadge } from '../components/common/ShiftBadge';

interface DashboardPageProps {
  transactions: Transaction[];
  today: string;
  currentTime: string;
  isDark: boolean;
  onQuickAddNow: () => Promise<void>;
  onOpenAddModal: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigateTab: (tab: AppTab) => void;
}

export function DashboardPage({
  transactions,
  today,
  currentTime,
  isDark,
  onQuickAddNow,
  onOpenAddModal,
  onEditTransaction,
  onNavigateTab,
}: DashboardPageProps) {
  const [shiftScope, setShiftScope] = useState<'month' | 'today'>('month');
  const [quickBusy, setQuickBusy] = useState(false);
  const quickLockRef = useRef(false);

  const liveShift = useMemo(() => calculateShiftFromTime(currentTime), [currentTime]);
  const weekBounds = useMemo(() => getWeekBounds(today), [today]);
  const monthBounds = useMemo(() => getMonthBounds(today), [today]);

  const todayTransactions = useMemo(
    () => sortTransactionsDesc(transactions.filter((tx) => tx.date === today)),
    [transactions, today],
  );

  const todaySummary = useMemo(
    () => computeSummary(todayTransactions),
    [todayTransactions],
  );

  const weekSummary = useMemo(
    () => computeSummary(filterByDateRange(transactions, weekBounds.start, weekBounds.end)),
    [transactions, weekBounds],
  );

  const monthSummary = useMemo(
    () => computeSummary(filterByDateRange(transactions, monthBounds.start, monthBounds.end)),
    [transactions, monthBounds],
  );

  const sevenDaySeries = useMemo(
    () => buildLast7DaysSeries(transactions, today),
    [transactions, today],
  );

  const sevenDayTotal = useMemo(
    () => sevenDaySeries.reduce((acc, item) => acc + item.totalCommission, 0),
    [sevenDaySeries],
  );

  const shiftStats = shiftScope === 'month' ? monthSummary : todaySummary;

  const handleQuickTap = async () => {
    if (!liveShift.isValid) {
      onOpenAddModal();
      return;
    }
    if (quickLockRef.current) return;
    quickLockRef.current = true;
    setQuickBusy(true);
    try {
      await onQuickAddNow();
    } finally {
      window.setTimeout(() => {
        quickLockRef.current = false;
        setQuickBusy(false);
      }, 450);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Minimal iOS Header */}
      <header className="flex items-end justify-between pt-1">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]">
            {getJakartaGreeting(currentTime)} · {formatDateDDMMYYYY(today)}
          </p>
          <h1 className="mt-0.5 text-[28px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Dashboard
          </h1>
        </div>

        {/* Live Operational Shift Indicator */}
        <div
          className={[
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold',
            liveShift.shift === 'pagi'
              ? 'bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'
              : liveShift.shift === 'malam'
                ? 'bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300'
                : 'bg-black/[0.06] text-slate-600 dark:bg-white/[0.09] dark:text-[#98989D]',
          ].join(' ')}
        >
          {liveShift.shift === 'pagi' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span className="tabular-nums">Pagi · {currentTime}</span>
            </>
          ) : liveShift.shift === 'malam' ? (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span className="tabular-nums">Malam · {currentTime}</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-3.5 w-3.5" />
              <span className="tabular-nums">Tutup · {currentTime}</span>
            </>
          )}
        </div>
      </header>

      {/* Hero Card: Today's Earnings + 1-Tap Quick Record */}
      <section
        aria-label="Ringkasan Hari Ini"
        className="ios-card overflow-hidden rounded-[24px] p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-[#98989D]">
              Komisi Hari Ini
            </p>
            <p
              id="dashboard-today-commission"
              className="tabular-nums mt-1.5 text-[34px] font-bold leading-none tracking-[-0.03em] text-emerald-600 dark:text-emerald-400"
            >
              {formatIDR(todaySummary.totalCommission)}
            </p>
          </div>
          <div className="flex flex-col items-end">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[12.5px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <Users className="h-3.5 w-3.5" />
              <span id="dashboard-today-patients" className="tabular-nums">
                {todaySummary.totalPatients} pasien
              </span>
            </span>
            <span className="tabular-nums mt-1.5 text-[11.5px] text-slate-500 dark:text-[#8E8E93]">
              {todaySummary.morningPatients} pagi · {todaySummary.eveningPatients} malam
            </span>
          </div>
        </div>

        {/* Fast 1-Tap Action Strip (< 5 seconds entry) */}
        <div className="mt-4 border-t border-black/[0.06] pt-3.5 dark:border-white/[0.08]">
          {liveShift.isValid && liveShift.commission_amount !== null ? (
            <button
              id="btn-quick-add-now"
              type="button"
              disabled={quickBusy}
              onClick={() => void handleQuickTap()}
              className="flex w-full items-center justify-between rounded-2xl bg-emerald-600/[0.09] px-3.5 py-3 text-left transition active:scale-[0.985] disabled:opacity-60 dark:bg-emerald-400/[0.12]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#031F16]">
                  <Zap className="h-4 w-4" strokeWidth={2.4} />
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white">
                    {quickBusy ? 'Mencatat pasien...' : 'Input Cepat 1-Tap'}
                  </p>
                  <p className="tabular-nums text-[11.5px] text-slate-600 dark:text-[#AEAEB2]">
                    Catat pukul {currentTime} WIB ·{' '}
                    {liveShift.shift === 'pagi' ? 'Shift Pagi' : 'Shift Malam'}
                  </p>
                </div>
              </div>
              <span className="tabular-nums rounded-xl bg-emerald-600 px-3 py-1.5 text-[12.5px] font-bold text-white dark:bg-emerald-500 dark:text-[#031F16]">
                +{formatIDR(liveShift.commission_amount)}
              </span>
            </button>
          ) : (
            <button
              id="btn-quick-add-out-of-hours"
              type="button"
              onClick={onOpenAddModal}
              className="flex w-full items-center justify-between rounded-2xl bg-amber-500/10 px-3.5 py-3 text-left transition active:scale-[0.985] dark:bg-amber-400/12"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <AlertCircle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-amber-900 dark:text-amber-200">
                    Di luar jam operasional ({OPERATIONAL_HOURS_TEXT})
                  </p>
                  <p className="text-[11.5px] text-amber-800/80 dark:text-amber-200/75">
                    Tap untuk catat pasien dengan waktu penanganan manual
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            </button>
          )}
        </div>
      </section>

      {/* Monthly & Weekly Overview Cards */}
      <section aria-label="Ringkasan Bulan dan Minggu Ini" className="grid grid-cols-2 gap-3">
        <div className="ios-card rounded-[20px] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-slate-500 dark:text-[#98989D]">
              Bulan Ini
            </span>
            <CalendarDays className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p
            id="dashboard-month-commission"
            className="tabular-nums mt-2 text-[20px] font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {formatIDR(monthSummary.totalCommission)}
          </p>
          <p className="tabular-nums mt-1 text-[12px] text-slate-500 dark:text-[#98989D]">
            <span id="dashboard-month-patients" className="font-semibold text-emerald-600 dark:text-emerald-400">
              {monthSummary.totalPatients} pasien
            </span>{' '}
            · {formatMonthYear(today).split(' ')[0]}
          </p>
        </div>

        <div className="ios-card rounded-[20px] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-slate-500 dark:text-[#98989D]">
              Minggu Ini
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p
            id="dashboard-week-commission"
            className="tabular-nums mt-2 text-[20px] font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {formatIDR(weekSummary.totalCommission)}
          </p>
          <p className="tabular-nums mt-1 text-[12px] text-slate-500 dark:text-[#98989D]">
            <span className="font-semibold text-slate-700 dark:text-[#E5E5EA]">
              {weekSummary.totalPatients} pasien
            </span>{' '}
            · {formatDateShort(weekBounds.start)}–{formatDateShort(weekBounds.end)}
          </p>
        </div>
      </section>

      {/* Shift Morning vs Night Breakdown Card */}
      <section aria-label="Komisi per Shift" className="ios-card rounded-[22px] p-4">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
            Komisi per Shift
          </h2>
          <div className="w-[152px]">
            <SegmentedControl
              ariaLabel="Periode ringkasan shift"
              size="sm"
              value={shiftScope}
              onChange={setShiftScope}
              options={[
                { value: 'month', label: 'Bulan Ini' },
                { value: 'today', label: 'Hari Ini' },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Shift Pagi */}
          <div className="rounded-2xl bg-[#F7F7FA] p-3.5 dark:bg-[#252528]">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-amber-700 dark:text-amber-300">
              <Sun className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">Shift Pagi</span>
            </div>
            <p
              id="dashboard-morning-commission"
              className="tabular-nums mt-2 text-[19px] font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {formatIDR(shiftStats.morningCommission)}
            </p>
            <p className="tabular-nums mt-1 text-[11.5px] text-slate-500 dark:text-[#98989D]">
              {shiftStats.morningPatients} pasien · 09:00–16:59
            </p>
          </div>

          {/* Shift Malam */}
          <div className="rounded-2xl bg-[#F7F7FA] p-3.5 dark:bg-[#252528]">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-sky-700 dark:text-sky-300">
              <Moon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">Shift Malam</span>
            </div>
            <p
              id="dashboard-evening-commission"
              className="tabular-nums mt-2 text-[19px] font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {formatIDR(shiftStats.eveningCommission)}
            </p>
            <p className="tabular-nums mt-1 text-[11.5px] text-slate-500 dark:text-[#98989D]">
              {shiftStats.eveningPatients} pasien · 17:00–21:00
            </p>
          </div>
        </div>
      </section>

      {/* 7-Day Commission Revenue Chart */}
      <section aria-label="Grafik 7 Hari Terakhir" className="ios-card rounded-[22px] p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
              Komisi 7 Hari Terakhir
            </h2>
            <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
              Total 7 hari:{' '}
              <span className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                {formatIDR(sevenDayTotal)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('reports')}
            className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-emerald-600 dark:text-emerald-400"
          >
            Laporan
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <WeeklyRevenueChart data={sevenDaySeries} todayDate={today} isDark={isDark} />
      </section>

      {/* Recent Today's Transactions Preview */}
      <section aria-label="Transaksi Hari Ini" className="ios-card rounded-[22px] p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
            Pasien Hari Ini
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('history')}
            className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-emerald-600 dark:text-emerald-400"
          >
            Semua Riwayat
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {todayTransactions.length === 0 ? (
          <div className="rounded-2xl bg-[#F7F7FA] px-4 py-6 text-center dark:bg-[#252528]">
            <p className="text-[13.5px] font-medium text-slate-600 dark:text-[#D1D1D6]">
              Belum ada pasien tercatat hari ini
            </p>
            <p className="mt-1 text-[12px] text-slate-500 dark:text-[#8E8E93]">
              Tap tombol <span className="font-semibold text-emerald-600 dark:text-emerald-400">+ Tambah Pasien</span> untuk mulai mencatat.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
            {todayTransactions.slice(0, 4).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0.5"
              >
                <div className="flex items-center gap-3">
                  <span className="tabular-nums text-[15px] font-bold text-slate-900 dark:text-white">
                    {tx.time}
                  </span>
                  <ShiftBadge shift={tx.shift} compact />
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-[14.5px] font-bold text-emerald-600 dark:text-emerald-400">
                    +{formatIDR(tx.commission_amount)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Edit transaksi pukul ${tx.time}`}
                    onClick={() => onEditTransaction(tx)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-black/[0.05] hover:text-slate-700 dark:text-[#8E8E93] dark:hover:bg-white/[0.08] dark:hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {todayTransactions.length > 4 && (
              <button
                type="button"
                onClick={() => onNavigateTab('history')}
                className="mt-2 w-full pt-2.5 text-center text-[12.5px] font-semibold text-emerald-600 dark:text-emerald-400"
              >
                Lihat {todayTransactions.length - 4} pasien lainnya hari ini
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

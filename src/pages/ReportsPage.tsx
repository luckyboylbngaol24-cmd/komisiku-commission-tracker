import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Moon,
  Sun,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReportPeriod, Transaction } from '../types/transaction';
import { formatIDR } from '../utils/commission';
import {
  formatDateDDMMYYYY,
  formatDateReadable,
  formatDateShort,
  formatMonthYear,
  getDayName,
  getMonthBounds,
  getWeekBounds,
  shiftDays,
  shiftMonth,
} from '../utils/dateJakarta';
import {
  exportMonthlyReportExcel,
  exportTransactionsCSV,
  exportTransactionsExcel,
} from '../utils/exportBackup';
import {
  buildRangeDailySeries,
  computeSummary,
  filterByDateRange,
} from '../utils/stats';
import {
  PeriodTrendChart,
  ShiftComparisonChart,
} from '../components/charts/ShiftComparisonChart';
import { SegmentedControl } from '../components/common/SegmentedControl';

interface ReportsPageProps {
  transactions: Transaction[];
  today: string;
  isDark: boolean;
  onNotify: (message: string, detail?: string) => void;
}

export function ReportsPage({
  transactions,
  today,
  isDark,
  onNotify,
}: ReportsPageProps) {
  const [period, setPeriod] = useState<ReportPeriod>('monthly');
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const [weekAnchor, setWeekAnchor] = useState<string>(today);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => today.slice(0, 7));
  const [customStart, setCustomStart] = useState<string>(() => getMonthBounds(today).start);
  const [customEnd, setCustomEnd] = useState<string>(today);

  const range = useMemo(() => {
    if (period === 'daily') {
      return {
        start: selectedDay,
        end: selectedDay,
        title: `${getDayName(selectedDay)}, ${formatDateDDMMYYYY(selectedDay)}`,
        fileSlug: `laporan-harian-${selectedDay}`,
      };
    }
    if (period === 'weekly') {
      const wb = getWeekBounds(weekAnchor);
      return {
        start: wb.start,
        end: wb.end,
        title: `${formatDateShort(wb.start)} – ${formatDateDDMMYYYY(wb.end)}`,
        fileSlug: `laporan-mingguan-${wb.start}`,
      };
    }
    if (period === 'monthly') {
      const mb = getMonthBounds(selectedMonth);
      return {
        start: mb.start,
        end: mb.end,
        title: formatMonthYear(mb.monthKey),
        fileSlug: `laporan-bulanan-${mb.monthKey}`,
      };
    }
    const start = customStart <= customEnd ? customStart : customEnd;
    const end = customStart <= customEnd ? customEnd : customStart;
    return {
      start,
      end,
      title: `${formatDateDDMMYYYY(start)} – ${formatDateDDMMYYYY(end)}`,
      fileSlug: `laporan-custom-${start}-sd-${end}`,
    };
  }, [period, selectedDay, weekAnchor, selectedMonth, customStart, customEnd]);

  const periodTransactions = useMemo(
    () => filterByDateRange(transactions, range.start, range.end),
    [transactions, range.start, range.end],
  );

  const summary = useMemo(
    () => computeSummary(periodTransactions),
    [periodTransactions],
  );

  const dailySeries = useMemo(() => {
    if (period === 'daily') return [];
    return buildRangeDailySeries(periodTransactions, range.start, range.end);
  }, [period, periodTransactions, range.start, range.end]);

  const avgPerPatient =
    summary.totalPatients > 0
      ? Math.round(summary.totalCommission / summary.totalPatients)
      : 0;

  const activeDaysCount = useMemo(() => {
    const unique = new Set(periodTransactions.map((t) => t.date));
    return unique.size;
  }, [periodTransactions]);

  const handleExportExcel = () => {
    if (period === 'monthly') {
      const res = exportMonthlyReportExcel(transactions, selectedMonth);
      onNotify('Laporan bulanan diunduh', `${res.filename} (${res.count} transaksi)`);
      return;
    }
    const filename = exportTransactionsExcel(periodTransactions, range.fileSlug);
    onNotify('File Excel berhasil diekspor', filename);
  };

  const handleExportCsv = () => {
    const filename = exportTransactionsCSV(periodTransactions, range.fileSlug);
    onNotify('File CSV berhasil diekspor', filename);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-end justify-between pt-1">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]">
            Analisis & Perbandingan Shift
          </p>
          <h1 className="mt-0.5 text-[28px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
            Laporan
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            id="btn-report-export-csv"
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1 rounded-xl bg-black/[0.05] px-2.5 py-2 text-[12px] font-semibold text-slate-700 transition active:scale-95 dark:bg-white/[0.08] dark:text-[#E5E5EA]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            id="btn-report-export-xlsx"
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600/12 px-2.5 py-2 text-[12px] font-semibold text-emerald-700 transition active:scale-95 dark:bg-emerald-400/15 dark:text-emerald-300"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </button>
        </div>
      </header>

      {/* Period Segmented Selector */}
      <SegmentedControl
        ariaLabel="Pilih periode laporan"
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'daily', label: 'Harian' },
          { value: 'weekly', label: 'Mingguan' },
          { value: 'monthly', label: 'Bulanan' },
          { value: 'custom', label: 'Custom' },
        ]}
      />

      {/* Period Navigation Bar */}
      <section aria-label="Navigasi Periode" className="ios-card rounded-[20px] p-3">
        {period === 'daily' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Hari sebelumnya"
                onClick={() => setSelectedDay((d) => shiftDays(d, -1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-90 dark:bg-[#2C2C2E] dark:text-white"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              <div className="text-center">
                <p className="tabular-nums text-[14.5px] font-semibold text-slate-900 dark:text-white">
                  {range.title}
                </p>
                {selectedDay !== today && (
                  <button
                    type="button"
                    onClick={() => setSelectedDay(today)}
                    className="mt-0.5 text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400"
                  >
                    Kembali ke Hari Ini
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label="Hari berikutnya"
                onClick={() => setSelectedDay((d) => shiftDays(d, 1))}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-90 dark:bg-[#2C2C2E] dark:text-white"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="relative flex items-center justify-between rounded-xl bg-[#F7F7FA] px-3 py-2 dark:bg-[#252528]">
              <span className="text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]">
                Loncat ke tanggal
              </span>
              <span className="tabular-nums rounded-lg bg-white px-2.5 py-1 text-[12.5px] font-semibold text-slate-800 ring-1 ring-black/[0.08] dark:bg-[#1C1C1E] dark:text-white dark:ring-white/[0.12]">
                {formatDateDDMMYYYY(selectedDay)}
              </span>
              <input
                type="date"
                value={selectedDay}
                onChange={(e) => {
                  if (e.target.value) setSelectedDay(e.target.value);
                }}
                aria-label="Pilih tanggal laporan harian"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
          </div>
        )}

        {period === 'weekly' && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Minggu sebelumnya"
              onClick={() => setWeekAnchor((d) => shiftDays(d, -7))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-90 dark:bg-[#2C2C2E] dark:text-white"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>
            <div className="text-center">
              <p className="tabular-nums text-[14.5px] font-semibold text-slate-900 dark:text-white">
                {range.title}
              </p>
              <p className="text-[11.5px] text-slate-500 dark:text-[#98989D]">
                Senin – Minggu
                {getWeekBounds(weekAnchor).start !== getWeekBounds(today).start && (
                  <>
                    {' · '}
                    <button
                      type="button"
                      onClick={() => setWeekAnchor(today)}
                      className="font-semibold text-emerald-600 dark:text-emerald-400"
                    >
                      Minggu Ini
                    </button>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              aria-label="Minggu berikutnya"
              onClick={() => setWeekAnchor((d) => shiftDays(d, 7))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-90 dark:bg-[#2C2C2E] dark:text-white"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </div>
        )}

        {period === 'monthly' && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-90 dark:bg-[#2C2C2E] dark:text-white"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>
            <div className="text-center">
              <p className="text-[15px] font-semibold text-slate-900 dark:text-white">
                {range.title}
              </p>
              {selectedMonth !== today.slice(0, 7) && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(today.slice(0, 7))}
                  className="mt-0.5 text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400"
                >
                  Kembali ke Bulan Ini
                </button>
              )}
            </div>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F2F7] text-slate-700 transition active:scale-90 dark:bg-[#2C2C2E] dark:text-white"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </div>
        )}

        {period === 'custom' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="relative rounded-xl bg-[#F7F7FA] p-3 transition active:opacity-80 dark:bg-[#252528]">
                <label
                  htmlFor="report-custom-start"
                  className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#98989D]"
                >
                  Dari Tanggal
                </label>
                <p className="tabular-nums mt-1 text-[15px] font-bold text-slate-900 dark:text-white">
                  {formatDateDDMMYYYY(customStart)}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {formatDateReadable(customStart)} · Ubah
                </p>
                <input
                  id="report-custom-start"
                  type="date"
                  value={customStart}
                  onChange={(e) => {
                    if (e.target.value) setCustomStart(e.target.value);
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>

              <div className="relative rounded-xl bg-[#F7F7FA] p-3 transition active:opacity-80 dark:bg-[#252528]">
                <label
                  htmlFor="report-custom-end"
                  className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#98989D]"
                >
                  Sampai Tanggal
                </label>
                <p className="tabular-nums mt-1 text-[15px] font-bold text-slate-900 dark:text-white">
                  {formatDateDDMMYYYY(customEnd)}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {formatDateReadable(customEnd)} · Ubah
                </p>
                <input
                  id="report-custom-end"
                  type="date"
                  value={customEnd}
                  onChange={(e) => {
                    if (e.target.value) setCustomEnd(e.target.value);
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            </div>
            {customStart > customEnd && (
              <p className="text-center text-[11.5px] font-medium text-amber-600 dark:text-amber-400">
                Rentang tanggal otomatis disesuaikan dari tanggal lebih awal ke lebih akhir.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Hero Total Summary Card */}
      <section aria-label="Total Komisi Periode" className="ios-card rounded-[24px] p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-[#98989D]">
              Total Komisi
            </p>
            <p
              id="report-total-commission"
              className="tabular-nums mt-1.5 text-[32px] font-bold leading-none tracking-[-0.03em] text-emerald-600 dark:text-emerald-400"
            >
              {formatIDR(summary.totalCommission)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[13px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            <Users className="h-3.5 w-3.5" />
            <span id="report-total-patients" className="tabular-nums">
              {summary.totalPatients} pasien
            </span>
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-black/[0.06] pt-3.5 text-[12px] dark:border-white/[0.08]">
          <div>
            <p className="text-slate-500 dark:text-[#98989D]">Rata-rata / Pasien</p>
            <p className="tabular-nums mt-0.5 text-[14.5px] font-bold text-slate-900 dark:text-white">
              {formatIDR(avgPerPatient)}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-[#98989D]">Hari Aktif Praktik</p>
            <p className="tabular-nums mt-0.5 text-[14.5px] font-bold text-slate-900 dark:text-white">
              {activeDaysCount} hari
            </p>
          </div>
        </div>
      </section>

      {/* Morning vs Night Detailed Metrics */}
      <section aria-label="Rincian Shift Pagi dan Malam" className="grid grid-cols-2 gap-3">
        <div className="ios-card rounded-[20px] p-4">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-amber-700 dark:text-amber-300">
            <Sun className="h-4 w-4" />
            Shift Pagi
          </div>
          <p
            id="report-morning-commission"
            className="tabular-nums mt-2 text-[20px] font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {formatIDR(summary.morningCommission)}
          </p>
          <p
            id="report-morning-patients"
            className="tabular-nums mt-1 text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]"
          >
            {summary.morningPatients} pasien
          </p>
        </div>

        <div className="ios-card rounded-[20px] p-4">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-sky-700 dark:text-sky-300">
            <Moon className="h-4 w-4" />
            Shift Malam
          </div>
          <p
            id="report-evening-commission"
            className="tabular-nums mt-2 text-[20px] font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {formatIDR(summary.eveningCommission)}
          </p>
          <p
            id="report-evening-patients"
            className="tabular-nums mt-1 text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]"
          >
            {summary.eveningPatients} pasien
          </p>
        </div>
      </section>

      {/* Shift Comparison Chart */}
      <section aria-label="Grafik Perbandingan Shift" className="ios-card rounded-[22px] p-4">
        <div className="mb-3">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
            Perbandingan Komisi Pagi & Malam
          </h2>
          <p className="text-[12px] text-slate-500 dark:text-[#98989D]">{range.title}</p>
        </div>
        <ShiftComparisonChart summary={summary} isDark={isDark} />
      </section>

      {/* Multi-day Trend Chart */}
      {dailySeries.length > 1 && (
        <section aria-label="Tren Harian Periode" className="ios-card rounded-[22px] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
                Tren Komisi Harian
              </h2>
              <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
                Akumulasi Shift Pagi & Malam per tanggal
              </p>
            </div>
          </div>
          <PeriodTrendChart data={dailySeries} isDark={isDark} />
        </section>
      )}
    </div>
  );
}

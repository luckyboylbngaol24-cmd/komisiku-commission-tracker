import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  RotateCcw,
  Share,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { PwaStatus } from '../hooks/usePwaStatus';
import type { ThemeMode, Transaction } from '../types/transaction';
import { formatIDR } from '../utils/commission';
import { formatMonthYear } from '../utils/dateJakarta';
import {
  exportDatabaseBackupJSON,
  exportMonthlyReportExcel,
  exportTransactionsCSV,
  exportTransactionsExcel,
  parseAndValidateBackupJSON,
  type ParsedBackupResult,
} from '../utils/exportBackup';
import { computeMonthlySummaries, computeSummary } from '../utils/stats';
import { SegmentedControl } from '../components/common/SegmentedControl';

interface SettingsPageProps {
  transactions: Transaction[];
  today: string;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  pwaStatus: PwaStatus;
  onRestoreBackup: (
    transactions: Transaction[],
    mode: 'merge' | 'replace',
  ) => Promise<void>;
  onRequestClearAll: () => void;
  onNotify: (message: string, detail?: string, tone?: 'success' | 'warning' | 'error' | 'info') => void;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsPage({
  transactions,
  today,
  theme,
  onChangeTheme,
  pwaStatus,
  onRestoreBackup,
  onRequestClearAll,
  onNotify,
}: SettingsPageProps) {
  const currentMonthKey = today.slice(0, 7);
  const [selectedExportMonth, setSelectedExportMonth] = useState<string>(currentMonthKey);
  const [pendingRestore, setPendingRestore] = useState<ParsedBackupResult | null>(null);
  const [restoreFileName, setRestoreFileName] = useState<string>('');
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [isRestoring, setIsRestoring] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalSummary = useMemo(() => computeSummary(transactions), [transactions]);

  const availableMonths = useMemo(() => {
    const monthly = computeMonthlySummaries(transactions);
    const keys = new Set<string>([currentMonthKey]);
    for (const m of monthly) keys.add(m.monthKey);
    return Array.from(keys).sort((a, b) => (a < b ? 1 : -1));
  }, [transactions, currentMonthKey]);

  const handleExportCsv = () => {
    const filename = exportTransactionsCSV(transactions);
    onNotify('Export CSV selesai', `${filename} siap dibuka di Excel / Google Sheets`);
  };

  const handleExportExcel = () => {
    const filename = exportTransactionsExcel(transactions);
    onNotify('Export Excel (.xlsx) selesai', `${filename} berisi 3 sheet lengkap`);
  };

  const handleExportMonthly = () => {
    const res = exportMonthlyReportExcel(transactions, selectedExportMonth);
    onNotify(
      `Laporan ${formatMonthYear(selectedExportMonth)} diunduh`,
      `${res.filename} (${res.count} transaksi)`,
    );
  };

  const handleBackupJson = () => {
    const filename = exportDatabaseBackupJSON(transactions);
    onNotify('Backup database berhasil', `${filename} (${transactions.length} transaksi)`);
  };

  const handleSelectBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseAndValidateBackupJSON(text);
      if (!parsed.ok) {
        onNotify('File backup tidak valid', parsed.error, 'error');
        return;
      }
      setPendingRestore(parsed);
      setRestoreFileName(file.name);
      setRestoreMode(transactions.length === 0 ? 'replace' : 'merge');
    } catch {
      onNotify('Gagal membaca file backup', 'Pastikan file berformat .json', 'error');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore || isRestoring) return;
    setIsRestoring(true);
    try {
      await onRestoreBackup(pendingRestore.transactions, restoreMode);
      setPendingRestore(null);
      setRestoreFileName('');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="pt-1">
        <p className="text-[12.5px] font-medium text-slate-500 dark:text-[#98989D]">
          Preferensi, Export & Backup Lokal
        </p>
        <h1 className="mt-0.5 text-[28px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white">
          Pengaturan
        </h1>
      </header>

      {/* Appearance / Theme */}
      <section aria-label="Tampilan" className="ios-card rounded-[22px] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Tampilan
            </h2>
            <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
              Mendukung Light Mode & Dark Mode OLED
            </p>
          </div>
        </div>
        <SegmentedControl
          ariaLabel="Pilih tema aplikasi"
          value={theme}
          onChange={onChangeTheme}
          options={[
            { value: 'system', label: 'Sistem' },
            { value: 'light', label: 'Terang' },
            { value: 'dark', label: 'Gelap' },
          ]}
        />
      </section>

      {/* Export Data Section */}
      <section aria-label="Export Data" className="ios-card overflow-hidden rounded-[22px]">
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
            Export Data
          </h2>
          <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
            Kompatibel langsung dengan Microsoft Excel & Google Sheets
          </p>
        </div>

        <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
          {/* Export CSV */}
          <button
            id="btn-export-csv"
            type="button"
            onClick={handleExportCsv}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-black/[0.03] dark:active:bg-white/[0.04]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400">
                <FileText className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-slate-900 dark:text-white">
                  Export CSV
                </p>
                <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
                  Seluruh riwayat & ringkasan ({transactions.length} transaksi)
                </p>
              </div>
            </div>
            <Download className="h-4.5 w-4.5 shrink-0 text-slate-400 dark:text-[#8E8E93]" />
          </button>

          {/* Export Excel */}
          <button
            id="btn-export-xlsx"
            type="button"
            onClick={handleExportExcel}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-black/[0.03] dark:active:bg-white/[0.04]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400">
                <FileSpreadsheet className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-slate-900 dark:text-white">
                  Export Excel (.xlsx)
                </p>
                <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
                  3 sheet: Ringkasan, Riwayat Transaksi, Rekap Bulanan
                </p>
              </div>
            </div>
            <Download className="h-4.5 w-4.5 shrink-0 text-slate-400 dark:text-[#8E8E93]" />
          </button>

          {/* Export Monthly Report */}
          <div className="space-y-2.5 px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[14px] font-semibold text-slate-900 dark:text-white">
                  Export Laporan Bulanan
                </p>
                <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
                  Ringkasan + rekap harian + rincian per bulan (.xlsx)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                id="select-export-month"
                value={selectedExportMonth}
                onChange={(e) => setSelectedExportMonth(e.target.value)}
                aria-label="Pilih bulan laporan"
                className="h-10 flex-1 rounded-xl bg-[#F2F2F7] px-3 text-[13.5px] font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-[#2C2C2E] dark:text-white"
              >
                {availableMonths.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthYear(mk)}
                  </option>
                ))}
              </select>
              <button
                id="btn-export-monthly"
                type="button"
                onClick={handleExportMonthly}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-[13px] font-semibold text-white transition active:scale-95 dark:bg-emerald-500 dark:text-[#031F16]"
              >
                <Download className="h-4 w-4" />
                Unduh
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Backup & Restore Database */}
      <section aria-label="Backup dan Restore" className="ios-card overflow-hidden rounded-[22px]">
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
            Backup & Restore Database
          </h2>
          <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
            Simpan salinan penuh database lokal untuk pindah perangkat atau cadangan
          </p>
        </div>

        <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
          <button
            id="btn-backup-json"
            type="button"
            onClick={handleBackupJson}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition active:bg-black/[0.03] dark:active:bg-white/[0.04]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:bg-sky-400/15 dark:text-sky-400">
                <Database className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[14px] font-semibold text-slate-900 dark:text-white">
                  Backup Seluruh Database (.json)
                </p>
                <p className="tabular-nums text-[12px] text-slate-500 dark:text-[#98989D]">
                  {transactions.length} transaksi · Total {formatIDR(totalSummary.totalCommission)}
                </p>
              </div>
            </div>
            <Download className="h-4.5 w-4.5 shrink-0 text-slate-400 dark:text-[#8E8E93]" />
          </button>

          <div className="px-4 py-3.5">
            <input
              ref={fileInputRef}
              id="input-restore-file"
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleSelectBackupFile(e)}
              className="hidden"
            />
            <button
              id="btn-restore-choose"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-between gap-3 text-left transition active:opacity-75"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300">
                  <Upload className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-slate-900 dark:text-white">
                    Restore Data dari File Backup
                  </p>
                  <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
                    Pilih file .json hasil backup sebelumnya
                  </p>
                </div>
              </div>
              <RotateCcw className="h-4.5 w-4.5 shrink-0 text-slate-400 dark:text-[#8E8E93]" />
            </button>

            {/* Restore Preview & Mode Confirmation */}
            {pendingRestore && (
              <div
                id="restore-preview-panel"
                className="mt-3.5 space-y-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3.5 dark:border-emerald-400/25 dark:bg-emerald-500/[0.10]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                      Siap Dipulihkan: {restoreFileName}
                    </p>
                    <p className="tabular-nums mt-0.5 text-[12px] text-slate-600 dark:text-[#D1D1D6]">
                      {pendingRestore.transactions.length} transaksi · Total{' '}
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {formatIDR(pendingRestore.totalCommission)}
                      </span>
                    </p>
                  </div>
                </div>

                <SegmentedControl
                  ariaLabel="Pilih mode restore"
                  size="sm"
                  value={restoreMode}
                  onChange={setRestoreMode}
                  options={[
                    { value: 'merge', label: 'Gabungkan (Aman)' },
                    { value: 'replace', label: 'Ganti Semua' },
                  ]}
                />

                <p className="text-[11.5px] leading-snug text-slate-600 dark:text-[#AEAEB2]">
                  {restoreMode === 'merge'
                    ? 'Transaksi dari backup akan digabungkan dengan data saat ini tanpa menghapus data yang belum ada di backup.'
                    : 'Seluruh data saat ini akan diganti sepenuhnya dengan isi file backup.'}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isRestoring}
                    onClick={() => {
                      setPendingRestore(null);
                      setRestoreFileName('');
                    }}
                    className="h-10 rounded-xl bg-black/[0.06] text-[13px] font-semibold text-slate-700 dark:bg-white/[0.1] dark:text-[#E5E5EA]"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-confirm-restore"
                    type="button"
                    disabled={isRestoring}
                    onClick={() => void handleConfirmRestore()}
                    className="h-10 rounded-xl bg-emerald-600 text-[13px] font-semibold text-white dark:bg-emerald-500 dark:text-[#031F16]"
                  >
                    {isRestoring ? 'Memulihkan...' : 'Pulihkan Data'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Commission Rules Reference */}
      <section aria-label="Aturan Komisi" className="ios-card rounded-[22px] p-4">
        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
          Aturan Komisi Otomatis
        </h2>
        <div className="mt-3 space-y-2 text-[13px]">
          <div className="flex items-center justify-between rounded-xl bg-[#F7F7FA] px-3.5 py-2.5 dark:bg-[#252528]">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Shift Pagi</p>
              <p className="tabular-nums text-[12px] text-slate-500 dark:text-[#98989D]">
                09:00 – 16:59 WIB
              </p>
            </div>
            <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
              Rp100.000
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#F7F7FA] px-3.5 py-2.5 dark:bg-[#252528]">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Shift Malam</p>
              <p className="tabular-nums text-[12px] text-slate-500 dark:text-[#98989D]">
                17:00 – 21:00 WIB
              </p>
            </div>
            <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
              Rp150.000
            </span>
          </div>

          <div className="flex items-center justify-between px-1 pt-1 text-[12px] text-slate-500 dark:text-[#98989D]">
            <span>Kalender & Zona Waktu</span>
            <span className="font-semibold text-slate-700 dark:text-[#E5E5EA]">
              Asia/Jakarta (WIB)
            </span>
          </div>
        </div>
      </section>

      {/* Local Storage & iPhone PWA Install Guide */}
      <section aria-label="Penyimpanan Lokal dan iPhone PWA" className="ios-card rounded-[22px] p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Penyimpanan Lokal & Offline
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            Local-First
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-xl bg-[#F7F7FA] p-3 dark:bg-[#252528]">
            <p className="text-slate-500 dark:text-[#98989D]">Database IndexedDB</p>
            <p className="tabular-nums mt-0.5 font-bold text-slate-900 dark:text-white">
              {transactions.length} transaksi ({formatBytes(pwaStatus.storageUsageBytes)})
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F7FA] p-3 dark:bg-[#252528]">
            <p className="text-slate-500 dark:text-[#98989D]">Status Perangkat</p>
            <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
              {pwaStatus.isStandalone ? 'Terpasang (PWA)' : pwaStatus.isOnline ? 'Siap Offline' : 'Offline Aktif'}
            </p>
          </div>
        </div>

        {!pwaStatus.isStandalone && (
          <div className="mt-3 rounded-2xl bg-[#F7F7FA] p-3.5 dark:bg-[#252528]">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-900 dark:text-white">
              <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Cara Install di iPhone (Add to Home Screen)
            </div>
            <ol className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-slate-600 dark:text-[#AEAEB2]">
              <li className="flex items-start gap-2">
                <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">1.</span>
                <span>
                  Buka aplikasi ini menggunakan <strong>Safari</strong> di iPhone.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">2.</span>
                <span className="inline-flex flex-wrap items-center gap-1">
                  Ketuk tombol <strong>Bagikan</strong> <Share className="inline h-3.5 w-3.5" /> di bagian bawah layar.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">3.</span>
                <span>
                  Pilih <strong>Add to Home Screen (Tambah ke Layar Utama)</strong> lalu ketuk{' '}
                  <strong>Add</strong>.
                </span>
              </li>
            </ol>
          </div>
        )}

        {pwaStatus.isPersisted && (
          <p className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            Penyimpanan persisten aktif — data terlindungi saat aplikasi ditutup atau perangkat restart.
          </p>
        )}
      </section>

      {/* Danger Zone: Reset Local Data */}
      {transactions.length > 0 && (
        <section aria-label="Reset Data" className="ios-card rounded-[22px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[14px] font-semibold text-red-600 dark:text-red-400">
                Hapus Semua Data Lokal
              </h2>
              <p className="text-[12px] text-slate-500 dark:text-[#98989D]">
                Disarankan melakukan Backup JSON terlebih dahulu
              </p>
            </div>
            <button
              id="btn-clear-all-data"
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-500/10 px-3 py-2 text-[12.5px] font-semibold text-red-600 transition active:scale-95 dark:bg-red-500/15 dark:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

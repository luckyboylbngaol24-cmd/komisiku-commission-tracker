import * as XLSX from 'xlsx';
import type { BackupPayload, ShiftType, Transaction } from '../types/transaction';
import { getShiftLabel } from './commission';
import {
  formatDateDDMMYYYY,
  formatMonthYear,
  getJakartaDateString,
  getJakartaIsoTimestamp,
  getJakartaTimeString,
  getMonthBounds,
  parseDateParts,
} from './dateJakarta';
import {
  buildRangeDailySeries,
  computeMonthlySummaries,
  computeSummary,
  filterByDateRange,
  sortTransactionsAsc,
} from './stats';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/** Build RFC-4180 CSV content with UTF-8 BOM for clean opening in Microsoft Excel & Google Sheets */
export function buildCsvContent(transactions: readonly Transaction[]): string {
  const sorted = sortTransactionsAsc(transactions);
  const headers = [
    'No',
    'Tanggal',
    'Jam',
    'Shift',
    'Nominal Komisi (IDR)',
    'ID Transaksi',
    'Dibuat Pada',
    'Diperbarui Pada',
  ];

  const rows = sorted.map((tx, idx) => [
    idx + 1,
    formatDateDDMMYYYY(tx.date),
    tx.time,
    getShiftLabel(tx.shift),
    tx.commission_amount,
    tx.id,
    tx.created_at,
    tx.updated_at,
  ]);

  const summary = computeSummary(sorted);
  const summaryRows: Array<Array<string | number>> = [
    [],
    ['RINGKASAN', '', '', '', '', '', '', ''],
    ['Total Pasien', summary.totalPatients, '', 'Total Komisi (IDR)', summary.totalCommission, '', '', ''],
    ['Pasien Shift Pagi', summary.morningPatients, '', 'Komisi Shift Pagi (IDR)', summary.morningCommission, '', '', ''],
    ['Pasien Shift Malam', summary.eveningPatients, '', 'Komisi Shift Malam (IDR)', summary.eveningCommission, '', '', ''],
  ];

  const lines = [headers, ...rows, ...summaryRows].map((cols) =>
    cols.map(escapeCsvCell).join(','),
  );

  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportTransactionsCSV(
  transactions: readonly Transaction[],
  filenamePrefix = 'komisi-pasien',
): string {
  const csv = buildCsvContent(transactions);
  const today = getJakartaDateString();
  const filename = `${filenamePrefix}-${today}.csv`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
  return filename;
}

/** Build multi-sheet Excel workbook (.xlsx) compatible with Microsoft Excel and Google Sheets */
export function buildTransactionsWorkbook(transactions: readonly Transaction[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const sorted = sortTransactionsAsc(transactions);
  const summary = computeSummary(sorted);

  // Sheet 1: Ringkasan
  const summaryData = [
    ['LAPORAN KOMISI PRIBADI'],
    ['Diekspor Pada', getJakartaIsoTimestamp()],
    ['Zona Waktu', 'Asia/Jakarta (WIB)'],
    [],
    ['Kategori', 'Jumlah Pasien', 'Total Komisi (IDR)'],
    ['Shift Pagi (09:00–16:59)', summary.morningPatients, summary.morningCommission],
    ['Shift Malam (17:00–21:00)', summary.eveningPatients, summary.eveningCommission],
    ['TOTAL KESELURUHAN', summary.totalPatients, summary.totalCommission],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  wsSummary['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  // Sheet 2: Transaksi
  const txRows = sorted.map((tx, idx) => ({
    No: idx + 1,
    Tanggal: formatDateDDMMYYYY(tx.date),
    Jam: tx.time,
    Shift: getShiftLabel(tx.shift),
    'Komisi (IDR)': tx.commission_amount,
    'Tanggal ISO': tx.date,
    'ID Transaksi': tx.id,
  }));
  const wsTx =
    txRows.length > 0
      ? XLSX.utils.json_to_sheet(txRows)
      : XLSX.utils.aoa_to_sheet([['No', 'Tanggal', 'Jam', 'Shift', 'Komisi (IDR)', 'Tanggal ISO', 'ID Transaksi']]);
  wsTx['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 9 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 38 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTx, 'Riwayat Transaksi');

  // Sheet 3: Rekap Bulanan
  const monthly = computeMonthlySummaries(sorted);
  const monthlyRows = monthly.map((m) => ({
    Bulan: m.monthLabel,
    'Pasien Pagi': m.morningPatients,
    'Komisi Pagi (IDR)': m.morningCommission,
    'Pasien Malam': m.eveningPatients,
    'Komisi Malam (IDR)': m.eveningCommission,
    'Total Pasien': m.totalPatients,
    'Total Komisi (IDR)': m.totalCommission,
  }));
  const wsMonthly =
    monthlyRows.length > 0
      ? XLSX.utils.json_to_sheet(monthlyRows)
      : XLSX.utils.aoa_to_sheet([
          [
            'Bulan',
            'Pasien Pagi',
            'Komisi Pagi (IDR)',
            'Pasien Malam',
            'Komisi Malam (IDR)',
            'Total Pasien',
            'Total Komisi (IDR)',
          ],
        ]);
  wsMonthly['!cols'] = [
    { wch: 18 },
    { wch: 13 },
    { wch: 18 },
    { wch: 13 },
    { wch: 19 },
    { wch: 14 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsMonthly, 'Rekap Bulanan');

  return wb;
}

export function exportTransactionsExcel(
  transactions: readonly Transaction[],
  filenamePrefix = 'komisi-pasien',
): string {
  const wb = buildTransactionsWorkbook(transactions);
  const today = getJakartaDateString();
  const filename = `${filenamePrefix}-${today}.xlsx`;
  const arrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename);
  return filename;
}

/** Export dedicated Monthly Report (.xlsx) containing summary, daily breakdown, and detail rows */
export function exportMonthlyReportExcel(
  allTransactions: readonly Transaction[],
  monthKey: string,
): { filename: string; count: number } {
  const { start, end } = getMonthBounds(monthKey);
  const monthTx = sortTransactionsAsc(filterByDateRange(allTransactions, start, end));
  const summary = computeSummary(monthTx);
  const monthLabel = formatMonthYear(monthKey);
  const dailySeries = buildRangeDailySeries(monthTx, start, end).filter(
    (d) => d.totalPatients > 0,
  );

  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan Bulanan
  const wsSummary = XLSX.utils.aoa_to_sheet([
    [`LAPORAN KOMISI BULANAN — ${monthLabel.toUpperCase()}`],
    ['Periode', `${formatDateDDMMYYYY(start)} s/d ${formatDateDDMMYYYY(end)}`],
    ['Diekspor Pada', getJakartaIsoTimestamp()],
    [],
    ['Kategori', 'Jumlah Pasien', 'Total Komisi (IDR)'],
    ['Shift Pagi (09:00–16:59)', summary.morningPatients, summary.morningCommission],
    ['Shift Malam (17:00–21:00)', summary.eveningPatients, summary.eveningCommission],
    ['TOTAL BULAN INI', summary.totalPatients, summary.totalCommission],
  ]);
  wsSummary['!cols'] = [{ wch: 30 }, { wch: 18 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  // Sheet 2: Rincian Harian
  const dailyRows = dailySeries.map((d) => ({
    Tanggal: d.displayDate,
    'Pasien Pagi': d.morningPatients,
    'Komisi Pagi (IDR)': d.morningCommission,
    'Pasien Malam': d.eveningPatients,
    'Komisi Malam (IDR)': d.eveningCommission,
    'Total Pasien': d.totalPatients,
    'Total Komisi (IDR)': d.totalCommission,
  }));
  const wsDaily =
    dailyRows.length > 0
      ? XLSX.utils.json_to_sheet(dailyRows)
      : XLSX.utils.aoa_to_sheet([
          [
            'Tanggal',
            'Pasien Pagi',
            'Komisi Pagi (IDR)',
            'Pasien Malam',
            'Komisi Malam (IDR)',
            'Total Pasien',
            'Total Komisi (IDR)',
          ],
        ]);
  wsDaily['!cols'] = [
    { wch: 14 },
    { wch: 13 },
    { wch: 18 },
    { wch: 14 },
    { wch: 19 },
    { wch: 14 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDaily, 'Rekap Harian');

  // Sheet 3: Detail Transaksi
  const detailRows = monthTx.map((tx, idx) => ({
    No: idx + 1,
    Tanggal: formatDateDDMMYYYY(tx.date),
    Jam: tx.time,
    Shift: getShiftLabel(tx.shift),
    'Komisi (IDR)': tx.commission_amount,
    'ID Transaksi': tx.id,
  }));
  const wsDetail =
    detailRows.length > 0
      ? XLSX.utils.json_to_sheet(detailRows)
      : XLSX.utils.aoa_to_sheet([['No', 'Tanggal', 'Jam', 'Shift', 'Komisi (IDR)', 'ID Transaksi']]);
  wsDetail['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 9 },
    { wch: 14 },
    { wch: 16 },
    { wch: 38 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Transaksi');

  const filename = `laporan-komisi-${monthKey}.xlsx`;
  const arrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename);
  return { filename, count: monthTx.length };
}

/** Create full JSON database backup payload */
export function buildBackupPayload(transactions: readonly Transaction[]): BackupPayload {
  const sorted = sortTransactionsAsc(transactions);
  const summary = computeSummary(sorted);
  return {
    app: 'personal-commission-tracker',
    schemaVersion: 1,
    exportedAt: getJakartaIsoTimestamp(),
    timezone: 'Asia/Jakarta',
    transactionCount: sorted.length,
    totalCommission: summary.totalCommission,
    transactions: sorted,
  };
}

export function exportDatabaseBackupJSON(transactions: readonly Transaction[]): string {
  const payload = buildBackupPayload(transactions);
  const datePart = getJakartaDateString().replaceAll('-', '');
  const timePart = getJakartaTimeString().replaceAll(':', '');
  const filename = `backup-komisi-${datePart}-${timePart}.json`;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename);
  return filename;
}

export interface ParsedBackupResult {
  ok: true;
  transactions: Transaction[];
  exportedAt: string | null;
  totalCommission: number;
}

export interface ParsedBackupError {
  ok: false;
  error: string;
}

function isValidTimeHHMM(time: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return false;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function isValidShift(shift: unknown): shift is ShiftType {
  return shift === 'pagi' || shift === 'malam';
}

/** Strictly parse and validate a backup JSON string before restoring */
export function parseAndValidateBackupJSON(
  rawText: string,
): ParsedBackupResult | ParsedBackupError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File backup bukan format JSON yang valid.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Struktur file backup tidak valid.' };
  }

  const obj = parsed as Record<string, unknown>;
  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(obj.transactions)
      ? obj.transactions
      : null;

  if (!rawList) {
    return {
      ok: false,
      error: 'File backup tidak memiliki daftar transaksi yang valid.',
    };
  }

  const validated: Transaction[] = [];
  const seenIds = new Set<string>();
  const nowIso = getJakartaIsoTimestamp();

  for (let i = 0; i < rawList.length; i += 1) {
    const item = rawList[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `Data transaksi pada baris ke-${i + 1} rusak.` };
    }
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : '';
    const date = typeof rec.date === 'string' ? rec.date.trim() : '';
    const time = typeof rec.time === 'string' ? rec.time.trim() : '';
    const shift = rec.shift;
    const amount = Number(rec.commission_amount);

    if (!id) {
      return { ok: false, error: `Transaksi ke-${i + 1} tidak memiliki ID valid.` };
    }
    if (!parseDateParts(date)) {
      return {
        ok: false,
        error: `Transaksi ke-${i + 1} memiliki format tanggal tidak valid ("${date}").`,
      };
    }
    if (!isValidTimeHHMM(time)) {
      return {
        ok: false,
        error: `Transaksi ke-${i + 1} memiliki format jam tidak valid ("${time}").`,
      };
    }
    if (!isValidShift(shift)) {
      return {
        ok: false,
        error: `Transaksi ke-${i + 1} memiliki shift tidak valid ("${String(shift)}").`,
      };
    }
    if (!Number.isFinite(amount) || amount < 0) {
      return {
        ok: false,
        error: `Transaksi ke-${i + 1} memiliki nominal komisi tidak valid.`,
      };
    }
    if (seenIds.has(id)) {
      continue; // Deduplicate identical IDs safely
    }
    seenIds.add(id);

    validated.push({
      id,
      date,
      time,
      shift,
      commission_amount: Math.round(amount),
      created_at:
        typeof rec.created_at === 'string' && rec.created_at ? rec.created_at : nowIso,
      updated_at:
        typeof rec.updated_at === 'string' && rec.updated_at ? rec.updated_at : nowIso,
    });
  }

  const summary = computeSummary(validated);
  return {
    ok: true,
    transactions: validated,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : null,
    totalCommission: summary.totalCommission,
  };
}

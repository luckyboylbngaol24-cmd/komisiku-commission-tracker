import 'fake-indexeddb/auto';
import * as XLSX from 'xlsx';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addTransaction,
  CommissionDatabase,
  deleteTransaction,
  restoreTransactions,
  updateTransaction,
} from '../db/database';
import {
  calculateShiftFromTime,
  formatIDR,
  isManuallyAdjusted,
} from '../utils/commission';
import {
  formatDateDDMMYYYY,
  getJakartaDateString,
  getJakartaTimeString,
  getMonthBounds,
  getWeekBounds,
  matchesDateSearch,
} from '../utils/dateJakarta';
import {
  buildBackupPayload,
  buildCsvContent,
  buildTransactionsWorkbook,
  parseAndValidateBackupJSON,
} from '../utils/exportBackup';
import {
  buildLast7DaysSeries,
  computeMonthlySummaries,
  computeSummary,
  filterByDateRange,
  groupTransactionsByDate,
} from '../utils/stats';

describe('Aturan Komisi Otomatis (Shift Pagi & Malam)', () => {
  it('menghitung Shift Pagi Rp100.000 pada rentang 09:00–16:59', () => {
    for (const time of ['09:00', '09:30', '14:15', '16:59']) {
      const res = calculateShiftFromTime(time);
      expect(res.isValid).toBe(true);
      expect(res.shift).toBe('pagi');
      expect(res.commission_amount).toBe(100_000);
    }
  });

  it('menghitung Shift Malam Rp150.000 pada rentang 17:00–21:00', () => {
    for (const time of ['17:00', '17:30', '20:00', '21:00']) {
      const res = calculateShiftFromTime(time);
      expect(res.isValid).toBe(true);
      expect(res.shift).toBe('malam');
      expect(res.commission_amount).toBe(150_000);
    }
  });

  it('menolak dan tidak mengisi komisi otomatis di luar jam operasional', () => {
    for (const time of ['00:00', '08:59', '21:01', '23:30']) {
      const res = calculateShiftFromTime(time);
      expect(res.isValid).toBe(false);
      expect(res.shift).toBeNull();
      expect(res.commission_amount).toBeNull();
      expect(res.reason).toBeTruthy();
    }
  });

  it('memformat Rupiah tanpa desimal dan mendeteksi edit manual', () => {
    expect(formatIDR(100_000)).toBe('Rp100.000');
    expect(formatIDR(1_250_000)).toBe('Rp1.250.000');
    expect(isManuallyAdjusted('09:30', 'pagi', 100_000)).toBe(false);
    expect(isManuallyAdjusted('09:30', 'pagi', 120_000)).toBe(true);
    expect(isManuallyAdjusted('09:30', 'malam', 150_000)).toBe(true);
  });
});

describe('Kalender & Zona Waktu Indonesia (Asia/Jakarta)', () => {
  it('mengikuti tanggal dan jam Asia/Jakarta (WIB UTC+7), bukan UTC', () => {
    // 2026-12-01 18:30 UTC === 2026-12-02 01:30 WIB
    const utcEvening = new Date('2026-12-01T18:30:00Z');
    expect(getJakartaDateString(utcEvening)).toBe('2026-12-02');
    expect(getJakartaTimeString(utcEvening)).toBe('01:30');

    // 2026-12-01 10:15 UTC === 2026-12-01 17:15 WIB
    const wibNightShift = new Date('2026-12-01T10:15:00Z');
    expect(getJakartaDateString(wibNightShift)).toBe('2026-12-01');
    expect(getJakartaTimeString(wibNightShift)).toBe('17:15');
  });

  it('memformat DD/MM/YYYY, batas minggu Senin–Minggu, batas bulan, dan pencarian tanggal', () => {
    expect(formatDateDDMMYYYY('2026-12-01')).toBe('01/12/2026');
    // 2026-12-06 is Sunday -> week is Mon 2026-11-30 to Sun 2026-12-06
    expect(getWeekBounds('2026-12-06')).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
    });
    expect(getMonthBounds('2024-02-10')).toEqual({
      monthKey: '2024-02',
      start: '2024-02-01',
      end: '2024-02-29',
    });
    expect(matchesDateSearch('2026-12-01', '01/12/2026')).toBe(true);
    expect(matchesDateSearch('2026-12-01', 'desember')).toBe(true);
    expect(matchesDateSearch('2026-12-01', 'november')).toBe(false);
  });
});

describe('Database Lokal Dexie.js, Agregasi, Export & Backup/Restore', () => {
  let testDb: CommissionDatabase;

  beforeEach(() => {
    testDb = new CommissionDatabase(`test-db-${Date.now()}-${Math.random()}`);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('menyimpan, memperbarui tanggal/nominal, menghapus transaksi, dan menjaga akurasi total', async () => {
    const t1 = await addTransaction(
      { date: '2026-12-01', time: '09:30', shift: 'pagi', commission_amount: 100_000 },
      testDb,
    );
    const t2 = await addTransaction(
      { date: '2026-12-01', time: '17:30', shift: 'malam', commission_amount: 150_000 },
      testDb,
    );
    const t3 = await addTransaction(
      { date: '2026-11-30', time: '14:15', shift: 'pagi', commission_amount: 100_000 },
      testDb,
    );

    let all = await testDb.transactions.toArray();
    expect(all).toHaveLength(3);
    expect(computeSummary(all)).toEqual({
      totalPatients: 3,
      totalCommission: 350_000,
      morningPatients: 2,
      morningCommission: 200_000,
      eveningPatients: 1,
      eveningCommission: 150_000,
    });

    // Manual nominal edit + date change updates totals & monthly report accurately
    await updateTransaction(
      t1.id,
      { date: '2026-12-02', time: '10:00', shift: 'pagi', commission_amount: 125_000 },
      testDb,
    );
    all = await testDb.transactions.toArray();
    expect(computeSummary(all).totalCommission).toBe(375_000);
    expect(filterByDateRange(all, '2026-12-01', '2026-12-01')).toHaveLength(1);
    expect(filterByDateRange(all, '2026-12-02', '2026-12-02')).toHaveLength(1);

    // Delete removes transaction permanently from calculations
    await deleteTransaction(t2.id, testDb);
    all = await testDb.transactions.toArray();
    expect(all).toHaveLength(2);
    expect(computeSummary(all)).toEqual({
      totalPatients: 2,
      totalCommission: 225_000,
      morningPatients: 2,
      morningCommission: 225_000,
      eveningPatients: 0,
      eveningCommission: 0,
    });

    // Grouping & 7-day series & monthly breakdown
    const grouped = groupTransactionsByDate(all);
    expect(grouped.map((g) => g.date)).toEqual(['2026-12-02', '2026-11-30']);
    const sevenDays = buildLast7DaysSeries(all, '2026-12-02');
    expect(sevenDays).toHaveLength(7);
    expect(sevenDays[6].totalCommission).toBe(125_000);
    const monthly = computeMonthlySummaries(all);
    expect(monthly.map((m) => m.monthKey)).toEqual(['2026-12', '2026-11']);
    expect(t3.id).toBeTruthy();
  });

  it('menghasilkan CSV & Excel valid serta Backup/Restore JSON penuh (merge & replace)', async () => {
    await addTransaction(
      { date: '2026-12-01', time: '09:30', shift: 'pagi', commission_amount: 100_000 },
      testDb,
    );
    await addTransaction(
      { date: '2026-12-01', time: '20:00', shift: 'malam', commission_amount: 150_000 },
      testDb,
    );

    const original = await testDb.transactions.toArray();

    // CSV includes UTF-8 BOM, DD/MM/YYYY date, and numeric totals
    const csv = buildCsvContent(original);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('01/12/2026');
    expect(csv).toContain('Shift Pagi');
    expect(csv).toContain('Shift Malam');
    expect(csv).toContain('250000');

    // Excel workbook builds valid binary and contains 3 expected sheets
    const wb = buildTransactionsWorkbook(original);
    expect(wb.SheetNames).toEqual(['Ringkasan', 'Riwayat Transaksi', 'Rekap Bulanan']);
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const reread = XLSX.read(buf, { type: 'array' });
    expect(reread.SheetNames).toEqual(['Ringkasan', 'Riwayat Transaksi', 'Rekap Bulanan']);

    // Backup & Restore round-trip
    const backup = buildBackupPayload(original);
    const parsed = parseAndValidateBackupJSON(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.transactions).toHaveLength(2);
    expect(parsed.totalCommission).toBe(250_000);

    // Add an extra local item, test merge preserves all 3
    await addTransaction(
      { date: '2026-12-02', time: '14:00', shift: 'pagi', commission_amount: 100_000 },
      testDb,
    );
    const merged = await restoreTransactions(parsed.transactions, 'merge', testDb);
    expect(merged.totalCount).toBe(3);

    // Test replace restores exact 2 items from backup
    const replaced = await restoreTransactions(parsed.transactions, 'replace', testDb);
    expect(replaced.totalCount).toBe(2);

    // Invalid JSON backup must be rejected cleanly
    expect(parseAndValidateBackupJSON('{broken').ok).toBe(false);
    expect(
      parseAndValidateBackupJSON(
        JSON.stringify({ transactions: [{ id: '1', date: 'bad', time: '09:00', shift: 'pagi', commission_amount: 100 }] }),
      ).ok,
    ).toBe(false);
  });
});

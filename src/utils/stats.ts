import type {
  CommissionSummary,
  DailySeriesPoint,
  MonthlySummaryRow,
  Transaction,
} from '../types/transaction';
import {
  formatDateDDMMYYYY,
  formatDateShort,
  formatMonthYear,
  getDateRangeList,
  getDayNameShort,
  getLastNDays,
} from './dateJakarta';

/** Compute exact totals from a list of transactions */
export function computeSummary(transactions: readonly Transaction[]): CommissionSummary {
  let morningPatients = 0;
  let morningCommission = 0;
  let eveningPatients = 0;
  let eveningCommission = 0;

  for (const tx of transactions) {
    const amount = Number.isFinite(tx.commission_amount) ? tx.commission_amount : 0;
    if (tx.shift === 'pagi') {
      morningPatients += 1;
      morningCommission += amount;
    } else {
      eveningPatients += 1;
      eveningCommission += amount;
    }
  }

  return {
    totalPatients: morningPatients + eveningPatients,
    totalCommission: morningCommission + eveningCommission,
    morningPatients,
    morningCommission,
    eveningPatients,
    eveningCommission,
  };
}

/** Filter transactions within inclusive [startDate, endDate] (YYYY-MM-DD) */
export function filterByDateRange(
  transactions: readonly Transaction[],
  startDate: string,
  endDate: string,
): Transaction[] {
  return transactions.filter((tx) => tx.date >= startDate && tx.date <= endDate);
}

/** Sort transactions newest first (by date desc, time desc, created_at desc) */
export function sortTransactionsDesc(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.time !== b.time) return a.time < b.time ? 1 : -1;
    return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0;
  });
}

/** Sort transactions chronological ascending (for export / charts) */
export function sortTransactionsAsc(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.time !== b.time) return a.time < b.time ? -1 : 1;
    return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
  });
}

export interface TransactionDateGroup {
  date: string;
  transactions: Transaction[];
  summary: CommissionSummary;
}

/** Group sorted transactions by date (descending) with per-day subtotals */
export function groupTransactionsByDate(
  transactions: readonly Transaction[],
): TransactionDateGroup[] {
  const sorted = sortTransactionsDesc(transactions);
  const map = new Map<string, Transaction[]>();

  for (const tx of sorted) {
    const list = map.get(tx.date);
    if (list) {
      list.push(tx);
    } else {
      map.set(tx.date, [tx]);
    }
  }

  const groups: TransactionDateGroup[] = [];
  for (const [date, items] of map.entries()) {
    groups.push({
      date,
      transactions: items,
      summary: computeSummary(items),
    });
  }
  return groups;
}

/** Build daily chart series for a given inclusive list of YYYY-MM-DD dates */
export function buildDailySeries(
  transactions: readonly Transaction[],
  dates: readonly string[],
  labelStyle: 'weekday' | 'shortDate' = 'shortDate',
): DailySeriesPoint[] {
  const byDate = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const existing = byDate.get(tx.date);
    if (existing) {
      existing.push(tx);
    } else {
      byDate.set(tx.date, [tx]);
    }
  }

  return dates.map((date) => {
    const items = byDate.get(date) ?? [];
    const summary = computeSummary(items);
    return {
      date,
      label: labelStyle === 'weekday' ? getDayNameShort(date) : formatDateShort(date),
      displayDate: formatDateDDMMYYYY(date),
      morningCommission: summary.morningCommission,
      eveningCommission: summary.eveningCommission,
      totalCommission: summary.totalCommission,
      morningPatients: summary.morningPatients,
      eveningPatients: summary.eveningPatients,
      totalPatients: summary.totalPatients,
    };
  });
}

/** Build 7-day rolling revenue chart ending on todayStr (inclusive) */
export function buildLast7DaysSeries(
  transactions: readonly Transaction[],
  todayStr: string,
): DailySeriesPoint[] {
  const dates = getLastNDays(todayStr, 7);
  return buildDailySeries(transactions, dates, 'weekday');
}

/** Build daily series for an arbitrary date range */
export function buildRangeDailySeries(
  transactions: readonly Transaction[],
  startDate: string,
  endDate: string,
): DailySeriesPoint[] {
  const dates = getDateRangeList(startDate, endDate);
  const style = dates.length <= 7 ? 'weekday' : 'shortDate';
  return buildDailySeries(transactions, dates, style);
}

/** Aggregate transactions by YYYY-MM month (newest month first) */
export function computeMonthlySummaries(
  transactions: readonly Transaction[],
): MonthlySummaryRow[] {
  const map = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const monthKey = tx.date.slice(0, 7);
    const list = map.get(monthKey);
    if (list) {
      list.push(tx);
    } else {
      map.set(monthKey, [tx]);
    }
  }

  const keys = Array.from(map.keys()).sort((a, b) => (a < b ? 1 : -1));
  return keys.map((monthKey) => {
    const summary = computeSummary(map.get(monthKey) ?? []);
    return {
      monthKey,
      monthLabel: formatMonthYear(monthKey),
      ...summary,
    };
  });
}

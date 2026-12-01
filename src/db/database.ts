import Dexie, { type EntityTable } from 'dexie';
import type { ShiftType, Transaction } from '../types/transaction';
import { getJakartaIsoTimestamp, parseDateParts } from '../utils/dateJakarta';
import { parseTimeToMinutes } from '../utils/commission';

export class CommissionDatabase extends Dexie {
  transactions!: EntityTable<Transaction, 'id'>;

  constructor(dbName = 'PersonalCommissionTrackerDB') {
    super(dbName);
    this.version(1).stores({
      transactions: 'id, date, shift, [date+time], created_at',
    });
  }
}

export const db = new CommissionDatabase();

export interface CreateTransactionInput {
  date: string;
  time: string;
  shift: ShiftType;
  commission_amount: number;
}

export interface UpdateTransactionInput {
  date: string;
  time: string;
  shift: ShiftType;
  commission_amount: number;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function assertValidRecord(input: CreateTransactionInput): void {
  if (!parseDateParts(input.date)) {
    throw new Error('Tanggal transaksi tidak valid.');
  }
  if (parseTimeToMinutes(input.time) === null) {
    throw new Error('Waktu transaksi tidak valid.');
  }
  if (input.shift !== 'pagi' && input.shift !== 'malam') {
    throw new Error('Kategori shift tidak valid.');
  }
  if (!Number.isFinite(input.commission_amount) || input.commission_amount < 0) {
    throw new Error('Nominal komisi tidak valid.');
  }
}

/** Add a new transaction into local IndexedDB */
export async function addTransaction(
  input: CreateTransactionInput,
  database: CommissionDatabase = db,
): Promise<Transaction> {
  assertValidRecord(input);
  const now = getJakartaIsoTimestamp();
  const record: Transaction = {
    id: generateId(),
    date: input.date,
    time: input.time,
    shift: input.shift,
    commission_amount: Math.round(input.commission_amount),
    created_at: now,
    updated_at: now,
  };
  await database.transactions.add(record);
  return record;
}

/** Update an existing transaction and refresh updated_at */
export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput,
  database: CommissionDatabase = db,
): Promise<Transaction> {
  assertValidRecord(input);
  const existing = await database.transactions.get(id);
  if (!existing) {
    throw new Error('Transaksi tidak ditemukan.');
  }
  const updated: Transaction = {
    ...existing,
    date: input.date,
    time: input.time,
    shift: input.shift,
    commission_amount: Math.round(input.commission_amount),
    updated_at: getJakartaIsoTimestamp(),
  };
  await database.transactions.put(updated);
  return updated;
}

/** Permanently remove a transaction from IndexedDB */
export async function deleteTransaction(
  id: string,
  database: CommissionDatabase = db,
): Promise<void> {
  await database.transactions.delete(id);
}

/** Atomically restore transactions from backup in either 'replace' or 'merge' mode */
export async function restoreTransactions(
  incoming: readonly Transaction[],
  mode: 'replace' | 'merge',
  database: CommissionDatabase = db,
): Promise<{ importedCount: number; totalCount: number }> {
  await database.transaction('rw', database.transactions, async () => {
    if (mode === 'replace') {
      await database.transactions.clear();
    }
    if (incoming.length > 0) {
      await database.transactions.bulkPut([...incoming]);
    }
  });
  const totalCount = await database.transactions.count();
  return { importedCount: incoming.length, totalCount };
}

/** Clear all transactions (used only after explicit double confirmation) */
export async function clearAllTransactions(
  database: CommissionDatabase = db,
): Promise<void> {
  await database.transactions.clear();
}

/** Ask browser/iOS Safari for persistent IndexedDB storage so OS won't evict data */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      const alreadyPersisted = await navigator.storage.persisted?.();
      if (alreadyPersisted) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
  return false;
}

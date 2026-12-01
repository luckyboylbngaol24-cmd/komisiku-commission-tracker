export type ShiftType = 'pagi' | 'malam';

export interface Transaction {
  id: string;
  /** Canonical local date in Asia/Jakarta: YYYY-MM-DD */
  date: string;
  /** 24-hour handling time in Asia/Jakarta: HH:mm */
  time: string;
  shift: ShiftType;
  commission_amount: number;
  created_at: string;
  updated_at: string;
}

export interface ShiftCalculation {
  isValid: boolean;
  shift: ShiftType | null;
  commission_amount: number | null;
  reason?: string;
}

export interface CommissionSummary {
  totalPatients: number;
  totalCommission: number;
  morningPatients: number;
  morningCommission: number;
  eveningPatients: number;
  eveningCommission: number;
}

export interface DailySeriesPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. 'Sen', '01/12'
  displayDate: string; // DD/MM/YYYY
  morningCommission: number;
  eveningCommission: number;
  totalCommission: number;
  morningPatients: number;
  eveningPatients: number;
  totalPatients: number;
}

export interface MonthlySummaryRow {
  monthKey: string; // YYYY-MM
  monthLabel: string; // e.g. 'Desember 2026'
  morningPatients: number;
  morningCommission: number;
  eveningPatients: number;
  eveningCommission: number;
  totalPatients: number;
  totalCommission: number;
}

export interface BackupPayload {
  app: 'personal-commission-tracker';
  schemaVersion: 1;
  exportedAt: string;
  timezone: 'Asia/Jakarta';
  transactionCount: number;
  totalCommission: number;
  transactions: Transaction[];
}

export type ThemeMode = 'system' | 'light' | 'dark';

export type AppTab = 'dashboard' | 'history' | 'reports' | 'settings';

export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'custom';

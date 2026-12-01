/**
 * Date and time utilities strictly pinned to Indonesia Western Time (Asia/Jakarta, WIB / UTC+7).
 * Avoids browser-timezone drift (e.g. UTC conversion shifting dates between 00:00 and 06:59 WIB).
 */

export const JAKARTA_TIMEZONE = 'Asia/Jakarta';

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const ID_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const ID_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const ID_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

/** Returns current YYYY-MM-DD in Asia/Jakarta */
export function getJakartaDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/** Returns current HH:mm (24-hour) in Asia/Jakarta */
export function getJakartaTimeString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JAKARTA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  let hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  if (hour === '24') hour = '00';
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

/** Returns ISO-like timestamp with explicit +07:00 offset */
export function getJakartaIsoTimestamp(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JAKARTA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}:${get('second')}+07:00`;
}

/** Parse YYYY-MM-DD into numeric parts */
export function parseDateParts(dateStr: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/** Format YYYY-MM-DD as DD/MM/YYYY */
export function formatDateDDMMYYYY(dateStr: string): string {
  const parsed = parseDateParts(dateStr);
  if (!parsed) return dateStr;
  return `${String(parsed.day).padStart(2, '0')}/${String(parsed.month).padStart(2, '0')}/${parsed.year}`;
}

/** Format YYYY-MM-DD as DD/MM */
export function formatDateShort(dateStr: string): string {
  const parsed = parseDateParts(dateStr);
  if (!parsed) return dateStr;
  return `${String(parsed.day).padStart(2, '0')}/${String(parsed.month).padStart(2, '0')}`;
}

/** Day of week (0 = Sunday .. 6 = Saturday) for YYYY-MM-DD */
export function getDayOfWeek(dateStr: string): number {
  const parsed = parseDateParts(dateStr);
  if (!parsed) return 0;
  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
}

export function getDayName(dateStr: string): string {
  return ID_DAYS[getDayOfWeek(dateStr)];
}

export function getDayNameShort(dateStr: string): string {
  return ID_DAYS_SHORT[getDayOfWeek(dateStr)];
}

/** e.g. 'Desember 2026' from '2026-12' or '2026-12-01' */
export function formatMonthYear(monthOrDate: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(monthOrDate);
  if (!match) return monthOrDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return monthOrDate;
  return `${ID_MONTHS[monthIdx]} ${year}`;
}

/** e.g. '01 Des 2026' */
export function formatDateReadable(dateStr: string): string {
  const parsed = parseDateParts(dateStr);
  if (!parsed) return dateStr;
  return `${String(parsed.day).padStart(2, '0')} ${ID_MONTHS_SHORT[parsed.month - 1]} ${parsed.year}`;
}

/** Relative label for grouped headers */
export function formatDateGroupHeader(dateStr: string, todayStr: string): string {
  const formatted = formatDateDDMMYYYY(dateStr);
  if (dateStr === todayStr) {
    return `Hari Ini · ${formatted}`;
  }
  if (dateStr === shiftDays(todayStr, -1)) {
    return `Kemarin · ${formatted}`;
  }
  return `${getDayName(dateStr)}, ${formatted}`;
}

/** Add or subtract days from YYYY-MM-DD safely in UTC calendar arithmetic */
export function shiftDays(dateStr: string, deltaDays: number): string {
  const parsed = parseDateParts(dateStr);
  if (!parsed) return dateStr;
  const d = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Shift YYYY-MM by deltaMonths */
export function shiftMonth(monthKey: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})/.exec(monthKey);
  if (!match) return monthKey;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = new Date(Date.UTC(y, m + deltaMonths, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Monday..Sunday bounds containing dateStr (Indonesian work week) */
export function getWeekBounds(dateStr: string): { start: string; end: string } {
  const dow = getDayOfWeek(dateStr); // 0=Sun, 1=Mon, ... 6=Sat
  const offsetFromMonday = dow === 0 ? -6 : 1 - dow;
  const start = shiftDays(dateStr, offsetFromMonday);
  const end = shiftDays(start, 6);
  return { start, end };
}

/** First and last day of month for YYYY-MM or YYYY-MM-DD */
export function getMonthBounds(monthOrDate: string): { start: string; end: string; monthKey: string } {
  const match = /^(\d{4})-(\d{2})/.exec(monthOrDate);
  const fallback = getJakartaDateString();
  const year = match ? Number(match[1]) : Number(fallback.slice(0, 4));
  const month = match ? Number(match[2]) : Number(fallback.slice(5, 7));
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    monthKey,
    start: `${monthKey}-01`,
    end: `${monthKey}-${String(lastDay).padStart(2, '0')}`,
  };
}

/** Inclusive list of YYYY-MM-DD strings from start to end (capped safely at 366 days) */
export function getDateRangeList(startDate: string, endDate: string): string[] {
  if (startDate > endDate) return [];
  const result: string[] = [];
  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 366) {
    result.push(cursor);
    cursor = shiftDays(cursor, 1);
    guard += 1;
  }
  return result;
}

/** Last N days ending on endDate inclusive (e.g. 7 days) */
export function getLastNDays(endDate: string, count: number): string[] {
  const start = shiftDays(endDate, -(count - 1));
  return getDateRangeList(start, endDate);
}

/** Match a search query against a YYYY-MM-DD date in Indonesian formats (DD/MM/YYYY, DD-MM-YYYY, month name, day name, YYYY-MM-DD) */
export function matchesDateSearch(dateStr: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const parsed = parseDateParts(dateStr);
  if (!parsed) return false;

  const ddmmyyyy = formatDateDDMMYYYY(dateStr).toLowerCase();
  const ddmmDash = ddmmyyyy.replaceAll('/', '-');
  const monthFull = ID_MONTHS[parsed.month - 1].toLowerCase();
  const monthShort = ID_MONTHS_SHORT[parsed.month - 1].toLowerCase();
  const dayFull = getDayName(dateStr).toLowerCase();
  const readable = `${parsed.day} ${monthFull} ${parsed.year}`;
  const readablePadded = `${String(parsed.day).padStart(2, '0')} ${monthFull} ${parsed.year}`;

  const searchable = [
    ddmmyyyy,
    ddmmDash,
    dateStr,
    `${monthFull} ${parsed.year}`,
    `${monthShort} ${parsed.year}`,
    readable,
    readablePadded,
    dayFull,
  ].join(' ');

  return searchable.includes(q);
}

/** Contextual Indonesian greeting based on Asia/Jakarta current hour */
export function getJakartaGreeting(timeStr: string): string {
  const hour = Number(timeStr.slice(0, 2));
  if (hour >= 4 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

/**
 * Port of Laravel App\Helpers\DateHelper.
 */

export function parseIsoDateStart(value: string | Date): Date | null {
  const d = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function isValidDateRange(startDate: string | Date, endDate: string | Date): boolean {
  const start = parseIsoDateStart(startDate);
  const end = parseIsoDateStart(endDate);
  if (!start || !end) return false;
  return start.getTime() <= end.getTime();
}

export function isPastDate(date: string | Date): boolean {
  const target = parseIsoDateStart(date);
  if (!target) return true;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return target.getTime() < today.getTime();
}

/**
 * Calculates working days between two dates inclusive, excluding Saturday (6) and Sunday (0).
 */
export function calculateWorkingDays(startDate: string | Date, endDate: string | Date): number {
  const start = parseIsoDateStart(startDate);
  const end = parseIsoDateStart(endDate);
  if (!start || !end || start.getTime() > end.getTime()) return 0;

  let workingDays = 0;
  const cursor = new Date(start.getTime());
  while (cursor.getTime() <= end.getTime()) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      workingDays += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return workingDays;
}

export function formatMonthName(year: number, month1Based: number): string {
  const d = new Date(Date.UTC(year, month1Based - 1, 1));
  return d.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
}

export function formatMonthYear(year: number, month1Based: number): string {
  return `${formatMonthName(year, month1Based)} ${year}`;
}

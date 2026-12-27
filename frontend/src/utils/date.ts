const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const WEEKDAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayString(): string {
  return toDateString(new Date());
}

export function parseDateString(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatShortDate(value: string): string {
  const d = parseDateString(value);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function formatFullDate(value: string): string {
  const d = parseDateString(value);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${MONTHS_FULL[monthIndex]} ${year}`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getFirstWeekdayOfMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex, 1).getDay();
}

export function addDays(value: string, days: number): string {
  const d = parseDateString(value);
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

export function diffDaysInclusive(startDate: string, endDate: string): number {
  const s = parseDateString(startDate);
  const e = parseDateString(endDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.max(0, Math.round((e.getTime() - s.getTime()) / msPerDay) + 1);
}

/** Date and time helpers. Dates are local calendar days as 'YYYY-MM-DD'; times are minutes since midnight. */

export type DateStr = string;
export type Minutes = number;
/** 0 = Monday … 6 = Sunday */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateStr(d: Date): DateStr {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDate(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids DST edge cases
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function weekdayOf(s: DateStr): Weekday {
  return ((parseDate(s).getDay() + 6) % 7) as Weekday;
}

/** Monday of the week containing the date. */
export function weekStartOf(s: DateStr): DateStr {
  return addDays(s, -weekdayOf(s));
}

export function weekDays(weekStart: DateStr): DateStr[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function diffDays(a: DateStr, b: DateStr): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

export function nowParts(d: Date = new Date()): { date: DateStr; minutes: Minutes } {
  return { date: toDateStr(d), minutes: d.getHours() * 60 + d.getMinutes() };
}

export function fmtTime(m: Minutes): string {
  const h = Math.floor(m / 60);
  return `${pad(h)}:${pad(m % 60)}`;
}

export function fmtDuration(m: Minutes): string {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const weekdayShort = (w: number) => WEEKDAY_SHORT[w];
export const weekdayLong = (w: number) => WEEKDAY_LONG[w];

/** "Dec 21" */
export function fmtDateShort(s: DateStr): string {
  const d = parseDate(s);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
}

/** "Monday, December 21" */
export function fmtDateLong(s: DateStr): string {
  const d = parseDate(s);
  return `${WEEKDAY_LONG[weekdayOf(s)]}, ${MONTH_LONG[d.getMonth()]} ${d.getDate()}`;
}

export function dayOfMonth(s: DateStr): number {
  return parseDate(s).getDate();
}

export const roundUp = (m: number, step: number) => Math.ceil(m / step) * step;
export const roundDown = (m: number, step: number) => Math.floor(m / step) * step;

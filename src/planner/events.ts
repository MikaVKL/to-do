import { addDays, diffDays, parseDate, type DateStr, type Minutes } from './time';
import type { FixedEvent, RepeatFreq } from './types';

export const DAY: Minutes = 24 * 60;

/** Number of days an occurrence spans after its first day (0 = same day). Overnight events without an end date span 1. */
export function spanDays(e: FixedEvent): number {
  if (e.endDate && e.endDate > e.date) return diffDays(e.date, e.endDate);
  if (!e.allDay && e.end <= e.start && !e.endDate) return 1;
  return 0;
}

/** Whether an occurrence of the event starts on `date`. */
export function startsOn(e: FixedEvent, date: DateStr): boolean {
  if (date < e.date) return false;
  if (e.exceptions?.includes(date)) return false;
  if (!e.repeat) return date === e.date;
  if (e.repeat.until && date > e.repeat.until) return false;
  return matchesFreq(e.repeat.freq, e.date, date);
}

function matchesFreq(freq: RepeatFreq, first: DateStr, date: DateStr): boolean {
  const d = diffDays(first, date);
  switch (freq) {
    case 'daily':
      return true;
    case 'weekly':
      return d % 7 === 0;
    case 'biweekly':
      return d % 14 === 0;
    case 'monthly':
      return first.slice(8) === date.slice(8);
    case 'yearly':
      return first.slice(5) === date.slice(5);
  }
}

export interface Occurrence {
  event: FixedEvent;
  /** First day of this occurrence (identifies it, e.g. for exceptions). */
  occurrence: DateStr;
  /** Part of the occurrence on the requested day. */
  start: Minutes;
  end: Minutes;
  /** The occurrence continues before or after this day. */
  partial: boolean;
}

/** Occurrences of an event that touch `date`, with the part that falls on that day. */
export function occurrencesOn(e: FixedEvent, date: DateStr): Occurrence[] {
  const span = spanDays(e);
  const out: Occurrence[] = [];
  for (let k = 0; k <= span; k++) {
    const first = addDays(date, -k);
    if (!startsOn(e, first)) continue;
    if (e.allDay) {
      out.push({ event: e, occurrence: first, start: 0, end: DAY, partial: span > 0 });
      continue;
    }
    const start = k === 0 ? e.start : 0;
    const end = k === span ? e.end : DAY;
    if (end > start) out.push({ event: e, occurrence: first, start, end, partial: span > 0 });
  }
  return out;
}

export const REPEAT_LABEL: Record<RepeatFreq, string> = {
  daily: 'Every day',
  weekly: 'Every week',
  biweekly: 'Every 2 weeks',
  monthly: 'Every month',
  yearly: 'Every year',
};

/** Next occurrence start on or after `from`, within a year. */
export function nextOccurrence(e: FixedEvent, from: DateStr): DateStr | null {
  if (!e.repeat) return e.date >= from ? e.date : null;
  let d = from < e.date ? e.date : from;
  for (let i = 0; i < 370; i++, d = addDays(d, 1)) if (startsOn(e, d)) return d;
  return null;
}

/** Age or count for yearly events, e.g. birthdays ("turns 18"), if the first date is in the past. */
export function yearsSince(e: FixedEvent, occurrence: DateStr): number | null {
  if (e.repeat?.freq !== 'yearly') return null;
  const n = parseDate(occurrence).getFullYear() - parseDate(e.date).getFullYear();
  return n > 0 ? n : null;
}

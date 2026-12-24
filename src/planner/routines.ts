import { fmtTime, weekdayShort } from './time';
import type { Routine } from './types';

export const ROUTINE_PRESETS: Omit<Routine, 'id'>[] = [
  { title: 'Breakfast', emoji: '🍳', duration: 20, anchor: 'afterWake', days: [] },
  { title: 'Way to school', emoji: '🚌', duration: 25, anchor: 'aroundTimetable', days: [] },
  { title: 'Lunch', emoji: '🥪', duration: 30, anchor: 'afterTimetable', days: [] },
  { title: 'Dinner', emoji: '🍝', duration: 30, anchor: 'fixed', time: 18 * 60 + 30, days: [] },
];

export function routineWhen(r: Routine): string {
  const anchor = {
    afterWake: 'after waking up',
    beforeBed: 'before wind-down',
    fixed: r.time !== undefined ? `at ${fmtTime(r.time)}` : 'at a fixed time',
    aroundTimetable: 'before and after school',
    afterTimetable: 'after school',
  }[r.anchor];
  const days = r.days.length === 0 || r.days.length === 7 ? 'every day' : [...r.days].sort().map((d) => weekdayShort(d)).join(' ');
  return `${anchor} · ${days}`;
}

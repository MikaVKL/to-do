import type { DateStr, Minutes, Weekday } from './time';

export type ColorKey = 'sage' | 'lavender' | 'sky' | 'sand' | 'peach' | 'rose' | 'mint' | 'slate' | 'stone';

/** early = from waking up until 8:00, morning 8–12, afternoon 12–17, evening 17–bedtime */
export type TimeOfDay = 'early' | 'morning' | 'afternoon' | 'evening';

export type DutyType = 'exam' | 'assignment' | 'project';
export type Difficulty = 'easy' | 'medium' | 'hard';

interface GoalBase {
  id: string;
  title: string;
  color: ColorKey;
  /** 1 = high, 3 = low */
  priority: 1 | 2 | 3;
  paused: boolean;
  /** Preferred length of one session. */
  sessionMinutes: Minutes;
  /** Shortest session that still makes sense. */
  minMinutes: Minutes;
  /** Empty = anytime. */
  preferredTimes: TimeOfDay[];
  /** Empty = any day. Other days are only used when preferred days are full. */
  preferredDays: Weekday[];
}

export interface InterestGoal extends GoalBase {
  kind: 'interest';
  sessionsPerWeek: number;
  /** Days of rest between two sessions (0 = next day is fine). Never twice on the same day. */
  restDays?: number;
}

export interface DutyGoal extends GoalBase {
  kind: 'duty';
  dutyType: DutyType;
  difficulty: Difficulty;
  deadline: DateStr;
  /** Total effort until the deadline. */
  totalMinutes: Minutes;
}

export type Goal = InterestGoal | DutyGoal;

export interface TimetableEntry {
  id: string;
  title: string;
  weekday: Weekday;
  start: Minutes;
  end: Minutes;
  /** Overrides the timetable's color. */
  color?: ColorKey;
  /** Short label for the week view, e.g. "SCH". */
  abbr?: string;
}

/** A repeating weekly schedule such as a school timetable. Versions are separated by validity dates. */
export interface Timetable {
  id: string;
  name: string;
  color: ColorKey;
  validFrom?: DateStr;
  validTo?: DateStr;
  entries: TimetableEntry[];
}

export type RepeatFreq = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';

/** Fixed block: a work shift, a dentist appointment, a birthday, "busy" time … */
export interface FixedEvent {
  id: string;
  /** busy = blocked spontaneously with the "Busy" button */
  kind: 'shift' | 'event' | 'busy';
  title: string;
  /** First day. */
  date: DateStr;
  start: Minutes;
  /** Last day for multi-day events or events past midnight. Defaults to `date`. */
  endDate?: DateStr;
  end: Minutes;
  /** All-day events have no times. */
  allDay?: boolean;
  /** All-day events only: whether the whole day is blocked (a trip) or not (a birthday). */
  blocksTime?: boolean;
  color?: ColorKey;
  abbr?: string;
  location?: string;
  notes?: string;
  repeat?: { freq: RepeatFreq; until?: DateStr };
  /** Start dates of occurrences that were removed or changed individually. */
  exceptions?: DateStr[];
}

/** A daily routine shown as a thin block: breakfast, way to school, lunch … */
export interface Routine {
  id: string;
  title: string;
  emoji?: string;
  duration: Minutes;
  /**
   * afterWake: right after waking up · beforeBed: before bedtime · fixed: at `time`
   * aroundTimetable: before and after each day's timetable blocks (commute)
   * afterTimetable: after the last timetable block of the day (lunch)
   */
  anchor: 'afterWake' | 'beforeBed' | 'fixed' | 'aroundTimetable' | 'afterTimetable';
  time?: Minutes;
  /** Empty = every day. */
  days: Weekday[];
}

/** Holidays or exceptions: timetables are suspended in this range (inclusive). */
export interface Holiday {
  id: string;
  name: string;
  from: DateStr;
  to: DateStr;
}

export interface Settings {
  wakeTime: Minutes;
  earlyWakeTime: Minutes;
  bedTime: Minutes;
  /** Bedtime on the evening before an early day. */
  earlyBedTime: Minutes;
  /** Time after waking before the first session. */
  morningRoutine: Minutes;
  /** No sessions in this time before bed. */
  windDown: Minutes;
  /** Share of free time that stays unplanned (0–1). */
  freeShare: number;
  /** Max minutes of interests per day. */
  dailyCap: Minutes;
  /** Gap kept around fixed blocks and sessions. */
  buffer: Minutes;
}

export const DEFAULT_SETTINGS: Settings = {
  wakeTime: 7 * 60,
  earlyWakeTime: 5 * 60,
  bedTime: 23 * 60,
  earlyBedTime: 21 * 60,
  morningRoutine: 30,
  windDown: 30,
  freeShare: 0.3,
  dailyCap: 150,
  buffer: 15,
};

export type SessionStatus = 'planned' | 'done' | 'skipped';

export interface Session {
  id: string;
  goalId: string;
  date: DateStr;
  start: Minutes;
  duration: Minutes;
  status: SessionStatus;
  /** Moved or edited by the user: the planner keeps it where it is. */
  pinned: boolean;
  /** Minutes actually done (e.g. 5 for "just 5 minutes"). */
  actualMinutes?: Minutes;
}

/** A fixed block on a given day, resolved from timetables, events and routines. */
export interface FixedBlock {
  id: string;
  title: string;
  date: DateStr;
  start: Minutes;
  end: Minutes;
  source: 'timetable' | 'shift' | 'event' | 'busy' | 'routine';
  color: ColorKey;
  abbr?: string;
  location?: string;
  notes?: string;
  /** For events: the event and the start date of this occurrence. For timetables: the timetable id. */
  refId: string;
  occurrence?: DateStr;
  /** Part of a multi-day or overnight event (shown as "continues"). */
  partial?: boolean;
  /** An all-day event that blocks the whole day (shown on top, not as a block). */
  allDay?: boolean;
}

/** All-day items shown on top of a day: all-day events and holidays. */
export interface AllDayItem {
  id: string;
  title: string;
  color: ColorKey;
  kind: 'event' | 'holiday';
  refId: string;
  occurrence?: DateStr;
  blocksTime: boolean;
}

export interface PlanInput {
  goals: Goal[];
  timetables: Timetable[];
  events: FixedEvent[];
  holidays: Holiday[];
  routines?: Routine[];
  settings: Settings;
  /** All stored sessions (any week). */
  sessions: Session[];
}

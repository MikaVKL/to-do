import {
  addDays,
  diffDays,
  roundUp,
  weekDays,
  weekdayOf,
  type DateStr,
  type Minutes,
} from './time';
import type {
  Difficulty,
  DutyGoal,
  DutyType,
  FixedBlock,
  Goal,
  InterestGoal,
  PlanInput,
  Session,
  Settings,
  TimeOfDay,
} from './types';

type Interval = [Minutes, Minutes];
const STEP = 15;

/** Suggested total effort for a duty, in minutes. */
export function suggestedEffort(type: DutyType, difficulty: Difficulty): Minutes {
  const table: Record<DutyType, Record<Difficulty, number>> = {
    exam: { easy: 180, medium: 360, hard: 600 },
    assignment: { easy: 120, medium: 240, hard: 480 },
    project: { easy: 240, medium: 480, hard: 900 },
  };
  return table[type][difficulty];
}

// ---------------------------------------------------------------------------
// Fixed blocks
// ---------------------------------------------------------------------------

export function fixedBlocksFor(date: DateStr, input: Pick<PlanInput, 'timetables' | 'events' | 'holidays'>): FixedBlock[] {
  const blocks: FixedBlock[] = [];
  const onHoliday = input.holidays.some((h) => h.from <= date && date <= h.to);
  const wd = weekdayOf(date);
  if (!onHoliday) {
    for (const t of input.timetables) {
      if (t.validFrom && date < t.validFrom) continue;
      if (t.validTo && date > t.validTo) continue;
      for (const e of t.entries) {
        if (e.weekday === wd) {
          blocks.push({ id: `${t.id}:${e.id}:${date}`, title: e.title, date, start: e.start, end: e.end, source: 'timetable', color: t.color });
        }
      }
    }
  }
  for (const e of input.events) {
    if (e.date === date) {
      blocks.push({
        id: e.id,
        title: e.title,
        date,
        start: e.start,
        end: e.end,
        source: e.kind,
        color: e.kind === 'shift' ? 'peach' : 'stone',
      });
    }
  }
  return blocks.sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------------------
// Interval helpers
// ---------------------------------------------------------------------------

function subtract(frame: Interval, busy: Interval[]): Interval[] {
  let free: Interval[] = frame[1] > frame[0] ? [frame] : [];
  for (const [bs, be] of busy) {
    const next: Interval[] = [];
    for (const [fs, fe] of free) {
      if (be <= fs || bs >= fe) {
        next.push([fs, fe]);
        continue;
      }
      if (bs > fs) next.push([fs, bs]);
      if (be < fe) next.push([be, fe]);
    }
    free = next;
  }
  return free;
}

const total = (iv: Interval[]) => iv.reduce((s, [a, b]) => s + (b - a), 0);

// ---------------------------------------------------------------------------
// Day model
// ---------------------------------------------------------------------------

export interface Now {
  date: DateStr;
  minutes: Minutes;
}

/**
 * Everything the planner needs to know about days: fixed blocks, sessions and the
 * resulting day frames (wake up → wind down). Sessions that start before the normal
 * wake time make a day an "early day": you get up early, and the evening before ends early.
 */
class DayModel {
  private blocks = new Map<DateStr, FixedBlock[]>();
  constructor(
    private input: PlanInput,
    public sessions: Session[],
    private now: Now,
  ) {}

  get settings(): Settings {
    return this.input.settings;
  }

  fixed(date: DateStr): FixedBlock[] {
    let b = this.blocks.get(date);
    if (!b) {
      b = fixedBlocksFor(date, this.input);
      this.blocks.set(date, b);
    }
    return b;
  }

  sessionsOn(date: DateStr, excludeId?: string): Session[] {
    return this.sessions.filter((s) => s.date === date && s.status !== 'skipped' && s.id !== excludeId);
  }

  isEarlyDay(date: DateStr, excludeId?: string): boolean {
    return this.sessionsOn(date, excludeId).some((s) => s.start < this.settings.wakeTime);
  }

  frame(date: DateStr, opts: { asEarly?: boolean; excludeId?: string } = {}): Interval {
    const s = this.settings;
    const early = opts.asEarly || this.isEarlyDay(date, opts.excludeId);
    const nextEarly = this.isEarlyDay(addDays(date, 1), opts.excludeId);
    const start = (early ? s.earlyWakeTime : s.wakeTime) + s.morningRoutine;
    const end = (nextEarly ? s.earlyBedTime : s.bedTime) - s.windDown;
    return [start, end];
  }

  /** Latest time the evening may run if the next day becomes an early day. */
  get earlyEveningEnd(): Minutes {
    return this.settings.earlyBedTime - this.settings.windDown;
  }

  /** First minute on that day that can still be planned, or null if the day is over. */
  earliest(date: DateStr): Minutes | null {
    if (date < this.now.date) return null;
    if (date > this.now.date) return 0;
    return roundUp(this.now.minutes + 5, STEP);
  }

  /** Free intervals after fixed blocks and sessions, including buffers. */
  free(date: DateStr, opts: { asEarly?: boolean; excludeId?: string; withSessions?: boolean } = {}): Interval[] {
    const from = this.earliest(date);
    if (from === null) return [];
    const [fs, fe] = this.frame(date, opts);
    const buf = this.settings.buffer;
    const busy: Interval[] = this.fixed(date).map((b) => [b.start - buf, b.end + buf]);
    if (opts.withSessions !== false) {
      for (const s of this.sessionsOn(date, opts.excludeId)) busy.push([s.start - buf, s.start + s.duration + buf]);
    }
    busy.sort((a, b) => a[0] - b[0]);
    return subtract([Math.max(fs, from), fe], busy);
  }

  windows(date: DateStr, opts: { asEarly?: boolean; excludeId?: string } = {}): Record<TimeOfDay, Interval> {
    const [fs, fe] = this.frame(date, opts);
    return {
      early: [fs, 8 * 60],
      morning: [8 * 60, 12 * 60],
      afternoon: [12 * 60, 17 * 60],
      evening: [17 * 60, fe],
    };
  }

  /** Earliest start in the given windows where `duration` fits, or null. */
  findSlot(
    date: DateStr,
    duration: Minutes,
    times: TimeOfDay[],
    opts: { asEarly?: boolean; excludeId?: string } = {},
  ): Minutes | null {
    const free = this.free(date, opts);
    const win = this.windows(date, opts);
    for (const t of times) {
      const [ws, we] = win[t];
      for (const [is, ie] of free) {
        const start = roundUp(Math.max(is, ws), STEP);
        if (start < we && start + duration <= ie) return start;
      }
    }
    return null;
  }
}

/** Window order when a goal has no preferred time: after school first. */
const ANYTIME: TimeOfDay[] = ['afternoon', 'evening', 'morning'];

function timesFor(goal: Goal, includeEarly: boolean): TimeOfDay[] {
  const pref = goal.preferredTimes.filter((t) => includeEarly || t !== 'early');
  if (goal.preferredTimes.length === 0) return ANYTIME;
  return pref;
}

// ---------------------------------------------------------------------------
// Week planning
// ---------------------------------------------------------------------------

export interface Unplaced {
  goalId: string;
  missingSessions: number;
  missingMinutes: Minutes;
  reason: 'budget' | 'no-slot';
}

export interface PlanResult {
  /** All sessions of the week, kept and newly planned. */
  sessions: Session[];
  unplaced: Unplaced[];
  stats: {
    /** Free minutes left this week (after fixed blocks). */
    freeMinutes: Minutes;
    /** Minutes the planner may fill (free minus the protected free-time share). */
    budgetMinutes: Minutes;
    /** Minutes of upcoming planned sessions. */
    plannedMinutes: Minutes;
  };
}

export function isPast(s: Pick<Session, 'date' | 'start'>, now: Now): boolean {
  return s.date < now.date || (s.date === now.date && s.start < now.minutes);
}

/** A planned session counts as missed once its day is over (today's can still be done later). */
export function isMissed(s: Session, now: Now): boolean {
  return s.status === 'planned' && s.date < now.date;
}

/** Sessions that already count towards the goal this week: done, or still possible. */
function counts(s: Session, now: Now): boolean {
  return s.status === 'done' || (s.status === 'planned' && !isMissed(s, now));
}

/**
 * Plans the week starting at `weekStart` (a Monday).
 * Done, skipped, moved (pinned) and past sessions are kept; all other planned
 * sessions are planned anew around fixed blocks, preferences and the free-time budget.
 */
export function planWeek(input: PlanInput, weekStart: DateStr, now: Now, newId: () => string): PlanResult {
  const days = weekDays(weekStart);
  const inWeek = new Set(days);
  const goals = new Map(input.goals.map((g) => [g.id, g]));

  const kept = input.sessions.filter(
    (s) => inWeek.has(s.date) && goals.has(s.goalId) && (s.status !== 'planned' || s.pinned || isPast(s, now)),
  );
  const others = input.sessions.filter((s) => !inWeek.has(s.date));
  const model = new DayModel(input, [...others, ...kept], now);
  const s = input.settings;
  const open = days.filter((d) => model.earliest(d) !== null);
  const unplaced: Unplaced[] = [];

  const weekSessions = () => model.sessions.filter((x) => inWeek.has(x.date));
  const upcomingMinutes = () =>
    weekSessions()
      .filter((x) => x.status === 'planned' && !isPast(x, now))
      .reduce((sum, x) => sum + x.duration, 0);
  const add = (goal: Goal, date: DateStr, start: Minutes, duration: Minutes) => {
    model.sessions.push({ id: newId(), goalId: goal.id, date, start, duration, status: 'planned', pinned: false });
  };
  const interestLoad = (date: DateStr) =>
    model
      .sessionsOn(date)
      .filter((x) => goals.get(x.goalId)?.kind === 'interest')
      .reduce((sum, x) => sum + x.duration, 0);

  const active = input.goals.filter((g) => !g.paused);
  const byPriority = (a: Goal, b: Goal) => a.priority - b.priority;
  const interests = active.filter((g): g is InterestGoal => g.kind === 'interest').sort(byPriority);
  const duties = active
    .filter((g): g is DutyGoal => g.kind === 'duty')
    .sort((a, b) => a.deadline.localeCompare(b.deadline) || byPriority(a, b));

  const remaining = new Map<string, number>();
  for (const g of interests) {
    const have = weekSessions().filter((x) => x.goalId === g.id && counts(x, now)).length;
    remaining.set(g.id, Math.max(0, g.sessionsPerWeek - have));
  }

  /** Days ordered for the next session of a goal: spread out, preferred days first, light days first. */
  const orderDays = (g: Goal, candidates: DateStr[]) => {
    const own = weekSessions().filter((x) => x.goalId === g.id && x.status !== 'skipped');
    const sameDay = (d: DateStr) => own.filter((x) => x.date === d).length;
    const distance = (d: DateStr) => (own.length ? Math.min(...own.map((x) => Math.abs(diffDays(x.date, d)))) : 7);
    const preferred = (d: DateStr) => (g.preferredDays.length === 0 || g.preferredDays.includes(weekdayOf(d)) ? 0 : 1);
    return [...candidates].sort(
      (a, b) =>
        sameDay(a) - sameDay(b) ||
        preferred(a) - preferred(b) ||
        distance(b) - distance(a) ||
        interestLoad(a) - interestLoad(b) ||
        a.localeCompare(b),
    );
  };

  /** Lengths to try for one interest session on a day: full, then shorter, within the daily cap. */
  const lengthsFor = (g: Goal, date: DateStr) => {
    const room = s.dailyCap - interestLoad(date);
    return [g.sessionMinutes, g.minMinutes].filter((len, i, arr) => len <= room && arr.indexOf(len) === i);
  };

  // Phase 1: goals that like early mornings. Placing one makes the day an early day,
  // which needs the evening before to end early (no late shift, nothing planned late).
  for (const g of interests.filter((x) => x.preferredTimes.includes('early'))) {
    let need = remaining.get(g.id)!;
    while (need > 0) {
      let placed = false;
      for (const d of orderDays(g, open)) {
        const prev = addDays(d, -1);
        const prevEnd = Math.max(
          0,
          ...model.fixed(prev).map((b) => b.end),
          ...model.sessionsOn(prev).map((x) => x.start + x.duration),
        );
        if (prevEnd > model.earlyEveningEnd && !model.isEarlyDay(d)) continue;
        for (const len of lengthsFor(g, d)) {
          const start = model.findSlot(d, len, ['early'], { asEarly: true });
          if (start !== null) {
            add(g, d, start, len);
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
      if (!placed) break;
      need--;
    }
    remaining.set(g.id, need);
  }

  // Budget: the share of free time that may be planned at all.
  const freeMinutes = open.reduce((sum, d) => sum + total(model.free(d, { withSessions: false })), 0);
  const budgetMinutes = Math.round(freeMinutes * (1 - s.freeShare));

  // Phase 2: duties with deadlines. They come before interests and are not limited by the budget.
  for (const g of duties) {
    const lastDay = addDays(g.deadline, -1);
    const firstDay = open[0];
    if (!firstDay || lastDay < firstDay) continue;
    const done = input.sessions
      .filter((x) => x.goalId === g.id && x.status === 'done')
      .reduce((sum, x) => sum + (x.actualMinutes ?? x.duration), 0);
    const upcoming = weekSessions()
      .filter((x) => x.goalId === g.id && x.status === 'planned' && !isPast(x, now))
      .reduce((sum, x) => sum + x.duration, 0);
    let rest = g.totalMinutes - done - upcoming;
    if (rest <= 0) continue;

    // Spread over all days until the deadline, more towards the end; light review the day before an exam.
    const n = diffDays(firstDay, lastDay) + 1;
    const weights = Array.from({ length: n }, (_, i) => 1 + (n > 1 ? i / (n - 1) : 0));
    if (g.dutyType === 'exam' && n > 1) weights[n - 1] = 0.5;
    const sum = weights.reduce((a, b) => a + b, 0);
    const initial = rest;
    let carry = 0;
    for (let i = 0; i < n && rest > 0; i++) {
      const d = addDays(firstDay, i);
      if (!inWeek.has(d)) break;
      const last = i === n - 1;
      // last day before the deadline takes what's left; otherwise this day's share plus what didn't fit earlier
      let left = last ? rest : Math.min(rest, Math.round(((initial * weights[i]) / sum + carry) / STEP) * STEP);
      while (left > 0) {
        // split evenly, e.g. 60 min with 45-min sessions → 2 × 30 instead of 45 + 15
        const chunk = Math.min(left, roundUp(left / Math.ceil(left / g.sessionMinutes), 5));
        if (chunk < g.minMinutes && !last) break; // too short to be useful: carry it over
        const tries = [chunk, Math.min(chunk, g.minMinutes)].filter((v, j, a) => a.indexOf(v) === j);
        let start: Minutes | null = null;
        let len = 0;
        for (const t of tries) {
          start = model.findSlot(d, t, timesFor(g, false));
          if (start === null && g.preferredTimes.length) start = model.findSlot(d, t, ANYTIME);
          if (start !== null) {
            len = t;
            break;
          }
        }
        if (start === null) break;
        add(g, d, start, len);
        left -= len;
        rest -= len;
      }
      carry = left;
    }
    if (rest > 0 && inWeek.has(lastDay)) {
      unplaced.push({ goalId: g.id, missingSessions: Math.ceil(rest / g.sessionMinutes), missingMinutes: rest, reason: 'no-slot' });
    }
  }

  // Phase 3: interests, by priority, one session at a time so that higher priorities get the good slots.
  let progress = true;
  const blocked = new Map<string, Unplaced['reason']>();
  while (progress) {
    progress = false;
    for (const g of interests) {
      if ((remaining.get(g.id) ?? 0) <= 0 || blocked.has(g.id)) continue;
      const times = timesFor(g, false);
      if (times.length === 0) {
        blocked.set(g.id, 'no-slot');
        continue;
      }
      let placed = false;
      let budgetHit = false;
      for (const d of orderDays(g, open)) {
        for (const len of lengthsFor(g, d)) {
          if (upcomingMinutes() + len > budgetMinutes) {
            budgetHit = true;
            continue;
          }
          const start = model.findSlot(d, len, times);
          if (start !== null) {
            add(g, d, start, len);
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
      if (placed) {
        remaining.set(g.id, remaining.get(g.id)! - 1);
        progress = true;
      } else {
        blocked.set(g.id, budgetHit ? 'budget' : 'no-slot');
      }
    }
  }
  for (const g of interests) {
    const missing = remaining.get(g.id) ?? 0;
    if (missing > 0) {
      unplaced.push({
        goalId: g.id,
        missingSessions: missing,
        missingMinutes: missing * g.sessionMinutes,
        reason: blocked.get(g.id) ?? 'no-slot',
      });
    }
  }

  return {
    sessions: weekSessions().sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start),
    unplaced,
    stats: { freeMinutes, budgetMinutes, plannedMinutes: upcomingMinutes() },
  };
}

// ---------------------------------------------------------------------------
// Moving a session
// ---------------------------------------------------------------------------

export interface SlotSuggestion {
  date: DateStr;
  start: Minutes;
}

/** Free slots for a session over the next days: the first one later today, then one per day. */
export function suggestSlots(input: PlanInput, sessionId: string, now: Now, count = 4): SlotSuggestion[] {
  const session = input.sessions.find((x) => x.id === sessionId);
  if (!session) return [];
  const goal = input.goals.find((g) => g.id === session.goalId);
  const model = new DayModel(input, input.sessions, now);
  const times: TimeOfDay[] = goal?.preferredTimes.includes('early')
    ? ['early', 'morning', 'afternoon', 'evening']
    : ['morning', 'afternoon', 'evening'];
  const out: SlotSuggestion[] = [];
  for (let i = 0; i < 14 && out.length < count; i++) {
    const d = addDays(now.date, i);
    if (d === session.date && i > 0) continue;
    const start = model.findSlot(d, session.duration, times, { excludeId: session.id });
    if (start === null) continue;
    if (d === session.date && start === session.start) continue;
    out.push({ date: d, start });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Day view
// ---------------------------------------------------------------------------

export type DayItem =
  | { type: 'fixed'; start: Minutes; end: Minutes; block: FixedBlock }
  | { type: 'session'; start: Minutes; end: Minutes; session: Session }
  | { type: 'free'; start: Minutes; end: Minutes };

/** Everything on a day in time order, with free gaps of at least `minFree` minutes. */
export function dayItems(input: PlanInput, date: DateStr, now: Now, minFree = 30): DayItem[] {
  const model = new DayModel(input, input.sessions, now);
  const items: DayItem[] = [
    ...model.fixed(date).map((b) => ({ type: 'fixed' as const, start: b.start, end: b.end, block: b })),
    ...input.sessions
      .filter((x) => x.date === date)
      .map((x) => ({ type: 'session' as const, start: x.start, end: x.start + x.duration, session: x })),
  ].sort((a, b) => a.start - b.start);

  const [fs, fe] = model.frame(date);
  const busy: Interval[] = items
    .filter((i) => i.type === 'fixed' || (i.type === 'session' && i.session.status !== 'skipped'))
    .map((i) => [i.start, i.end]);
  const from = date === now.date ? Math.max(fs, roundUp(now.minutes, 5)) : fs;
  const gaps = date < now.date ? [] : subtract([from, fe], busy).filter(([a, b]) => b - a >= minFree);
  return [...items, ...gaps.map(([a, b]) => ({ type: 'free' as const, start: a, end: b }))].sort(
    (a, b) => a.start - b.start,
  );
}

export function dayFrame(input: PlanInput, date: DateStr, now: Now): { wake: Minutes; end: Minutes; early: boolean } {
  const model = new DayModel(input, input.sessions, now);
  const early = model.isEarlyDay(date);
  const [, end] = model.frame(date);
  return { wake: early ? input.settings.earlyWakeTime : input.settings.wakeTime, end, early };
}

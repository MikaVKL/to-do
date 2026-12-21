import { describe, expect, it } from 'vitest';
import { dayItems, fixedBlocksFor, planWeek, suggestSlots } from './planner';
import { weekSummary, suggestions } from './stats';
import { weekdayOf } from './time';
import { DEFAULT_SETTINGS, type DutyGoal, type Goal, type InterestGoal, type PlanInput, type Session, type Timetable } from './types';

const MON = '2026-12-21';
const day = (i: number) => `2026-12-${21 + i}`;
const h = (hh: number, mm = 0) => hh * 60 + mm;

let n = 0;
const id = () => `s${++n}`;

const school: Timetable = {
  id: 'school',
  name: 'School',
  color: 'stone',
  entries: [0, 1, 2, 3, 4].map((wd) => ({ id: `e${wd}`, title: 'School', weekday: wd as 0, start: h(8), end: h(15, 15) })),
};

const interest = (over: Partial<InterestGoal>): InterestGoal => ({
  id: 'g',
  kind: 'interest',
  title: 'Goal',
  color: 'lavender',
  priority: 2,
  paused: false,
  sessionsPerWeek: 2,
  sessionMinutes: 30,
  minMinutes: 15,
  preferredTimes: [],
  preferredDays: [],
  ...over,
});

const gym = interest({ id: 'gym', title: 'Gym', sessionsPerWeek: 3, sessionMinutes: 60, minMinutes: 45, preferredTimes: ['early'], preferredDays: [0, 2, 4] });

const input = (over: Partial<PlanInput> = {}): PlanInput => ({
  goals: [],
  timetables: [school],
  events: [],
  holidays: [],
  settings: DEFAULT_SETTINGS,
  sessions: [],
  ...over,
});

// Sunday evening before the week, so the whole week is open
const before = { date: '2026-12-20', minutes: h(20) };

function overlaps(sessions: Session[], inp: PlanInput) {
  for (const s of sessions) {
    const blocks = fixedBlocksFor(s.date, inp);
    for (const b of blocks) if (s.start < b.end && b.start < s.start + s.duration) return true;
    for (const o of sessions)
      if (o !== s && o.date === s.date && s.start < o.start + o.duration && o.start < s.start + s.duration) return true;
  }
  return false;
}

describe('time', () => {
  it('Dec 21 2026 is a Monday', () => expect(weekdayOf(MON)).toBe(0));
});

describe('fixed blocks', () => {
  it('respects timetable validity and holidays', () => {
    const next: Timetable = { ...school, id: 'next', validFrom: day(2), entries: [{ id: 'x', title: 'New', weekday: 2, start: h(9), end: h(13) }] };
    const old = { ...school, validTo: day(1) };
    const inp = input({ timetables: [old, next], holidays: [{ id: 'hol', name: 'Holiday', from: day(3), to: day(3) }] });
    expect(fixedBlocksFor(day(0), inp).map((b) => b.title)).toEqual(['School']);
    expect(fixedBlocksFor(day(2), inp).map((b) => b.title)).toEqual(['New']);
    expect(fixedBlocksFor(day(3), inp)).toEqual([]);
  });
});

describe('planWeek', () => {
  it('puts the gym on early mornings of the preferred days', () => {
    const inp = input({ goals: [gym] });
    const r = planWeek(inp, MON, before, id);
    const gs = r.sessions.filter((s) => s.goalId === 'gym');
    expect(gs.map((s) => s.date)).toEqual([day(0), day(2), day(4)]);
    for (const s of gs) {
      expect(s.start).toBe(h(5, 30)); // 5:00 wake + 30 min routine
      expect(s.duration).toBe(60);
    }
  });

  it('avoids a gym morning after a late shift', () => {
    const inp = input({ goals: [gym], events: [{ id: 'w', kind: 'shift', title: 'Work', date: day(1), start: h(17), end: h(21) }] });
    const gs = planWeek(inp, MON, before, id).sessions.filter((s) => s.goalId === 'gym');
    expect(gs.map((s) => s.date)).not.toContain(day(2));
    expect(gs).toHaveLength(3);
  });

  it('keeps the evening before a gym day free after 20:30', () => {
    const paint = interest({ id: 'paint', sessionsPerWeek: 7, preferredTimes: ['evening'] });
    const inp = input({ goals: [gym, paint], settings: { ...DEFAULT_SETTINGS, freeShare: 0 } });
    const r = planWeek(inp, MON, before, id);
    const gymDays = new Set(r.sessions.filter((s) => s.goalId === 'gym').map((s) => s.date));
    for (const s of r.sessions.filter((x) => x.goalId === 'paint')) {
      const next = `2026-12-${Number(s.date.slice(8)) + 1}`;
      if (gymDays.has(next)) expect(s.start + s.duration).toBeLessThanOrEqual(h(20, 30));
    }
    expect(overlaps(r.sessions, inp)).toBe(false);
  });

  it('never overlaps fixed blocks or other sessions', () => {
    const goals: Goal[] = [
      gym,
      interest({ id: 'a', sessionsPerWeek: 4 }),
      interest({ id: 'b', sessionsPerWeek: 3, sessionMinutes: 45, preferredTimes: ['evening'] }),
      interest({ id: 'c', sessionsPerWeek: 2, preferredDays: [5, 6] }),
    ];
    const inp = input({ goals, events: [{ id: 'w', kind: 'shift', title: 'Work', date: day(3), start: h(16), end: h(22) }] });
    const r = planWeek(inp, MON, before, id);
    expect(overlaps(r.sessions, inp)).toBe(false);
  });

  it('respects the daily cap for interests', () => {
    const goals = ['a', 'b', 'c', 'd'].map((x) => interest({ id: x, sessionsPerWeek: 7, sessionMinutes: 60, minMinutes: 60 }));
    const inp = input({ goals, settings: { ...DEFAULT_SETTINGS, freeShare: 0, dailyCap: 120 } });
    const r = planWeek(inp, MON, before, id);
    for (let i = 0; i < 7; i++) {
      const sum = r.sessions.filter((s) => s.date === day(i)).reduce((a, s) => a + s.duration, 0);
      expect(sum).toBeLessThanOrEqual(120);
    }
  });

  it('stops at the free-time budget and says so', () => {
    const goals = ['a', 'b', 'c', 'd', 'e'].map((x) => interest({ id: x, sessionsPerWeek: 7, sessionMinutes: 60, minMinutes: 60 }));
    const inp = input({ goals, settings: { ...DEFAULT_SETTINGS, dailyCap: 600, freeShare: 0.5 } });
    const r = planWeek(inp, MON, before, id);
    expect(r.stats.plannedMinutes).toBeLessThanOrEqual(r.stats.budgetMinutes);
    expect(r.unplaced.some((u) => u.reason === 'budget')).toBe(true);
  });

  it('keeps done and pinned sessions and replans the rest', () => {
    const paint = interest({ id: 'paint', sessionsPerWeek: 3 });
    const sessions: Session[] = [
      { id: 'done', goalId: 'paint', date: day(0), start: h(16), duration: 30, status: 'done', pinned: false },
      { id: 'pin', goalId: 'paint', date: day(5), start: h(10), duration: 30, status: 'planned', pinned: true },
    ];
    const r = planWeek(input({ goals: [paint], sessions }), MON, { date: day(0), minutes: h(17) }, id);
    const ps = r.sessions.filter((s) => s.goalId === 'paint');
    expect(ps).toHaveLength(3);
    expect(ps.find((s) => s.id === 'pin')?.start).toBe(h(10));
  });

  it('spreads a skipped session over the rest of the week', () => {
    const paint = interest({ id: 'paint', sessionsPerWeek: 2 });
    const sessions: Session[] = [
      { id: 'sk', goalId: 'paint', date: day(0), start: h(16), duration: 30, status: 'skipped', pinned: false },
    ];
    const r = planWeek(input({ goals: [paint], sessions }), MON, { date: day(0), minutes: h(16, 5) }, id);
    const planned = r.sessions.filter((s) => s.goalId === 'paint' && s.status === 'planned');
    expect(planned).toHaveLength(2);
  });

  it('plans exam study time before the deadline, more towards the end', () => {
    const exam: DutyGoal = {
      id: 'exam',
      kind: 'duty',
      title: 'Math exam',
      color: 'sand',
      priority: 1,
      paused: false,
      dutyType: 'exam',
      difficulty: 'medium',
      deadline: day(6),
      totalMinutes: 300,
      sessionMinutes: 45,
      minMinutes: 20,
      preferredTimes: [],
      preferredDays: [],
    };
    const r = planWeek(input({ goals: [exam] }), MON, before, id);
    const es = r.sessions.filter((s) => s.goalId === 'exam');
    expect(es.reduce((a, s) => a + s.duration, 0)).toBe(300);
    expect(es.every((s) => s.date < day(6))).toBe(true);
    const perDay = (d: string) => es.filter((s) => s.date === d).reduce((a, s) => a + s.duration, 0);
    expect(perDay(day(4))).toBeGreaterThan(perDay(day(0)));
    expect(r.unplaced).toEqual([]);
  });

  it('plans nothing in the past', () => {
    const paint = interest({ id: 'paint', sessionsPerWeek: 5 });
    const now = { date: day(2), minutes: h(18) };
    const r = planWeek(input({ goals: [paint] }), MON, now, id);
    for (const s of r.sessions) expect(s.date > now.date || (s.date === now.date && s.start >= now.minutes)).toBe(true);
  });

  it('ignores paused goals', () => {
    const r = planWeek(input({ goals: [{ ...gym, paused: true }] }), MON, before, id);
    expect(r.sessions).toEqual([]);
  });
});

describe('suggestSlots and dayItems', () => {
  it('suggests free slots that do not clash', () => {
    const paint = interest({ id: 'paint', sessionsPerWeek: 2 });
    const inp = input({ goals: [paint] });
    const sessions = planWeek(inp, MON, before, id).sessions;
    const full = { ...inp, sessions };
    const target = sessions[0];
    const now = { date: day(0), minutes: h(12) };
    const slots = suggestSlots(full, target.id, now);
    expect(slots.length).toBeGreaterThan(0);
    for (const sl of slots) {
      const moved = sessions.map((s) => (s.id === target.id ? { ...s, date: sl.date, start: sl.start } : s));
      expect(overlaps(moved, inp)).toBe(false);
    }
  });

  it('shows free gaps between blocks', () => {
    const items = dayItems(input(), day(0), before);
    expect(items.some((i) => i.type === 'free')).toBe(true);
    expect(items.some((i) => i.type === 'fixed')).toBe(true);
  });
});

describe('review', () => {
  it('suggests a smaller target for goals that keep being skipped', () => {
    const cyber = interest({ id: 'cyber', title: 'Cybersecurity', sessionsPerWeek: 2 });
    const sessions: Session[] = [
      { id: '1', goalId: 'cyber', date: day(0), start: h(18), duration: 30, status: 'skipped', pinned: false },
      { id: '2', goalId: 'cyber', date: day(2), start: h(18), duration: 30, status: 'planned', pinned: false },
    ];
    const sum = weekSummary([cyber], sessions, MON, { date: day(6), minutes: h(20) });
    expect(sum.goals[0]).toMatchObject({ done: 0, skipped: 1, missed: 1 });
    expect(suggestions(sum)[0].sessionsPerWeek).toBe(1);
  });
});

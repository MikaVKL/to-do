import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { planWeek, type PlanResult } from '@/planner/planner';
import { addDays, nowParts, weekDays, weekStartOf, type DateStr, type Minutes } from '@/planner/time';
import {
  DEFAULT_SETTINGS,
  type FixedEvent,
  type Goal,
  type Holiday,
  type PlanInput,
  type Session,
  type Settings,
  type Timetable,
} from '@/planner/types';

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

interface Data {
  goals: Goal[];
  timetables: Timetable[];
  events: FixedEvent[];
  holidays: Holiday[];
  settings: Settings;
  sessions: Session[];
  /** Last plan result per week start, for warnings in the UI. Not persisted. */
  plans: Record<DateStr, PlanResult>;
}

interface Actions {
  replan: (weekStart?: DateStr) => void;

  saveGoal: (goal: Goal) => void;
  deleteGoal: (id: string) => void;

  saveTimetable: (t: Timetable) => void;
  deleteTimetable: (id: string) => void;
  saveEvent: (e: FixedEvent) => void;
  deleteEvent: (id: string) => void;
  /** Copies last week's shifts into the week starting at `weekStart`. */
  copyShifts: (weekStart: DateStr) => number;
  saveHoliday: (h: Holiday) => void;
  deleteHoliday: (id: string) => void;
  updateSettings: (s: Partial<Settings>) => void;

  markDone: (id: string, minutes?: Minutes) => void;
  skip: (id: string) => void;
  reset: (id: string) => void;
  move: (id: string, date: DateStr, start: Minutes) => void;
  changeDuration: (id: string, minutes: Minutes) => void;
}

export type State = Data & Actions;

export const planInput = (s: Data): PlanInput => ({
  goals: s.goals,
  timetables: s.timetables,
  events: s.events,
  holidays: s.holidays,
  settings: s.settings,
  sessions: s.sessions,
});

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /** Replans the given weeks (default: this week and every later week that has sessions). */
      const replanWeeks = (data: Data, weeks?: DateStr[]): Partial<Data> => {
        const now = nowParts();
        const current = weekStartOf(now.date);
        const targets =
          weeks ??
          [current, ...new Set(data.sessions.map((x) => weekStartOf(x.date)).filter((w) => w > current))];
        let sessions = data.sessions;
        const plans = { ...data.plans };
        for (const w of targets) {
          if (w < current) continue;
          const result = planWeek(planInput({ ...data, sessions }), w, now, newId);
          const days = new Set(weekDays(w));
          sessions = [...sessions.filter((x) => !days.has(x.date)), ...result.sessions];
          plans[w] = result;
        }
        return { sessions, plans };
      };

      /** Applies a change to the data, then replans. */
      const update = (fn: (d: Data) => Partial<Data>) => {
        const patch = fn(get());
        set({ ...patch, ...replanWeeks({ ...get(), ...patch }) });
      };

      const updateSession = (id: string, patch: Partial<Session>) =>
        update((d) => ({ sessions: d.sessions.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));

      return {
        goals: [],
        timetables: [],
        events: [],
        holidays: [],
        settings: DEFAULT_SETTINGS,
        sessions: [],
        plans: {},

        // Braces matter: with the persist middleware, set() returns a Promise, and
        // effects that call replan() must not return it.
        replan: (weekStart) => {
          set(replanWeeks(get(), weekStart ? [weekStart] : undefined));
        },

        saveGoal: (goal) =>
          update((d) => ({
            goals: d.goals.some((g) => g.id === goal.id) ? d.goals.map((g) => (g.id === goal.id ? goal : g)) : [...d.goals, goal],
          })),
        deleteGoal: (id) =>
          update((d) => ({
            goals: d.goals.filter((g) => g.id !== id),
            sessions: d.sessions.filter((x) => x.goalId !== id),
          })),

        saveTimetable: (t) =>
          update((d) => ({
            timetables: d.timetables.some((x) => x.id === t.id) ? d.timetables.map((x) => (x.id === t.id ? t : x)) : [...d.timetables, t],
          })),
        deleteTimetable: (id) => update((d) => ({ timetables: d.timetables.filter((x) => x.id !== id) })),

        saveEvent: (e) =>
          update((d) => ({
            events: d.events.some((x) => x.id === e.id) ? d.events.map((x) => (x.id === e.id ? e : x)) : [...d.events, e],
          })),
        deleteEvent: (id) => update((d) => ({ events: d.events.filter((x) => x.id !== id) })),
        copyShifts: (weekStart) => {
          const last = new Set(weekDays(addDays(weekStart, -7)));
          const target = new Set(weekDays(weekStart));
          const existing = get().events.filter((e) => e.kind === 'shift' && target.has(e.date));
          const copies = get()
            .events.filter((e) => e.kind === 'shift' && last.has(e.date))
            .filter((e) => !existing.some((x) => x.date === addDays(e.date, 7) && x.start === e.start))
            .map((e) => ({ ...e, id: newId(), date: addDays(e.date, 7) }));
          update((d) => ({ events: [...d.events, ...copies] }));
          return copies.length;
        },

        saveHoliday: (h) =>
          update((d) => ({
            holidays: d.holidays.some((x) => x.id === h.id) ? d.holidays.map((x) => (x.id === h.id ? h : x)) : [...d.holidays, h],
          })),
        deleteHoliday: (id) => update((d) => ({ holidays: d.holidays.filter((x) => x.id !== id) })),

        updateSettings: (s) => update((d) => ({ settings: { ...d.settings, ...s } })),

        markDone: (id, minutes) => updateSession(id, { status: 'done', actualMinutes: minutes }),
        skip: (id) => updateSession(id, { status: 'skipped' }),
        reset: (id) => updateSession(id, { status: 'planned', actualMinutes: undefined }),
        move: (id, date, start) => updateSession(id, { date, start, pinned: true, status: 'planned' }),
        changeDuration: (id, minutes) => updateSession(id, { duration: minutes, pinned: true }),
      };
    },
    {
      name: 'planner-data',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ plans, ...rest }) => {
        const data: Partial<State> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') (data as Record<string, unknown>)[k] = v;
        return data;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Data>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...p.settings } };
      },
    },
  ),
);

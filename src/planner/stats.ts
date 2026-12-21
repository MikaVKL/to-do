import { isMissed, type Now } from './planner';
import { weekDays, type DateStr } from './time';
import type { Goal, Session } from './types';

export interface GoalProgress {
  goal: Goal;
  /** interest: sessions done / sessions per week. duty: minutes done / minutes this week. */
  done: number;
  target: number;
  unit: 'sessions' | 'minutes';
  skipped: number;
  missed: number;
}

export interface WeekSummary {
  done: number;
  total: number;
  rate: number;
  goals: GoalProgress[];
}

export function weekSummary(goals: Goal[], sessions: Session[], weekStart: DateStr, now: Now): WeekSummary {
  const days = new Set(weekDays(weekStart));
  const week = sessions.filter((s) => days.has(s.date));
  const done = week.filter((s) => s.status === 'done').length;
  const total = week.length;
  const progress: GoalProgress[] = [];
  for (const goal of goals) {
    const own = week.filter((s) => s.goalId === goal.id);
    if (goal.paused && own.length === 0) continue;
    const skipped = own.filter((s) => s.status === 'skipped').length;
    const missed = own.filter((s) => isMissed(s, now)).length;
    if (goal.kind === 'interest') {
      progress.push({
        goal,
        done: own.filter((s) => s.status === 'done').length,
        target: goal.sessionsPerWeek,
        unit: 'sessions',
        skipped,
        missed,
      });
    } else {
      if (own.length === 0) continue;
      const doneMin = own.filter((s) => s.status === 'done').reduce((a, s) => a + (s.actualMinutes ?? s.duration), 0);
      const planned = own.filter((s) => s.status !== 'skipped').reduce((a, s) => a + s.duration, 0);
      progress.push({ goal, done: doneMin, target: Math.max(planned, doneMin), unit: 'minutes', skipped, missed });
    }
  }
  return { done, total, rate: total ? done / total : 0, goals: progress };
}

export interface Suggestion {
  goalId: string;
  text: string;
  /** New sessions per week if applied. */
  sessionsPerWeek: number;
}

/** Gentle suggestions after a week: goals that keep not happening get a smaller target. */
export function suggestions(summary: WeekSummary): Suggestion[] {
  const out: Suggestion[] = [];
  for (const p of summary.goals) {
    if (p.goal.kind !== 'interest' || p.goal.paused) continue;
    const notDone = p.skipped + p.missed;
    if (p.done < p.target && notDone >= 2 && p.goal.sessionsPerWeek > 1) {
      const next = Math.max(1, p.done, p.goal.sessionsPerWeek - 1);
      out.push({
        goalId: p.goal.id,
        sessionsPerWeek: next,
        text: `${p.goal.title} didn't happen ${notDone}× this week. Try ${next}× per week instead of ${p.goal.sessionsPerWeek}×?`,
      });
    }
  }
  return out;
}

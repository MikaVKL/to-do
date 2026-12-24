import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import {
  Bar,
  Button,
  Card,
  Chip,
  ColorPicker,
  DateStepper,
  FieldRow,
  FormHeader,
  Input,
  Label,
  Row,
  Screen,
  Segmented,
  Stepper,
  Sub,
} from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { planWeek, suggestedEffort } from '@/planner/planner';
import { addDays, fmtDuration, weekStartOf, weekdayShort, type Weekday } from '@/planner/time';
import type { Difficulty, DutyType, Goal, TimeOfDay } from '@/planner/types';
import { newId, planInput, useStore } from '@/store/store';
import { GOAL_COLORS, colors, palette } from '@/theme/theme';

const TIMES: { value: TimeOfDay; label: string }[] = [
  { value: 'early', label: 'Early morning' },
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
];

export default function GoalForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const state = useStore();
  const existing = state.goals.find((g) => g.id === id);
  const isNew = !existing;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [kind, setKind] = useState<Goal['kind']>(existing?.kind ?? 'interest');
  const [color, setColor] = useState(existing?.color ?? GOAL_COLORS[state.goals.length % GOAL_COLORS.length]);
  const [priority, setPriority] = useState(existing?.priority ?? 2);
  const [paused, setPaused] = useState(existing?.paused ?? false);
  const [sessionMinutes, setSessionMinutes] = useState(existing?.sessionMinutes ?? 30);
  const [minMinutes, setMinMinutes] = useState(existing?.minMinutes ?? 15);
  const [times, setTimes] = useState<TimeOfDay[]>(existing?.preferredTimes ?? []);
  const [days, setDays] = useState<Weekday[]>(existing?.preferredDays ?? []);
  const [perWeek, setPerWeek] = useState(existing?.kind === 'interest' ? Math.min(7, existing.sessionsPerWeek) : 2);
  const [restDays, setRestDays] = useState(existing?.kind === 'interest' ? existing.restDays ?? 0 : 0);
  const [dutyType, setDutyType] = useState<DutyType>(existing?.kind === 'duty' ? existing.dutyType : 'exam');
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.kind === 'duty' ? existing.difficulty : 'medium');
  const [deadline, setDeadline] = useState(existing?.kind === 'duty' ? existing.deadline : addDays(now.date, 10));
  const [totalMinutes, setTotalMinutes] = useState(existing?.kind === 'duty' ? existing.totalMinutes : suggestedEffort('exam', 'medium'));

  const draft: Goal = useMemo(() => {
    const base = {
      id: existing?.id ?? 'draft',
      title: title.trim() || 'New goal',
      color,
      priority,
      paused,
      sessionMinutes,
      minMinutes: Math.min(minMinutes, sessionMinutes),
      preferredTimes: times,
      preferredDays: days,
    };
    return kind === 'interest'
      ? { ...base, kind, sessionsPerWeek: perWeek, restDays }
      : { ...base, kind, dutyType, difficulty, deadline, totalMinutes };
  }, [existing?.id, title, color, priority, paused, sessionMinutes, minMinutes, times, days, kind, perWeek, restDays, dutyType, difficulty, deadline, totalMinutes]);

  // "Does it fit?": plan this week with the draft and see what happens.
  const fit = useMemo(() => {
    const input = planInput(state);
    const goals = [...input.goals.filter((g) => g.id !== draft.id), draft];
    let n = 0;
    const result = planWeek({ ...input, goals }, weekStartOf(now.date), now, () => `fit${n++}`);
    const missing = result.unplaced.find((u) => u.goalId === draft.id);
    const own = result.sessions.filter((s) => s.goalId === draft.id && s.status !== 'skipped');
    return { result, missing, ownMinutes: own.reduce((a, s) => a + s.duration, 0) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, state.sessions, state.timetables, state.events, state.holidays, state.settings, state.goals, now.date]);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const pickEffort = (t: DutyType, d: Difficulty) => {
    setDutyType(t);
    setDifficulty(d);
    setTotalMinutes(suggestedEffort(t, d));
  };

  const save = () => {
    state.saveGoal({ ...draft, id: existing?.id ?? newId(), title: title.trim() });
    router.back();
  };

  const { budgetMinutes, plannedMinutes, freeMinutes } = fit.result.stats;
  const fits = !fit.missing;

  return (
    <Screen padBottom={60}>
      <FormHeader title={isNew ? 'New goal' : 'Edit goal'} onCancel={() => router.back()} onSave={save} canSave={title.trim().length > 0} />
      <Input value={title} onChangeText={setTitle} placeholder={kind === 'interest' ? 'e.g. Painting' : 'e.g. Math exam'} style={{ marginTop: 12 }} autoFocus={isNew} />

      <Label>What is it?</Label>
      <Segmented
        value={kind}
        onChange={setKind}
        options={[
          { value: 'interest', label: 'Interest' },
          { value: 'duty', label: 'Duty with deadline' },
        ]}
      />
      <View style={{ marginTop: 12 }}>
        <ColorPicker value={color} onChange={setColor} options={GOAL_COLORS} />
      </View>

      {kind === 'interest' ? (
        <>
          <Label>How often?</Label>
          <FieldRow label="Sessions per week">
            <Stepper value={perWeek} onChange={setPerWeek} min={1} max={7} />
          </FieldRow>
          <FieldRow label="Rest days between" hint="At most once a day anyway. E.g. 1 = never on two days in a row.">
            <Stepper value={restDays} onChange={setRestDays} min={0} max={3} format={(v) => (v === 0 ? 'none' : `${v} ${v === 1 ? 'day' : 'days'}`)} />
          </FieldRow>
        </>
      ) : (
        <>
          <Label>What kind?</Label>
          <Row gap={8}>
            {(['exam', 'assignment', 'project'] as DutyType[]).map((t) => (
              <Chip key={t} label={t[0].toUpperCase() + t.slice(1)} selected={dutyType === t} onPress={() => pickEffort(t, difficulty)} />
            ))}
          </Row>
          <FieldRow label={dutyType === 'exam' ? 'Exam date' : 'Deadline'}>
            <DateStepper value={deadline} onChange={setDeadline} min={addDays(now.date, 1)} />
          </FieldRow>
          <Label>How much work?</Label>
          <Row gap={8}>
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <Chip key={d} label={d[0].toUpperCase() + d.slice(1)} selected={difficulty === d} onPress={() => pickEffort(dutyType, d)} />
            ))}
          </Row>
          <FieldRow label="Total effort" hint="Suggested from kind and difficulty. Adjust freely.">
            <Stepper value={totalMinutes} onChange={setTotalMinutes} step={30} min={30} max={60 * 60} format={fmtDuration} />
          </FieldRow>
        </>
      )}

      <FieldRow label="Session length">
        <Stepper value={sessionMinutes} onChange={setSessionMinutes} step={5} min={5} max={240} format={(v) => `${v} min`} />
      </FieldRow>
      <FieldRow label="Shortest useful session" hint="Used when there's not enough room for a full session.">
        <Stepper value={Math.min(minMinutes, sessionMinutes)} onChange={setMinMinutes} step={5} min={5} max={sessionMinutes} format={(v) => `${v} min`} />
      </FieldRow>

      <Label>When do you prefer it?</Label>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {TIMES.map((t) => (
          <Chip key={t.value} label={t.label} selected={times.includes(t.value)} onPress={() => setTimes(toggle(times, t.value))} />
        ))}
        <Chip label="Anytime" selected={times.length === 0} onPress={() => setTimes([])} />
      </Row>
      {times.includes('early') && (
        <Sub style={{ marginTop: 6 }}>
          Early mornings mean getting up at the early wake time, and an early night before. Change them in settings.
        </Sub>
      )}
      <Row gap={6} style={{ marginTop: 10 }}>
        {([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((d) => (
          <Chip key={d} label={weekdayShort(d)[0]} selected={days.includes(d)} onPress={() => setDays(toggle(days, d))} style={{ flex: 1, paddingHorizontal: 0 }} />
        ))}
      </Row>
      <Sub style={{ marginTop: 6 }}>{days.length ? 'Preferred days. Others are used only if needed.' : 'No preferred days: any day works.'}</Sub>

      <Label>Priority</Label>
      <Row gap={8}>
        {([1, 2, 3] as const).map((p) => (
          <Chip key={p} label={['High', 'Normal', 'Low'][p - 1]} selected={priority === p} onPress={() => setPriority(p)} />
        ))}
      </Row>

      <Label>Does it fit?</Label>
      <Card style={{ backgroundColor: fits ? palette.sage.light : palette.sand.light }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: '700', color: fits ? palette.sage.dark : palette.sand.dark }}>
            {paused
              ? 'Paused: not planned'
              : fits
                ? 'Yes, it fits ✓'
                : `${fit.missing!.missingSessions} ${fit.missing!.missingSessions === 1 ? 'session doesn’t' : 'sessions don’t'} fit`}
          </Text>
          <Sub>this week</Sub>
        </Row>
        {!fits && !paused && (
          <Sub style={{ marginTop: 4, color: colors.ink }}>
            {fit.missing!.reason === 'budget'
              ? 'Your week is full: it would eat into your protected free time. Pause something, or lower the target.'
              : 'No free slot matches the preferred times. Allow more times or days, or shorten the sessions.'}
          </Sub>
        )}
        <View style={{ marginTop: 10 }}>
          <Bar value={budgetMinutes ? plannedMinutes / budgetMinutes : 0} color={fits ? palette.sage.base : palette.sand.base} height={12} />
        </View>
        <Sub style={{ marginTop: 8 }}>
          {fmtDuration(plannedMinutes)} of {fmtDuration(budgetMinutes)} planned · {fmtDuration(Math.max(0, freeMinutes - budgetMinutes))} stay free time
          {fit.ownMinutes ? ` · this goal: ${fmtDuration(fit.ownMinutes)}` : ''}
        </Sub>
      </Card>

      {!isNew && (
        <>
          <FieldRow label="Pause this goal" hint="Paused goals keep their settings but aren't planned.">
            <Switch value={paused} onValueChange={setPaused} trackColor={{ true: palette.sage.base, false: colors.stone }} />
          </FieldRow>
          <Button
            title="Delete goal"
            kind="danger"
            icon="trash-outline"
            style={{ marginTop: 20 }}
            onPress={() => {
              state.deleteGoal(existing.id);
              router.back();
            }}
          />
        </>
      )}
    </Screen>
  );
}

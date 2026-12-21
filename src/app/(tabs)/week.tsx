import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DayTimeline } from '@/components/DayTimeline';
import { Bar, Card, Row, Screen, Sub, Title } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { dayFrame, fixedBlocksFor } from '@/planner/planner';
import { weekSummary } from '@/planner/stats';
import { addDays, dayOfMonth, fmtDateShort, fmtDuration, weekDays, weekStartOf, weekdayShort } from '@/planner/time';
import { planInput, useStore } from '@/store/store';
import { colors, font, palette } from '@/theme/theme';

const HOURS = Array.from({ length: 18 }, (_, i) => i + 5); // 5:00 – 22:00

export default function Week() {
  const now = useNow();
  const state = useStore();
  const current = weekStartOf(now.date);
  const [weekStart, setWeekStart] = useState(current);
  const [selected, setSelected] = useState(now.date);
  const days = weekDays(weekStart);
  const replan = state.replan;

  useFocusEffect(
    useCallback(() => {
      if (weekStart >= current) replan(weekStart);
    }, [weekStart, current, replan]),
  );

  const goTo = (w: string) => {
    setWeekStart(w);
    setSelected(w === current ? now.date : w);
  };

  const input = planInput(state);
  const goals = new Map(state.goals.map((g) => [g.id, g]));
  const plan = state.plans[weekStart];
  const summary = weekSummary(state.goals, state.sessions, weekStart, now);

  /** Color of the hour cell: whatever fills most of that hour. */
  const cell = (date: string, hour: number) => {
    const from = hour * 60;
    const to = from + 60;
    let best: { color: string; overlap: number } | null = null;
    const consider = (start: number, end: number, color: string) => {
      const overlap = Math.min(end, to) - Math.max(start, from);
      if (overlap >= 20 && (!best || overlap > best.overlap)) best = { color, overlap };
    };
    for (const b of fixedBlocksFor(date, input)) consider(b.start, b.end, b.source === 'shift' ? palette.peach.base : colors.stone);
    for (const s of state.sessions) {
      if (s.date !== date || s.status === 'skipped') continue;
      consider(s.start, s.start + s.duration, palette[goals.get(s.goalId)?.color ?? 'stone'].base);
    }
    if (best) return { backgroundColor: (best as { color: string }).color };
    const f = dayFrame(input, date, now);
    const awake = from >= f.wake && to <= f.end + 30;
    return awake ? { borderWidth: 1, borderStyle: 'dashed' as const, borderColor: '#E3DDD2' } : {};
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Title>{weekStart === current ? 'This week' : weekStart === addDays(current, 7) ? 'Next week' : 'Week'}</Title>
        <Row gap={4}>
          <Pressable hitSlop={8} disabled={weekStart <= current} onPress={() => goTo(addDays(weekStart, -7))} style={{ opacity: weekStart <= current ? 0.3 : 1 }}>
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </Pressable>
          <Sub>
            {fmtDateShort(days[0])} – {fmtDateShort(days[6])}
          </Sub>
          <Pressable hitSlop={8} onPress={() => goTo(addDays(weekStart, 7))}>
            <Ionicons name="chevron-forward" size={22} color={colors.ink} />
          </Pressable>
        </Row>
      </Row>

      <Row gap={6} style={{ marginTop: 14 }}>
        {days.map((d, i) => {
          const on = d === selected;
          return (
            <Pressable
              key={d}
              onPress={() => setSelected(d)}
              style={{ flex: 1, paddingVertical: 9, borderRadius: 16, alignItems: 'center', backgroundColor: on ? colors.ink : '#fff' }}
            >
              <Text style={{ fontSize: 11, color: on ? '#ffffffb0' : colors.muted }}>{weekdayShort(i).toUpperCase()}</Text>
              <Text style={{ fontWeight: '700', fontSize: 17, color: on ? '#fff' : colors.ink }}>{dayOfMonth(d)}</Text>
              {d === now.date && !on && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: palette.sage.dark, marginTop: 2 }} />}
            </Pressable>
          );
        })}
      </Row>

      <Card style={{ marginTop: 12, padding: 12 }}>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <View style={{ width: 22 }}>
            <Text style={{ height: 16 }} />
            {HOURS.map((h) => (
              <Text key={h} style={{ height: 14, marginBottom: 3, fontSize: 9, color: colors.muted, textAlign: 'right' }}>
                {h % 2 === 0 ? h : ''}
              </Text>
            ))}
          </View>
          {days.map((d, i) => (
            <Pressable key={d} style={{ flex: 1 }} onPress={() => setSelected(d)}>
              <Text style={{ height: 16, fontSize: 10, textAlign: 'center', fontWeight: '700', color: d === selected ? colors.ink : colors.muted }}>
                {weekdayShort(i)[0]}
              </Text>
              {HOURS.map((h) => (
                <View key={h} style={[{ height: 14, marginBottom: 3, borderRadius: 5 }, cell(d, h)]} />
              ))}
            </Pressable>
          ))}
        </View>
      </Card>

      {plan && plan.unplaced.length > 0 && (
        <Card style={{ marginTop: 12, backgroundColor: palette.sand.light }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>Doesn’t fit this week</Text>
          {plan.unplaced.map((u) => (
            <Sub key={u.goalId} style={{ marginTop: 4, color: colors.ink }}>
              {goals.get(u.goalId)?.title}: {u.missingSessions} {u.missingSessions === 1 ? 'session' : 'sessions'} ({fmtDuration(u.missingMinutes)}) ·{' '}
              {u.reason === 'budget' ? 'would eat your free time' : 'no free slot that matches'}
            </Sub>
          ))}
          <Sub style={{ marginTop: 6 }}>Lower the target, pause a goal or allow more times or days.</Sub>
        </Card>
      )}

      {summary.goals.length > 0 && (
        <>
          <Text style={[font.h2, { marginTop: 18 }]}>Weekly goals</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {summary.goals.map((p) => (
              <Card key={p.goal.id} style={{ padding: 12, width: '48.5%' }} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: p.goal.id } })}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text numberOfLines={1} style={{ fontWeight: '700', fontSize: 14, color: colors.ink, flexShrink: 1 }}>
                    {p.goal.title}
                  </Text>
                  <Sub style={{ fontSize: 12.5 }}>{p.unit === 'sessions' ? `${p.done}/${p.target}` : `${fmtDuration(p.done)}`}</Sub>
                </Row>
                <View style={{ marginTop: 8 }}>
                  <Bar value={p.target ? p.done / p.target : 0} color={palette[p.goal.color].base} />
                </View>
              </Card>
            ))}
          </View>
        </>
      )}

      {plan && (
        <Sub style={{ marginTop: 12 }}>
          Free time this week: {fmtDuration(plan.stats.freeMinutes)} · planned {fmtDuration(plan.stats.plannedMinutes)} of{' '}
          {fmtDuration(plan.stats.budgetMinutes)} · {Math.round(state.settings.freeShare * 100)}% stays yours
        </Sub>
      )}

      <Text style={[font.h2, { marginTop: 20 }]}>
        {weekdayShort(days.indexOf(selected))}, {fmtDateShort(selected)}
      </Text>
      <DayTimeline date={selected} now={now} />
    </Screen>
  );
}

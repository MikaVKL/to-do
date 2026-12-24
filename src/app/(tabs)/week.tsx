import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MonthCalendar, WeekCalendar } from '@/components/Calendar';
import { Bar, Card, Row, Screen, Segmented, Sub, Title } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { dayViews } from '@/planner/planner';
import { weekSummary } from '@/planner/stats';
import { addDays, fmtDateShort, fmtDuration, parseDate, weekDays, weekStartOf, type DateStr } from '@/planner/time';
import { planInput, useStore } from '@/store/store';
import { colors, font, NOW_COLOR, palette } from '@/theme/theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const openDay = (date: DateStr) => router.push({ pathname: '/day/[date]', params: { date } });

function shiftMonth(month: string, n: number) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** The six weeks shown for a month. */
function monthWeeks(month: string): DateStr[] {
  const first = weekStartOf(`${month}-01`);
  return Array.from({ length: 6 }, (_, i) => addDays(first, i * 7));
}

export default function Week() {
  const now = useNow();
  const state = useStore();
  const current = weekStartOf(now.date);
  const [mode, setMode] = useState<'week' | 'month'>('week');
  const [weekStart, setWeekStart] = useState(current);
  const [month, setMonth] = useState(now.date.slice(0, 7));
  const replan = state.replan;

  useFocusEffect(
    useCallback(() => {
      const weeks = mode === 'week' ? [weekStart] : monthWeeks(month);
      for (const w of weeks) if (w >= current) replan(w);
    }, [mode, weekStart, month, current, replan]),
  );

  const input = planInput(state);
  const goals = new Map(state.goals.map((g) => [g.id, g]));

  const header = (
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <Title>
          {mode === 'month'
            ? MONTHS[parseDate(`${month}-01`).getMonth()]
            : weekStart === current
              ? 'This week'
              : weekStart === addDays(current, 7)
                ? 'Next week'
                : weekStart === addDays(current, -7)
                  ? 'Last week'
                  : 'Week'}
        </Title>
        <Row gap={4}>
          <Pressable hitSlop={8} onPress={() => (mode === 'week' ? setWeekStart(addDays(weekStart, -7)) : setMonth(shiftMonth(month, -1)))}>
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </Pressable>
          <Pressable
            onPress={() => {
              setWeekStart(current);
              setMonth(now.date.slice(0, 7));
            }}
          >
            <Sub>
              {mode === 'week' ? `${fmtDateShort(weekStart)} – ${fmtDateShort(addDays(weekStart, 6))}` : month.slice(0, 4)}
            </Sub>
          </Pressable>
          <Pressable hitSlop={8} onPress={() => (mode === 'week' ? setWeekStart(addDays(weekStart, 7)) : setMonth(shiftMonth(month, 1)))}>
            <Ionicons name="chevron-forward" size={22} color={colors.ink} />
          </Pressable>
        </Row>
      </Row>
      <View style={{ marginTop: 12 }}>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ]}
        />
      </View>
    </>
  );

  if (mode === 'month') {
    const days = monthWeeks(month).flatMap(weekDays);
    const views = new Map(dayViews(input, days, now).map((v) => [v.date, v]));
    return (
      <Screen>
        {header}
        <Card style={{ marginTop: 12, padding: 8 }}>
          <MonthCalendar month={month} views={views} now={now} goals={goals} onSelectDay={openDay} />
        </Card>
        <Sub style={{ marginTop: 8, textAlign: 'center', fontSize: 12 }}>Tap a day to open it.</Sub>
      </Screen>
    );
  }

  const days = weekDays(weekStart);
  const views = dayViews(input, days, now);
  const plan = weekStart >= current ? state.plans[weekStart] : undefined;
  const summary = weekSummary(state.goals, state.sessions, weekStart, now);

  return (
    <Screen>
      {header}
      <Card style={{ marginTop: 12, paddingLeft: 0, paddingRight: 8, paddingVertical: 10 }}>
        <WeekCalendar views={views} now={now} goals={goals} onSelectDay={openDay} />
      </Card>
      <Row gap={12} style={{ marginTop: 8, flexWrap: 'wrap', paddingHorizontal: 4 }}>
        <Sub style={{ fontSize: 11.5 }}>■ upcoming</Sub>
        <Sub style={{ fontSize: 11.5 }}>□ past</Sub>
        <Sub style={{ fontSize: 11.5 }}>✓ done</Sub>
        <Text style={{ fontSize: 11.5, color: NOW_COLOR, fontWeight: '600' }}>— now</Text>
        <Sub style={{ fontSize: 11.5 }}>Tap a day or an empty spot</Sub>
      </Row>

      {plan && plan.unplaced.length > 0 && (
        <Card style={{ marginTop: 12, backgroundColor: palette.sand.light }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>Doesn’t fit this week</Text>
          {plan.unplaced.map((u) => (
            <Sub key={u.goalId} style={{ marginTop: 4, color: colors.ink }}>
              {goals.get(u.goalId)?.title}: {u.missingSessions} {u.missingSessions === 1 ? 'session' : 'sessions'} ({fmtDuration(u.missingMinutes)}) ·{' '}
              {u.reason === 'budget' ? 'would eat your free time' : 'no free slot that matches'}
            </Sub>
          ))}
          <Sub style={{ marginTop: 6 }}>Lower the target, pause a goal, allow more times or days, or fewer rest days.</Sub>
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
    </Screen>
  );
}

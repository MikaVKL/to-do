import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Bar, Button, Card, Empty, Ring, Row, Screen, Segmented, Sub, Title } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { suggestions, weekSummary } from '@/planner/stats';
import { addDays, fmtDateShort, fmtDuration, weekDays, weekStartOf } from '@/planner/time';
import { useStore } from '@/store/store';
import { colors, font, palette } from '@/theme/theme';

export default function Review() {
  const now = useNow();
  const { goals, sessions, events, saveGoal } = useStore();
  const current = weekStartOf(now.date);
  const [which, setWhich] = useState<'this' | 'last'>('this');
  const [dismissed, setDismissed] = useState<string[]>([]);
  const weekStart = which === 'this' ? current : addDays(current, -7);
  const days = weekDays(weekStart);
  const summary = weekSummary(goals, sessions, weekStart, now);
  const previous = weekSummary(goals, sessions, addDays(weekStart, -7), now);
  const tips = suggestions(summary).filter((t) => !dismissed.includes(t.goalId + weekStart));

  const nextWeek = new Set(weekDays(addDays(current, 7)));
  const thisWeek = new Set(weekDays(current));
  const needsShifts =
    events.some((e) => e.kind === 'shift' && thisWeek.has(e.date)) && !events.some((e) => e.kind === 'shift' && nextWeek.has(e.date));

  return (
    <Screen>
      <Sub>
        {fmtDateShort(days[0])} – {fmtDateShort(days[6])}
      </Sub>
      <Title>{which === 'this' ? 'Your week so far' : 'Last week'}</Title>
      <View style={{ marginTop: 14 }}>
        <Segmented
          value={which}
          onChange={setWhich}
          options={[
            { value: 'this', label: 'This week' },
            { value: 'last', label: 'Last week' },
          ]}
        />
      </View>

      {summary.total === 0 ? (
        <View style={{ marginTop: 16 }}>
          <Empty icon="stats-chart-outline" title="Nothing to review yet" text="Once sessions are planned and done, you'll see how your week went here." />
        </View>
      ) : (
        <>
          <Card style={{ marginTop: 16, alignItems: 'center', paddingVertical: 20 }}>
            <Ring value={summary.rate} size={110} stroke={13}>
              <Text style={{ fontSize: 28, fontWeight: '700', color: colors.ink }}>{Math.round(summary.rate * 100)}%</Text>
            </Ring>
            <Text style={[font.h2, { marginTop: 10 }]}>
              {summary.done} of {summary.total} sessions done
            </Text>
            {previous.total > 0 && (
              <Sub>
                {summary.rate >= previous.rate
                  ? `At least as good as the week before (${Math.round(previous.rate * 100)}%) 🌱`
                  : `The week before: ${Math.round(previous.rate * 100)}%`}
              </Sub>
            )}
          </Card>

          <Card style={{ marginTop: 12, gap: 14 }}>
            {summary.goals.map((p) => (
              <View key={p.goal.id}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>{p.goal.title}</Text>
                  <Sub style={{ fontSize: 13 }}>
                    {p.unit === 'sessions' ? `${p.done}/${p.target}` : `${fmtDuration(p.done)} of ${fmtDuration(p.target)}`}
                    {p.done >= p.target && p.target > 0 ? ' ✓' : ''}
                    {p.skipped + p.missed > 0 ? ` · ${p.skipped + p.missed} skipped` : ''}
                  </Sub>
                </Row>
                <View style={{ marginTop: 6 }}>
                  <Bar value={p.target ? p.done / p.target : 0} color={palette[p.goal.color].base} />
                </View>
              </View>
            ))}
          </Card>
        </>
      )}

      {tips.map((t) => (
        <Card key={t.goalId} style={{ marginTop: 12, backgroundColor: palette.sand.light }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>Suggestion</Text>
          <Text style={{ marginTop: 4, color: colors.ink, lineHeight: 20 }}>{t.text}</Text>
          <Row gap={8} style={{ marginTop: 10 }}>
            <Button
              title="Apply"
              onPress={() => {
                const g = goals.find((x) => x.id === t.goalId);
                if (g?.kind === 'interest') saveGoal({ ...g, sessionsPerWeek: t.sessionsPerWeek });
                setDismissed([...dismissed, t.goalId + weekStart]);
              }}
            />
            <Button title="Keep as is" kind="soft" style={{ backgroundColor: '#fff' }} onPress={() => setDismissed([...dismissed, t.goalId + weekStart])} />
          </Row>
        </Card>
      ))}

      {needsShifts && (
        <Card style={{ marginTop: 12 }} onPress={() => router.push({ pathname: '/goals', params: { tab: 'commitments' } })}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>Enter next week’s shifts</Text>
              <Sub>Needed to plan {fmtDateShort(addDays(current, 7))} – {fmtDateShort(addDays(current, 13))}</Sub>
            </View>
            <Text style={{ color: palette.peach.dark, fontWeight: '700', backgroundColor: palette.peach.light, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, overflow: 'hidden' }}>
              Open
            </Text>
          </Row>
        </Card>
      )}
    </Screen>
  );
}

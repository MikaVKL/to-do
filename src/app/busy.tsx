import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Chip, Dot, Input, Label, Row, Sub, TimeStepper } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { planWeek, sessionsIn } from '@/planner/planner';
import { addDays, fmtTime, roundUp, weekStartOf, weekdayOf, weekdayShort, type DateStr } from '@/planner/time';
import { newId, planInput, useStore } from '@/store/store';
import { colors } from '@/theme/theme';

const END_OF_DAY = 23 * 60 + 55;

/** "Something came up?": block time spontaneously, planned sessions in it move elsewhere. */
export default function BusySheet() {
  const params = useLocalSearchParams<{ date?: DateStr }>();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const state = useStore();
  const date = params.date ?? now.date;
  const isToday = date === now.date;
  const nowStart = roundUp(now.minutes, 5);
  const [start, setStart] = useState(isToday ? nowStart : 15 * 60);
  const [end, setEnd] = useState(Math.min(END_OF_DAY, (isToday ? nowStart : 15 * 60) + 120));
  const [title, setTitle] = useState('');
  const close = () => router.back();

  const affected = sessionsIn(state.sessions, date, start, end);
  // dry run: what the plan looks like with the busy block
  const preview = (() => {
    if (!affected.length || end <= start) return new Map<string, string>();
    const ids = new Set(affected.map((x) => x.id));
    const input = planInput(state);
    const before = new Set(state.sessions.map((x) => `${x.goalId}:${x.date}:${x.start}`));
    const result = planWeek(
      {
        ...input,
        events: [...input.events, { id: 'preview', kind: 'busy', title: 'Busy', date, start, end }],
        sessions: input.sessions.map((x) => (ids.has(x.id) ? { ...x, pinned: false } : x)),
      },
      weekStartOf(date),
      now,
      newId,
    );
    const out = new Map<string, string>();
    const used = new Set<string>();
    for (const a of affected) {
      const moved = result.sessions.find((x) => x.goalId === a.goalId && !before.has(`${x.goalId}:${x.date}:${x.start}`) && !used.has(x.id));
      if (moved) used.add(moved.id);
      out.set(a.id, moved ? `${moved.date === date ? 'today' : moved.date === addDays(date, 1) ? 'tomorrow' : weekdayShort(weekdayOf(moved.date))} ${fmtTime(moved.start)}` : 'doesn’t fit this week');
    }
    return out;
  })();

  const goals = new Map(state.goals.map((g) => [g.id, g]));
  const block = () => {
    state.blockBusy(date, start, end, title.trim());
    close();
  };

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(30,28,36,0.35)' } as never} onPress={close} />
      <View style={{ backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 20, maxHeight: '90%' }}>
        <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.stone, alignSelf: 'center', marginBottom: 14 }} />
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={{ fontSize: 21, fontWeight: '700', color: colors.ink }}>Something came up?</Text>
          <Sub style={{ marginTop: 3 }}>Block the time. Planned sessions in it move automatically.</Sub>

          <Label>Busy from</Label>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {isToday && <Chip label="Now" selected={start === nowStart} onPress={() => setStart(nowStart)} />}
            <TimeStepper value={start} onChange={setStart} />
          </Row>

          <Label>Until</Label>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            <Chip label="1 h" selected={end === start + 60} onPress={() => setEnd(Math.min(END_OF_DAY, start + 60))} />
            <Chip label="2 h" selected={end === start + 120} onPress={() => setEnd(Math.min(END_OF_DAY, start + 120))} />
            <Chip label="Rest of day" selected={end === END_OF_DAY} onPress={() => setEnd(END_OF_DAY)} />
            <TimeStepper value={end} onChange={setEnd} />
          </Row>

          <Label>Name (optional)</Label>
          <Input value={title} onChangeText={setTitle} placeholder="e.g. Town" />

          {affected.length > 0 && end > start && (
            <>
              <Label>What happens</Label>
              <Card style={{ gap: 10 }}>
                {affected.map((a) => (
                  <Row key={a.id} style={{ justifyContent: 'space-between' }}>
                    <Row gap={8} style={{ flexShrink: 1 }}>
                      <Dot color={goals.get(a.goalId)?.color ?? 'stone'} />
                      <Text style={{ fontWeight: '700', color: colors.ink }}>{goals.get(a.goalId)?.title}</Text>
                    </Row>
                    <Sub>
                      {fmtTime(a.start)} → <Text style={{ color: colors.ink, fontWeight: '700' }}>{preview.get(a.id)}</Text>
                    </Sub>
                  </Row>
                ))}
                <Sub style={{ fontSize: 12 }}>Fixed things (school, work) stay where they are.</Sub>
              </Card>
            </>
          )}
          {end <= start && <Sub style={{ marginTop: 8 }}>The end has to be after the start.</Sub>}

          <Row gap={8} style={{ marginTop: 16 }}>
            <Button title={`Block ${fmtTime(start)} – ${fmtTime(end)}`} onPress={block} disabled={end <= start} style={{ flex: 1 }} />
            <Button title="Cancel" kind="ghost" onPress={close} />
          </Row>
        </ScrollView>
      </View>
    </View>
  );
}

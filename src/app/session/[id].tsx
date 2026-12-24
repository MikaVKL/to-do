import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, Dot, Row, Stepper, Sub, type IconName } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { suggestSlots } from '@/planner/planner';
import { addDays, fmtDuration, fmtTime, roundUp, weekDays, weekStartOf, weekdayOf, weekdayShort } from '@/planner/time';
import type { ColorKey } from '@/planner/types';
import { planInput, useStore } from '@/store/store';
import { colors, palette } from '@/theme/theme';

export default function SessionSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const state = useStore();
  const session = state.sessions.find((s) => s.id === id);
  const goal = session && state.goals.find((g) => g.id === session.goalId);
  const [showDuration, setShowDuration] = useState(false);
  const [duration, setDuration] = useState(session?.duration ?? 30);
  const close = () => router.back();

  if (!session) {
    return (
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(30,28,36,0.35)' }} onPress={close}>
        <View />
      </Pressable>
    );
  }

  const color: ColorKey = goal?.color ?? 'stone';
  const slots = suggestSlots(planInput(state), session.id, now, 4);
  const week = weekDays(weekStartOf(now.date));
  const weekMinutes = state.sessions
    .filter((s) => s.goalId === session.goalId && week.includes(s.date) && s.status === 'done')
    .reduce((a, s) => a + (s.actualMinutes ?? s.duration), 0);
  const act = (fn: () => void) => {
    fn();
    close();
  };
  const slotLabel = (date: string, start: number) =>
    `${date === now.date ? 'Today' : date === addDays(now.date, 1) ? 'Tomorrow' : weekdayShort(weekdayOf(date))} ${fmtTime(start)}`;

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(30,28,36,0.35)' } as never} onPress={close} />
      <View style={{ backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 20, maxHeight: '88%' }}>
        <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.stone, alignSelf: 'center', marginBottom: 16 }} />
        <ScrollView>
          <Row gap={10}>
            <Dot color={color} size={14} />
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>
              {goal?.title ?? 'Session'} · {fmtDuration(session.duration)}
            </Text>
          </Row>
          <Sub style={{ marginTop: 4 }}>
            {slotLabel(session.date, session.start)} · {fmtDuration(weekMinutes)} done this week
          </Sub>

          {session.status !== 'planned' ? (
            <Option icon="arrow-undo" color="stone" title={session.status === 'done' ? 'Mark as not done' : 'Undo skip'} onPress={() => act(() => state.reset(session.id))} />
          ) : (
            <>
              <Option icon="checkmark" color="sage" title="Mark as done" onPress={() => act(() => state.markDone(session.id))} />
              {session.duration > 5 && (
                <Option
                  icon="hourglass-outline"
                  color="lavender"
                  title="Just 5 minutes"
                  text="Starting is the hardest part. 5 min counts too."
                  onPress={() => act(() => state.changeDuration(session.id, 5))}
                />
              )}
              {(session.date !== now.date || session.start > now.minutes + 5) && (
                <Option
                  icon="flash-outline"
                  color="sand"
                  title="Do it now"
                  text={`Start at ${fmtTime(roundUp(now.minutes, 5))} instead`}
                  onPress={() => act(() => state.move(session.id, now.date, roundUp(now.minutes, 5)))}
                />
              )}
              <Option icon="arrow-forward" color="sky" title="Move" text={slots.length ? 'Pick a free slot:' : 'No free slot found in the next two weeks.'} />
              {slots.length > 0 && (
                <Row gap={8} style={{ marginTop: 8, marginLeft: 50, flexWrap: 'wrap' }}>
                  {slots.map((s) => (
                    <Chip key={s.date + s.start} label={slotLabel(s.date, s.start)} onPress={() => act(() => state.move(session.id, s.date, s.start))} />
                  ))}
                </Row>
              )}
              <Option
                icon="play-skip-forward-outline"
                color="stone"
                title="Skip this time"
                text="No guilt. It gets planned again later this week if there's room."
                onPress={() => act(() => state.skip(session.id))}
              />
              <Option icon="create-outline" color="peach" title="Change duration" onPress={() => setShowDuration(!showDuration)} />
              {showDuration && (
                <Row style={{ marginTop: 8, marginLeft: 50 }}>
                  <Stepper value={duration} onChange={setDuration} step={5} min={5} max={240} format={(v) => `${v} min`} />
                  <Chip label="Save" selected onPress={() => act(() => state.changeDuration(session.id, duration))} />
                </Row>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function Option({ icon, color, title, text, onPress }: { icon: IconName; color: ColorKey; title: string; text?: string; onPress?: () => void }) {
  const p = palette[color];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 14, marginTop: 8, opacity: pressed ? 0.8 : 1 })}
    >
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: p.light, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={18} color={p.dark} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '600', fontSize: 15, color: colors.ink }}>{title}</Text>
        {text ? <Sub style={{ fontSize: 12.5, marginTop: 2 }}>{text}</Sub> : null}
      </View>
    </Pressable>
  );
}

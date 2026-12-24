import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DayCalendar, openAllDay } from '@/components/Calendar';
import { Card, Row, Sub } from '@/components/ui';
import { dayViews, type Now } from '@/planner/planner';
import { addDays, fmtTime, type DateStr } from '@/planner/time';
import { planInput, useStore } from '@/store/store';
import { colors, palette } from '@/theme/theme';

/** One day as a calendar: all-day items, hints and the timeline. Used by Today and the day page. */
export function DayScreen({ date, now, header, isTodayTab }: { date: DateStr; now: Now; header: ReactNode; isTodayTab?: boolean }) {
  const insets = useSafeAreaInsets();
  const state = useStore();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef<string | null>(null);
  const goals = new Map(state.goals.map((g) => [g.id, g]));
  const tomorrow = addDays(date, 1);
  const [view, next] = dayViews(planInput(state), [date, tomorrow], now);
  const done = view.sessions.filter((s) => s.status === 'done').length;
  const firstTomorrow = next.sessions.find((s) => s.status === 'planned');
  const earlyTomorrow = next.early && firstTomorrow;
  const bedLabel = earlyTomorrow
    ? `Bed ${fmtTime(view.bed)} · ${goals.get(firstTomorrow.goalId)?.title ?? 'early start'} tomorrow ${fmtTime(firstTomorrow.start)} · alarm ${fmtTime(next.wake)}`
    : undefined;

  return (
    <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 120 }}>
      {header}

      <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 10 }}>
        {view.allDay.map((a) => (
          <Pressable key={a.id} onPress={() => openAllDay(a)} style={{ backgroundColor: palette[a.color].light, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 6 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette[a.color].dark }}>
              {a.kind === 'holiday' ? '🌴 ' : ''}
              {a.title}
              {a.kind === 'holiday' ? ' · no school' : ' · all day'}
            </Text>
          </Pressable>
        ))}
        {view.sessions.length > 0 && (
          <View style={{ backgroundColor: palette.sky.light, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 6 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.sky.dark }}>
              {done} of {view.sessions.length} done
            </Text>
          </View>
        )}
      </Row>

      {isTodayTab && earlyTomorrow && now.minutes >= 12 * 60 && (
        <Card style={{ marginTop: 10, backgroundColor: palette.sky.light, paddingVertical: 10 }}>
          <Row gap={10}>
            <Ionicons name="moon-outline" size={18} color={palette.sky.dark} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: colors.ink, fontSize: 13.5 }}>
                {goals.get(firstTomorrow.goalId)?.title ?? 'Early start'} tomorrow at {fmtTime(firstTomorrow.start)}
              </Text>
              <Sub style={{ fontSize: 12.5 }}>
                Wind down at {fmtTime(view.bed - state.settings.windDown)}, bed at {fmtTime(view.bed)}, alarm at {fmtTime(next.wake)}.
              </Sub>
            </View>
          </Row>
        </Card>
      )}

      <DayCalendar
        view={view}
        now={now}
        goals={goals}
        bedLabel={bedLabel}
        onNowY={(y) => {
          // scroll to "now" once per day shown
          if (scrolled.current === date) return;
          scrolled.current = date;
          setTimeout(() => scroll.current?.scrollTo({ y, animated: false }), 0);
        }}
      />
      <Sub style={{ textAlign: 'center', marginTop: 4, fontSize: 12 }}>Tap an empty spot to add an event.</Sub>
    </ScrollView>
  );
}

/** Round button used in headers. */
export function HeaderButton({ icon, label, onPress, tint = colors.ink, bg = '#fff' }: { icon: keyof typeof Ionicons.glyphMap; label?: string; onPress: () => void; tint?: string; bg?: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: bg, borderRadius: 14, paddingHorizontal: label ? 12 : 9, height: 36, opacity: pressed ? 0.8 : 1 })}
    >
      <Ionicons name={icon} size={17} color={tint} />
      {label ? <Text style={{ fontWeight: '700', fontSize: 13.5, color: tint }}>{label}</Text> : null}
    </Pressable>
  );
}

export const goBusy = (date: DateStr) => router.push({ pathname: '/busy', params: { date } });

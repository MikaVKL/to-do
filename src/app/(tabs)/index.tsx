import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DayScreen, goBusy } from '@/components/DayScreen';
import { Button, Card, Empty, Row, Screen, Sub, Title } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { fmtDateLong, roundUp, weekStartOf } from '@/planner/time';
import { useStore } from '@/store/store';
import { colors, palette } from '@/theme/theme';

function greeting(minutes: number) {
  if (minutes < 12 * 60) return 'Good morning';
  if (minutes < 18 * 60) return 'Good afternoon';
  return 'Good evening';
}

export default function Today() {
  const now = useNow();
  const state = useStore();
  const replan = useStore((s) => s.replan);
  useFocusEffect(
    useCallback(() => {
      replan();
    }, [replan]),
  );
  // a new day has started
  useEffect(() => {
    replan();
  }, [replan, now.date]);

  const hasSetup = state.goals.length > 0 || state.timetables.length > 0 || state.events.length > 0;
  const plan = state.plans[weekStartOf(now.date)];
  const missing = plan?.unplaced.reduce((a, u) => a + u.missingSessions, 0) ?? 0;

  if (!hasSetup) {
    return (
      <Screen>
        <Sub>{fmtDateLong(now.date)}</Sub>
        <Title>{greeting(now.minutes)}</Title>
        <View style={{ marginTop: 20 }}>
          <Empty
            icon="leaf-outline"
            title="Let's plan your week"
            text={'Start with what is fixed (school, work, appointments), then add what you want to do. The app fits it in for you.'}
          >
            <Row gap={8} style={{ marginTop: 10 }}>
              <Button title="Add commitments" kind="soft" onPress={() => router.push({ pathname: '/goals', params: { tab: 'commitments' } })} />
              <Button title="New goal" icon="add" onPress={() => router.push({ pathname: '/goal/[id]', params: { id: 'new' } })} />
            </Row>
          </Empty>
        </View>
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <DayScreen
        date={now.date}
        now={now}
        isTodayTab
        header={
          <>
            <Sub>{fmtDateLong(now.date)}</Sub>
            <Title>{greeting(now.minutes)}</Title>
            {missing > 0 && (
              <Pressable onPress={() => router.push('/week')}>
                <Card style={{ marginTop: 10, backgroundColor: palette.sand.light, paddingVertical: 10 }}>
                  <Row gap={10}>
                    <Ionicons name="alert-circle-outline" size={18} color={palette.sand.dark} />
                    <Text style={{ flex: 1, color: colors.ink, fontWeight: '600', fontSize: 13.5 }}>
                      {missing} {missing === 1 ? 'session doesn’t' : 'sessions don’t'} fit this week. Tap to see.
                    </Text>
                  </Row>
                </Card>
              </Pressable>
            )}
          </>
        }
      />
      <View style={{ position: 'absolute', right: 18, bottom: 18, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable
          accessibilityLabel="Something came up"
          onPress={() => goBusy(now.date)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 48, paddingHorizontal: 16, borderRadius: 18, backgroundColor: palette.peach.light, opacity: pressed ? 0.85 : 1, ...fabShadow })}
        >
          <Ionicons name="flash" size={17} color={palette.peach.dark} />
          <Text style={{ fontWeight: '700', color: palette.peach.dark }}>Busy</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="New event"
          onPress={() => router.push({ pathname: '/event/[id]', params: { id: 'new', date: now.date, start: String(roundUp(now.minutes + 30, 15)) } })}
          style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 20, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, ...fabShadow })}
        >
          <Ionicons name="add" size={30} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const fabShadow = { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 };

import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DayTimeline } from '@/components/DayTimeline';
import { Button, Card, Empty, Ring, Row, Screen, Sub, Title } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { dayFrame } from '@/planner/planner';
import { addDays, fmtDateLong, fmtDuration, fmtTime, weekStartOf } from '@/planner/time';
import { planInput, useStore } from '@/store/store';
import { colors, font, palette } from '@/theme/theme';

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

  const goals = new Map(state.goals.map((g) => [g.id, g]));
  const today = state.sessions.filter((s) => s.date === now.date && s.status !== 'skipped').sort((a, b) => a.start - b.start);
  const done = today.filter((s) => s.status === 'done');
  const open = today.filter((s) => s.status === 'planned');
  const hasSetup = state.goals.length > 0 || state.timetables.length > 0 || state.events.length > 0;

  const tomorrow = dayFrame(planInput(state), addDays(now.date, 1), now);
  const firstTomorrow = state.sessions
    .filter((s) => s.date === addDays(now.date, 1) && s.status === 'planned')
    .sort((a, b) => a.start - b.start)[0];
  const plan = state.plans[weekStartOf(now.date)];
  const missing = plan?.unplaced.reduce((a, u) => a + u.missingSessions, 0) ?? 0;

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Sub>{fmtDateLong(now.date)}</Sub>
        <Title>{greeting(now.minutes)}</Title>

        {!hasSetup ? (
          <View style={{ marginTop: 20, gap: 12 }}>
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
        ) : (
          <>
            <Card style={{ marginTop: 16 }}>
              <Row gap={16}>
                <Ring value={today.length ? done.length / today.length : 0} />
                <View style={{ flex: 1 }}>
                  <Text style={font.h2}>{open.length ? 'Still to do today' : today.length ? 'All done for today 🌿' : 'Nothing planned today'}</Text>
                  {open.length > 0 && (
                    <Sub style={{ marginTop: 3 }}>
                      {open.map((s) => `${fmtDuration(s.duration)} ${goals.get(s.goalId)?.title ?? ''}`).join(' · ')}
                    </Sub>
                  )}
                  {today.length > 0 && (
                    <Text style={{ marginTop: 2, color: palette.sage.dark, fontWeight: '600', fontSize: 14 }}>
                      {done.length} of {today.length} done
                    </Text>
                  )}
                </View>
              </Row>
            </Card>

            {tomorrow.early && firstTomorrow && now.minutes >= 12 * 60 && (
              <Card style={{ marginTop: 10, backgroundColor: palette.sky.light }}>
                <Row gap={10}>
                  <Ionicons name="moon-outline" size={20} color={palette.sky.dark} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: colors.ink }}>
                      {goals.get(firstTomorrow.goalId)?.title ?? 'Early start'} tomorrow at {fmtTime(firstTomorrow.start)}
                    </Text>
                    <Sub>
                      Wind down at {fmtTime(state.settings.earlyBedTime - state.settings.windDown)}, bed at {fmtTime(state.settings.earlyBedTime)}, alarm at{' '}
                      {fmtTime(state.settings.earlyWakeTime)}.
                    </Sub>
                  </View>
                </Row>
              </Card>
            )}

            {missing > 0 && (
              <Pressable onPress={() => router.push('/week')}>
                <Card style={{ marginTop: 10, backgroundColor: palette.sand.light }}>
                  <Row gap={10}>
                    <Ionicons name="alert-circle-outline" size={20} color={palette.sand.dark} />
                    <Text style={{ flex: 1, color: colors.ink, fontWeight: '600' }}>
                      {missing} {missing === 1 ? 'session doesn’t' : 'sessions don’t'} fit this week. Tap to see.
                    </Text>
                  </Row>
                </Card>
              </Pressable>
            )}

            <DayTimeline date={now.date} now={now} highlightNext />
          </>
        )}
      </Screen>
      <Pressable
        accessibilityLabel="New goal"
        onPress={() => router.push({ pathname: '/goal/[id]', params: { id: 'new' } })}
        style={({ pressed }) => ({
          position: 'absolute',
          right: 20,
          bottom: 20,
          width: 58,
          height: 58,
          borderRadius: 20,
          backgroundColor: colors.ink,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.85 : 1,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        })}
      >
        <Ionicons name="add" size={30} color="#fff" />
      </Pressable>
    </View>
  );
}

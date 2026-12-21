import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { dayItems, type DayItem, type Now } from '@/planner/planner';
import { fmtDuration, fmtTime, type DateStr } from '@/planner/time';
import type { Goal, Session } from '@/planner/types';
import { planInput, useStore } from '@/store/store';
import { colors, palette } from '@/theme/theme';
import { Button, Dot, Row, Sub } from './ui';

const KIND_LABEL: Record<string, string> = { interest: '', duty: 'Duty' };

/** All items of one day: fixed blocks, sessions and free gaps. */
export function DayTimeline({ date, now, highlightNext = false }: { date: DateStr; now: Now; highlightNext?: boolean }) {
  const state = useStore();
  const items = dayItems(planInput(state), date, now);
  const goals = new Map(state.goals.map((g) => [g.id, g]));
  const next = highlightNext
    ? items.find((i) => i.type === 'session' && i.session.status === 'planned' && i.end > now.minutes)
    : undefined;

  if (items.length === 0) return <Sub style={{ marginTop: 14 }}>Nothing on this day.</Sub>;

  return (
    <View style={{ gap: 10, marginTop: 14 }}>
      {items.map((item) => (
        <Row key={key(item)} gap={10} style={{ alignItems: 'flex-start' }}>
          <Text style={{ width: 46, fontSize: 13, color: colors.muted, fontWeight: '600', paddingTop: 14 }}>{fmtTime(item.start)}</Text>
          <View style={{ flex: 1 }}>
            <ItemCard item={item} goal={item.type === 'session' ? goals.get(item.session.goalId) : undefined} isNext={item === next} />
          </View>
        </Row>
      ))}
    </View>
  );
}

const key = (i: DayItem) => (i.type === 'fixed' ? i.block.id : i.type === 'session' ? i.session.id : `free-${i.start}`);

function ItemCard({ item, goal, isNext }: { item: DayItem; goal?: Goal; isNext: boolean }) {
  if (item.type === 'fixed') {
    const p = palette[item.block.color];
    return (
      <View style={{ backgroundColor: item.block.source === 'shift' ? p.light : colors.stoneLight, borderRadius: 18, padding: 14 }}>
        <Text style={{ fontWeight: '600', color: item.block.source === 'shift' ? p.dark : '#6F6A60', fontSize: 15 }}>{item.block.title}</Text>
        <Text style={{ fontSize: 13, color: '#8a8478', marginTop: 2 }}>until {fmtTime(item.end)} · fixed</Text>
      </View>
    );
  }
  if (item.type === 'free') {
    return (
      <View style={{ borderRadius: 18, padding: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.stone }}>
        <Text style={{ fontWeight: '600', color: '#8a8478', fontSize: 15 }}>Free time</Text>
        <Sub>{fmtDuration(item.end - item.start)} · yours, nothing planned</Sub>
      </View>
    );
  }
  return <SessionCard session={item.session} goal={goal} isNext={isNext} />;
}

export function SessionCard({ session, goal, isNext }: { session: Session; goal?: Goal; isNext: boolean }) {
  const markDone = useStore((s) => s.markDone);
  const reset = useStore((s) => s.reset);
  const changeDuration = useStore((s) => s.changeDuration);
  const color = goal?.color ?? 'stone';
  const p = palette[color];
  const done = session.status === 'done';
  const skipped = session.status === 'skipped';
  const open = () => router.push({ pathname: '/session/[id]', params: { id: session.id } });
  const meta = [
    done && session.actualMinutes ? `${session.actualMinutes} of ${session.duration} min` : fmtDuration(session.duration),
    goal ? KIND_LABEL[goal.kind] : '',
    session.pinned && !done ? 'moved' : '',
    skipped ? 'skipped' : '',
    isNext ? 'next up' : '',
  ].filter(Boolean);

  return (
    <Pressable
      onPress={open}
      style={({ pressed }) => [
        {
          borderRadius: 18,
          padding: 14,
          backgroundColor: isNext ? '#fff' : skipped ? 'transparent' : p.light,
          opacity: pressed ? 0.85 : skipped ? 0.6 : 1,
        },
        isNext && { borderWidth: 2, borderColor: p.base },
        skipped && { borderWidth: 1.5, borderColor: colors.line },
      ]}
    >
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flexShrink: 1 }}>
          <Row gap={8}>
            {isNext && <Dot color={color} />}
            <Text
              style={{
                fontWeight: '700',
                fontSize: 15,
                color: done ? p.dark : colors.ink,
                textDecorationLine: done || skipped ? 'line-through' : 'none',
              }}
            >
              {goal?.title ?? 'Removed goal'}
            </Text>
          </Row>
          <Sub style={{ marginTop: 2 }}>{meta.join(' · ')}</Sub>
        </View>
        <Pressable
          hitSlop={10}
          accessibilityLabel={done ? 'Mark as not done' : 'Mark as done'}
          onPress={() => (done || skipped ? reset(session.id) : markDone(session.id))}
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            borderWidth: 2,
            borderColor: p.base,
            backgroundColor: done ? p.base : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {done && <Ionicons name="checkmark" size={16} color="#fff" />}
          {skipped && <Ionicons name="arrow-undo" size={13} color={p.dark} />}
        </Pressable>
      </Row>
      {isNext && (
        <Row gap={6} style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button title="Done" icon="checkmark" color={color} onPress={() => markDone(session.id)} />
          {session.duration > 5 && <Button title="Just 5 min?" kind="soft" color={color} onPress={() => changeDuration(session.id, 5)} />}
          <Button title="Move" kind="ghost" style={{ paddingHorizontal: 6 }} onPress={open} />
        </Row>
      )}
    </Pressable>
  );
}

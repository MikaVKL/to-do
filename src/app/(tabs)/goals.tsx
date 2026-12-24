import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Dot, Empty, Row, Screen, Segmented, Sub, Title } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { addDays, fmtDateShort, fmtDuration, fmtTime, weekDays, weekStartOf, weekdayOf, weekdayShort } from '@/planner/time';
import { nextOccurrence } from '@/planner/events';
import type { FixedEvent, Goal, TimeOfDay } from '@/planner/types';
import { useStore } from '@/store/store';
import { colors, font, palette } from '@/theme/theme';

const TIME_LABEL: Record<TimeOfDay, string> = { early: 'early morning', morning: 'morning', afternoon: 'afternoon', evening: 'evening' };

export function goalSummary(g: Goal): string {
  const when = g.preferredTimes.length ? g.preferredTimes.map((t) => TIME_LABEL[t]).join(' / ') : 'anytime';
  const days = g.preferredDays.length ? ' · ' + [...g.preferredDays].sort().map((d) => weekdayShort(d)).join(' ') : '';
  if (g.kind === 'interest') return `${g.sessionsPerWeek}× ${fmtDuration(g.sessionMinutes)} per week · ${when}${days}`;
  const type = g.dutyType[0].toUpperCase() + g.dutyType.slice(1);
  return `${type} on ${fmtDateShort(g.deadline)} · ${fmtDuration(g.totalMinutes)} total · ${when}`;
}

export default function Goals() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'goals' | 'commitments'>(params.tab === 'commitments' ? 'commitments' : 'goals');
  // Follow links like /goals?tab=commitments (adjusting state during render, no effect needed)
  const [lastParam, setLastParam] = useState(params.tab);
  if (params.tab !== lastParam) {
    setLastParam(params.tab);
    if (params.tab === 'commitments' || params.tab === 'goals') setTab(params.tab);
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Title>{tab === 'goals' ? 'Goals' : 'Commitments'}</Title>
        <Pressable hitSlop={10} onPress={() => router.push('/settings')} accessibilityLabel="Settings">
          <Ionicons name="settings-outline" size={22} color={colors.ink} />
        </Pressable>
      </Row>
      <View style={{ marginTop: 14 }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'goals', label: 'Goals' },
            { value: 'commitments', label: 'Commitments' },
          ]}
        />
      </View>
      {tab === 'goals' ? <GoalList /> : <Commitments />}
    </Screen>
  );
}

function GoalList() {
  const goals = useStore((s) => s.goals);
  const now = useNow();
  const interests = goals.filter((g) => g.kind === 'interest');
  const duties = goals.filter((g) => g.kind === 'duty' && g.deadline >= now.date);
  const pastDuties = goals.filter((g) => g.kind === 'duty' && g.deadline < now.date);
  const open = (id: string) => router.push({ pathname: '/goal/[id]', params: { id } });

  if (goals.length === 0) {
    return (
      <View style={{ marginTop: 16 }}>
        <Empty icon="flag-outline" title="No goals yet" text="What do you want to do more of? Painting, gym, reading … or a duty like studying for an exam.">
          <Button title="New goal" icon="add" style={{ marginTop: 10 }} onPress={() => open('new')} />
        </Empty>
      </View>
    );
  }

  const list = (title: string, items: Goal[]) =>
    items.length > 0 && (
      <>
        <Text style={[font.label, { marginTop: 22, marginBottom: 4 }]}>{title}</Text>
        {items.map((g) => (
          <Card key={g.id} style={{ marginTop: 8, opacity: g.paused ? 0.6 : 1 }} onPress={() => open(g.id)}>
            <Row>
              <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: palette[g.color].light, alignItems: 'center', justifyContent: 'center' }}>
                <Dot color={g.color} size={12} />
              </View>
              <View style={{ flex: 1 }}>
                <Row gap={8}>
                  <Text style={font.h2}>{g.title}</Text>
                  {g.paused && <Text style={{ fontSize: 11, fontWeight: '700', color: colors.muted }}>PAUSED</Text>}
                </Row>
                <Sub style={{ fontSize: 13, marginTop: 2 }}>{goalSummary(g)}</Sub>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.stone} />
            </Row>
          </Card>
        ))}
      </>
    );

  return (
    <View>
      {list('Interests', interests)}
      {list('Duties', duties)}
      {list('Past duties', pastDuties)}
      <Button title="New goal" icon="add" style={{ marginTop: 16 }} onPress={() => open('new')} />
    </View>
  );
}

function Commitments() {
  const now = useNow();
  const { events, timetables, holidays, copyShifts } = useStore();
  const [weekStart, setWeekStart] = useState(addDays(weekStartOf(now.date), 7));
  const [copied, setCopied] = useState<number | null>(null);
  const days = weekDays(weekStart);
  const current = weekStartOf(now.date);
  const shifts = events.filter((e) => e.kind === 'shift');
  const upcoming = events
    .filter((e) => e.kind === 'event')
    .map((e) => ({ e, next: nextOccurrence(e, e.endDate && e.endDate >= now.date && e.date < now.date ? e.date : now.date) }))
    .filter((x): x is { e: FixedEvent; next: string } => x.next !== null)
    .sort((a, b) => a.next.localeCompare(b.next) || a.e.start - b.e.start);
  const holidayNow = holidays.find((h) => h.from <= now.date && now.date <= h.to);
  const p = palette.peach;

  const openEvent = (id: string, params: Record<string, string> = {}) => router.push({ pathname: '/event/[id]', params: { id, ...params } });

  return (
    <View>
      {holidayNow && (
        <Card style={{ marginTop: 16, backgroundColor: palette.mint.light }} onPress={() => router.push({ pathname: '/holiday/[id]', params: { id: holidayNow.id } })}>
          <Text style={{ fontWeight: '700', color: palette.mint.dark }}>🌴 {holidayNow.name} until {fmtDateShort(holidayNow.to)}</Text>
          <Sub style={{ marginTop: 2 }}>No school these days. More free time gets planned.</Sub>
        </Card>
      )}
      <Card style={{ marginTop: holidayNow ? 12 : 16, backgroundColor: p.light }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={font.h2}>Work shifts</Text>
          <Row gap={2}>
            <Pressable hitSlop={8} disabled={weekStart <= current} onPress={() => setWeekStart(addDays(weekStart, -7))} style={{ opacity: weekStart <= current ? 0.3 : 1 }}>
              <Ionicons name="chevron-back" size={20} color={p.dark} />
            </Pressable>
            <Text style={{ color: p.dark, fontWeight: '600', fontSize: 13 }}>
              {weekStart === current ? 'This week' : weekStart === addDays(current, 7) ? 'Next week' : fmtDateShort(weekStart)}
            </Text>
            <Pressable hitSlop={8} onPress={() => setWeekStart(addDays(weekStart, 7))}>
              <Ionicons name="chevron-forward" size={20} color={p.dark} />
            </Pressable>
          </Row>
        </Row>
        <Sub style={{ marginTop: 2 }}>
          {fmtDateShort(days[0])} – {fmtDateShort(days[6])} · tap a day to add a shift
        </Sub>
        <Row gap={5} style={{ marginTop: 12, alignItems: 'flex-start' }}>
          {days.map((d, i) => {
            const own = shifts.filter((s) => s.date === d).sort((a, b) => a.start - b.start);
            return (
              <View key={d} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.ink }}>{weekdayShort(i)[0]}</Text>
                {own.map((s) => (
                  <Pressable key={s.id} onPress={() => openEvent(s.id)} style={{ width: '100%', backgroundColor: palette[s.color ?? 'peach'].base, borderRadius: 10, paddingVertical: 7, alignItems: 'center' }}>
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.ink }}>{fmtTime(s.start).replace(':00', '')}</Text>
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: colors.ink }}>{fmtTime(s.end).replace(':00', '')}</Text>
                  </Pressable>
                ))}
                <Pressable
                  onPress={() => openEvent('new', { kind: 'shift', date: d })}
                  accessibilityLabel={`Add shift on ${weekdayShort(i)}`}
                  style={{ width: '100%', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.stone, borderRadius: 10, paddingVertical: 6, alignItems: 'center' }}
                >
                  <Ionicons name="add" size={14} color={colors.muted} />
                </Pressable>
              </View>
            );
          })}
        </Row>
        <Row gap={8} style={{ marginTop: 12 }}>
          <Button
            title="Copy last week"
            icon="copy-outline"
            kind="soft"
            style={{ backgroundColor: '#fff' }}
            color="peach"
            onPress={() => setCopied(copyShifts(weekStart))}
          />
          {copied !== null && <Sub>{copied === 0 ? 'Nothing to copy' : `${copied} copied`}</Sub>}
        </Row>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={font.h2}>Timetables</Text>
          <Sub>Repeat weekly</Sub>
        </Row>
        <View style={{ gap: 8, marginTop: 10 }}>
          {timetables.length === 0 && <Sub>E.g. your school timetable. Add a new version when it changes.</Sub>}
          {[...timetables]
            .sort((a, b) => (a.validFrom ?? '').localeCompare(b.validFrom ?? ''))
            .map((t) => (
              <Pressable
                key={t.id}
                onPress={() => router.push({ pathname: '/timetable/[id]', params: { id: t.id } })}
                style={{ backgroundColor: palette[t.color].light, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center' }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>{t.name}</Text>
                  <Sub style={{ fontSize: 12.5 }}>
                    {validity(t.validFrom, t.validTo)} · {t.entries.length} {t.entries.length === 1 ? 'block' : 'blocks'} per week
                  </Sub>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.muted} />
              </Pressable>
            ))}
          <Button title="Add timetable" icon="add" kind="soft" onPress={() => router.push({ pathname: '/timetable/[id]', params: { id: 'new' } })} />
        </View>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={font.h2}>Events</Text>
          <Sub>Next up</Sub>
        </Row>
        <View style={{ gap: 8, marginTop: 10 }}>
          {upcoming.length === 0 && <Sub>Appointments, birthdays, trips … once or repeating.</Sub>}
          {upcoming.slice(0, 12).map(({ e, next }) => (
            <Pressable
              key={e.id}
              onPress={() => openEvent(e.id, e.repeat ? { occ: next } : {})}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: palette[e.color ?? 'sky'].base }} />
              <Text numberOfLines={1} style={{ fontWeight: '600', color: colors.ink, flex: 1 }}>
                {e.title}
                {e.repeat ? ' ↻' : ''}
              </Text>
              <Sub>
                {weekdayShort(weekdayOf(next))}, {fmtDateShort(next)} · {e.allDay ? 'all day' : fmtTime(e.start)}
              </Sub>
            </Pressable>
          ))}
          <Button title="Add event" icon="add" kind="soft" onPress={() => openEvent('new', { kind: 'event', date: now.date })} />
        </View>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={font.h2}>Holidays & exceptions</Text>
        <Sub style={{ marginTop: 2 }}>Timetables are paused on these days.</Sub>
        <View style={{ gap: 8, marginTop: 10 }}>
          {holidays
            .filter((h) => h.to >= now.date)
            .map((h) => (
              <Pressable
                key={h.id}
                onPress={() => router.push({ pathname: '/holiday/[id]', params: { id: h.id } })}
                style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}
              >
                <Text style={{ fontWeight: '600', color: colors.ink }}>{h.name}</Text>
                <Text style={{ color: palette.sky.dark, fontWeight: '600' }}>
                  {h.from === h.to ? fmtDateShort(h.from) : `${fmtDateShort(h.from)} – ${fmtDateShort(h.to)}`}
                </Text>
              </Pressable>
            ))}
          <Button title="Add holidays" icon="add" kind="soft" onPress={() => router.push({ pathname: '/holiday/[id]', params: { id: 'new' } })} />
        </View>
      </Card>

      <Card style={{ marginTop: 12 }} onPress={() => router.push('/settings')}>
        <Row>
          <View style={{ flex: 1 }}>
            <Text style={font.h2}>Day & routines</Text>
            <SettingsLine />
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.stone} />
        </Row>
      </Card>
    </View>
  );
}

function SettingsLine() {
  const s = useStore((x) => x.settings);
  return (
    <Sub style={{ marginTop: 2 }}>
      Up at {fmtTime(s.wakeTime)} (early days {fmtTime(s.earlyWakeTime)}) · meals, way to school … · {Math.round(s.freeShare * 100)}% stays unplanned
    </Sub>
  );
}

function validity(from?: string, to?: string) {
  if (from && to) return `${fmtDateShort(from)} – ${fmtDateShort(to)}`;
  if (from) return `from ${fmtDateShort(from)}`;
  if (to) return `until ${fmtDateShort(to)}`;
  return 'always';
}

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Chip, FieldRow, FormHeader, Input, Label, Row, Screen, Stepper, Sub, TimeStepper } from '@/components/ui';
import { weekdayShort, type Weekday } from '@/planner/time';
import type { Routine } from '@/planner/types';
import { newId, useStore } from '@/store/store';

const ANCHORS: { value: Routine['anchor']; label: string; hint: string }[] = [
  { value: 'afterWake', label: 'After waking up', hint: 'On early days it follows your early session.' },
  { value: 'aroundTimetable', label: 'Before & after school', hint: 'Like the way to school and back.' },
  { value: 'afterTimetable', label: 'After school', hint: 'Like lunch. Only on school days.' },
  { value: 'fixed', label: 'At a fixed time', hint: 'Like dinner at 18:30.' },
  { value: 'beforeBed', label: 'Before wind-down', hint: 'Like getting things ready for tomorrow.' },
];

export default function RoutineForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useStore();
  const existing = state.routines.find((r) => r.id === id);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '');
  const [duration, setDuration] = useState(existing?.duration ?? 20);
  const [anchor, setAnchor] = useState<Routine['anchor']>(existing?.anchor ?? 'afterWake');
  const [time, setTime] = useState(existing?.time ?? 18 * 60 + 30);
  const [days, setDays] = useState<Weekday[]>(existing?.days ?? []);

  const save = () => {
    state.saveRoutine({ id: existing?.id ?? newId(), title: title.trim(), emoji: emoji.trim() || undefined, duration, anchor, time: anchor === 'fixed' ? time : undefined, days });
    router.back();
  };
  const toggleDay = (d: Weekday) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d]);

  return (
    <Screen padBottom={60}>
      <FormHeader title={existing ? 'Routine' : 'New routine'} onCancel={() => router.back()} onSave={save} canSave={title.trim().length > 0} />
      <Row gap={8}>
        <Input value={emoji} onChangeText={(t) => setEmoji(t.slice(0, 2))} placeholder="🙂" style={{ width: 58, textAlign: 'center' }} />
        <Input value={title} onChangeText={setTitle} placeholder="e.g. Breakfast" style={{ flex: 1 }} />
      </Row>
      <FieldRow label="Duration">
        <Stepper value={duration} onChange={setDuration} step={5} min={5} max={180} format={(v) => `${v} min`} />
      </FieldRow>

      <Label>When</Label>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {ANCHORS.map((a) => (
          <Chip key={a.value} label={a.label} selected={anchor === a.value} onPress={() => setAnchor(a.value)} />
        ))}
      </Row>
      <Sub style={{ marginTop: 6 }}>{ANCHORS.find((a) => a.value === anchor)?.hint}</Sub>
      {anchor === 'fixed' && (
        <FieldRow label="Time">
          <TimeStepper value={time} onChange={setTime} />
        </FieldRow>
      )}

      <Label>Days</Label>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        <Chip label="Every day" selected={days.length === 0} onPress={() => setDays([])} />
        {([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((d) => (
          <Chip key={d} label={weekdayShort(d)} selected={days.includes(d)} onPress={() => toggleDay(d)} />
        ))}
      </Row>

      {existing && (
        <Button
          title="Delete"
          kind="danger"
          icon="trash-outline"
          style={{ marginTop: 24 }}
          onPress={() => {
            state.deleteRoutine(existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}

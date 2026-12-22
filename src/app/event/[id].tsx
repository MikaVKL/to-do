import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, DateStepper, FieldRow, FormHeader, Input, Label, Screen, Segmented, Sub, TimeStepper } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import type { FixedEvent } from '@/planner/types';
import { newId, useStore } from '@/store/store';

export default function EventForm() {
  const params = useLocalSearchParams<{ id: string; kind?: string; date?: string }>();
  const now = useNow();
  const state = useStore();
  const existing = state.events.find((e) => e.id === params.id);
  const [kind, setKind] = useState<FixedEvent['kind']>(existing?.kind ?? (params.kind === 'shift' ? 'shift' : 'event'));
  const [title, setTitle] = useState(existing?.title ?? (kind === 'shift' ? 'Work' : ''));
  const [date, setDate] = useState(existing?.date ?? params.date ?? now.date);
  const [start, setStart] = useState(existing?.start ?? (kind === 'shift' ? 17 * 60 : 10 * 60));
  const [end, setEnd] = useState(existing?.end ?? (kind === 'shift' ? 21 * 60 : 11 * 60));

  const valid = end > start && (kind === 'shift' || title.trim().length > 0);
  const save = () => {
    state.saveEvent({ id: existing?.id ?? newId(), kind, title: title.trim() || 'Work', date, start, end });
    router.back();
  };

  return (
    <Screen padBottom={60}>
      <FormHeader title={existing ? 'Edit' : kind === 'shift' ? 'New shift' : 'New event'} onCancel={() => router.back()} onSave={save} canSave={valid} />
      <Segmented
        value={kind}
        onChange={(k) => {
          setKind(k);
          if (k === 'shift' && !title) setTitle('Work');
        }}
        options={[
          { value: 'shift', label: 'Work shift' },
          { value: 'event', label: 'Event' },
        ]}
      />
      <Input value={title} onChangeText={setTitle} placeholder={kind === 'shift' ? 'Work' : 'e.g. Dentist'} style={{ marginTop: 12 }} />
      <Label>When</Label>
      <FieldRow label="Day">
        <DateStepper value={date} onChange={setDate} />
      </FieldRow>
      <FieldRow label="Start">
        <TimeStepper value={start} onChange={setStart} />
      </FieldRow>
      <FieldRow label="End">
        <TimeStepper value={end} onChange={setEnd} />
      </FieldRow>
      {end <= start && <Sub style={{ marginTop: 6 }}>The end has to be after the start.</Sub>}
      {kind === 'shift' && <Sub style={{ marginTop: 10 }}>After a late shift, the planner won’t put an early-morning session on the next day.</Sub>}
      {existing && (
        <Button
          title="Delete"
          kind="danger"
          icon="trash-outline"
          style={{ marginTop: 20 }}
          onPress={() => {
            state.deleteEvent(existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}

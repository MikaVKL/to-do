import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, DateStepper, FieldRow, FormHeader, Input, Label, Screen, Sub } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { addDays } from '@/planner/time';
import { newId, useStore } from '@/store/store';

export default function HolidayForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const state = useStore();
  const existing = state.holidays.find((h) => h.id === id);
  const [name, setName] = useState(existing?.name ?? 'Holidays');
  const [from, setFrom] = useState(existing?.from ?? now.date);
  const [to, setTo] = useState(existing?.to ?? addDays(now.date, 13));

  const save = () => {
    state.saveHoliday({ id: existing?.id ?? newId(), name: name.trim() || 'Holidays', from, to: to < from ? from : to });
    router.back();
  };

  return (
    <Screen padBottom={60}>
      <FormHeader title={existing ? 'Edit holidays' : 'Holidays & exceptions'} onCancel={() => router.back()} onSave={save} />
      <Input value={name} onChangeText={setName} placeholder="e.g. Winter break" style={{ marginTop: 12 }} />
      <Label>Dates</Label>
      <FieldRow label="First day">
        <DateStepper value={from} onChange={setFrom} />
      </FieldRow>
      <FieldRow label="Last day">
        <DateStepper value={to} onChange={setTo} min={from} />
      </FieldRow>
      <Sub style={{ marginTop: 10 }}>All timetables are paused on these days, so the time is free for your goals. Shifts and events still count.</Sub>
      {existing && (
        <Button
          title="Delete"
          kind="danger"
          icon="trash-outline"
          style={{ marginTop: 20 }}
          onPress={() => {
            state.deleteHoliday(existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}

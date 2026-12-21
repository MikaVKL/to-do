import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { Button, Card, Chip, ColorPicker, DateStepper, FieldRow, FormHeader, Input, Label, Row, Screen, Sub, TimeStepper } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { addDays, fmtTime, weekdayLong, weekdayShort, type Weekday } from '@/planner/time';
import type { ColorKey, TimetableEntry } from '@/planner/types';
import { newId, useStore } from '@/store/store';
import { colors, font, palette } from '@/theme/theme';

const COLORS: ColorKey[] = ['stone', 'sand', 'sky', 'sage', 'lavender', 'mint', 'rose'];

export default function TimetableForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const state = useStore();
  const existing = state.timetables.find((t) => t.id === id);
  const [name, setName] = useState(existing?.name ?? 'School');
  const [color, setColor] = useState<ColorKey>(existing?.color ?? 'stone');
  const [validFrom, setValidFrom] = useState(existing?.validFrom);
  const [validTo, setValidTo] = useState(existing?.validTo);
  const [entries, setEntries] = useState<TimetableEntry[]>(existing?.entries ?? []);

  // new block
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<Weekday[]>([0, 1, 2, 3, 4]);
  const [start, setStart] = useState(8 * 60);
  const [end, setEnd] = useState(15 * 60);

  const addBlocks = () => {
    const t = title.trim() || name.trim() || 'Block';
    setEntries([...entries, ...days.map((d) => ({ id: newId(), title: t, weekday: d, start, end: Math.max(end, start + 15) }))]);
    setTitle('');
  };

  const save = () => {
    state.saveTimetable({ id: existing?.id ?? newId(), name: name.trim() || 'Timetable', color, validFrom, validTo, entries });
    router.back();
  };

  const byDay = ([0, 1, 2, 3, 4, 5, 6] as Weekday[])
    .map((d) => ({ d, items: entries.filter((e) => e.weekday === d).sort((a, b) => a.start - b.start) }))
    .filter((x) => x.items.length);

  return (
    <Screen padBottom={60}>
      <FormHeader title={existing ? 'Edit timetable' : 'New timetable'} onCancel={() => router.back()} onSave={save} canSave={entries.length > 0} />
      <Input value={name} onChangeText={setName} placeholder="e.g. School" style={{ marginTop: 12 }} />
      <View style={{ marginTop: 12 }}>
        <ColorPicker value={color} onChange={setColor} options={COLORS} />
      </View>

      <Label>Valid</Label>
      <FieldRow label="From a date">
        {validFrom ? (
          <DateStepper value={validFrom} onChange={setValidFrom} />
        ) : (
          <Switch value={false} onValueChange={() => setValidFrom(now.date)} trackColor={{ true: palette.sage.base, false: colors.stone }} />
        )}
      </FieldRow>
      {validFrom && <Clear onPress={() => setValidFrom(undefined)} />}
      <FieldRow label="Until a date" hint="E.g. the end of the semester. Add a new timetable for the next one.">
        {validTo ? (
          <DateStepper value={validTo} onChange={setValidTo} />
        ) : (
          <Switch value={false} onValueChange={() => setValidTo(addDays(validFrom ?? now.date, 90))} trackColor={{ true: palette.sage.base, false: colors.stone }} />
        )}
      </FieldRow>
      {validTo && <Clear onPress={() => setValidTo(undefined)} />}

      <Label>Weekly blocks</Label>
      {byDay.length === 0 && <Sub>No blocks yet. Add your first one below, e.g. school Mon–Fri 08:00–15:15.</Sub>}
      {byDay.map(({ d, items }) => (
        <Card key={d} style={{ marginTop: 8, paddingVertical: 12 }}>
          <Text style={[font.h2, { fontSize: 15 }]}>{weekdayLong(d)}</Text>
          {items.map((e) => (
            <Row key={e.id} style={{ justifyContent: 'space-between', marginTop: 6 }}>
              <Text style={{ color: colors.ink }}>
                {fmtTime(e.start)}–{fmtTime(e.end)} · {e.title}
              </Text>
              <Pressable hitSlop={10} onPress={() => setEntries(entries.filter((x) => x.id !== e.id))} accessibilityLabel="Remove block">
                <Ionicons name="close-circle" size={20} color={colors.stone} />
              </Pressable>
            </Row>
          ))}
        </Card>
      ))}

      <Card style={{ marginTop: 14, backgroundColor: palette[color].light }}>
        <Text style={font.h2}>Add block</Text>
        <Input value={title} onChangeText={setTitle} placeholder={`Title (default: ${name || 'School'})`} style={{ marginTop: 10, fontSize: 15, padding: 12 }} />
        <Row gap={6} style={{ marginTop: 10 }}>
          {([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((d) => (
            <Chip
              key={d}
              label={weekdayShort(d)[0]}
              selected={days.includes(d)}
              onPress={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}
              style={{ flex: 1, paddingHorizontal: 0 }}
            />
          ))}
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 12 }}>
          <Sub>Start</Sub>
          <TimeStepper value={start} onChange={setStart} />
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
          <Sub>End</Sub>
          <TimeStepper value={end} onChange={setEnd} />
        </Row>
        <Button title={`Add to ${days.length} ${days.length === 1 ? 'day' : 'days'}`} icon="add" style={{ marginTop: 12 }} disabled={!days.length || end <= start} onPress={addBlocks} />
      </Card>

      {existing && (
        <Button
          title="Delete timetable"
          kind="danger"
          icon="trash-outline"
          style={{ marginTop: 20 }}
          onPress={() => {
            state.deleteTimetable(existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}

function Clear({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
      <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>Remove date</Text>
    </Pressable>
  );
}

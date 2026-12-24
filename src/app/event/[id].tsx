import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  ColorPicker,
  DateStepper,
  FieldRow,
  FormHeader,
  Input,
  Label,
  Row,
  Screen,
  Segmented,
  Sub,
  TimeStepper,
} from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { REPEAT_LABEL } from '@/planner/events';
import { DEFAULT_EVENT_COLOR } from '@/planner/planner';
import { addDays, diffDays, fmtDateShort, fmtTime } from '@/planner/time';
import type { ColorKey, FixedEvent, RepeatFreq } from '@/planner/types';
import { newId, useStore } from '@/store/store';
import { ALL_COLORS, colors, palette } from '@/theme/theme';

const FREQS: (RepeatFreq | 'none')[] = ['none', 'daily', 'weekly', 'biweekly', 'monthly', 'yearly'];
const FREQ_CHIP: Record<RepeatFreq | 'none', string> = {
  none: 'Never',
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: '2 weeks',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export default function EventForm() {
  const params = useLocalSearchParams<{ id: string; kind?: string; date?: string; start?: string; occ?: string; allDay?: string }>();
  const now = useNow();
  const state = useStore();
  const existing = state.events.find((e) => e.id === params.id);
  const series = !!existing?.repeat && !!params.occ;
  const [scope, setScope] = useState<'one' | 'all'>('one');

  const initialKind: FixedEvent['kind'] = existing?.kind ?? (params.kind === 'shift' ? 'shift' : 'event');
  const startParam = params.start ? Number(params.start) : undefined;
  const defStart = startParam ?? (initialKind === 'shift' ? 17 * 60 : 10 * 60);
  const firstDate = existing ? (series ? params.occ! : existing.date) : params.date ?? now.date;
  const length = existing?.endDate ? diffDays(existing.date, existing.endDate) : 0;

  const [kind, setKind] = useState(initialKind);
  const [title, setTitle] = useState(existing?.title ?? (initialKind === 'shift' ? 'Work' : ''));
  const [abbr, setAbbr] = useState(existing?.abbr ?? '');
  const [allDay, setAllDay] = useState(existing?.allDay ?? params.allDay === '1');
  const [blocksTime, setBlocksTime] = useState(existing?.blocksTime ?? false);
  const [date, setDate] = useState(firstDate);
  const [endDate, setEndDate] = useState(addDays(firstDate, length));
  const [start, setStart] = useState(existing?.start ?? defStart);
  const [end, setEnd] = useState(existing?.end ?? Math.min(defStart + (initialKind === 'shift' ? 240 : 60), 24 * 60 - 5));
  const [freq, setFreq] = useState<RepeatFreq | 'none'>(existing?.repeat?.freq ?? 'none');
  const [until, setUntil] = useState(existing?.repeat?.until);
  const [color, setColor] = useState<ColorKey>(existing?.color ?? DEFAULT_EVENT_COLOR[initialKind]);
  const [location, setLocation] = useState(existing?.location ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const changeScope = (s: 'one' | 'all') => {
    setScope(s);
    const d = s === 'one' ? params.occ! : existing!.date;
    setDate(d);
    setEndDate(addDays(d, length));
  };
  const changeDate = (d: string) => {
    setEndDate(addDays(d, Math.max(0, diffDays(date, endDate))));
    setDate(d);
  };

  const overnight = !allDay && endDate === date && end <= start;
  const valid = (kind === 'shift' || title.trim().length > 0) && endDate >= date && (allDay || endDate > date || end !== start);

  const build = (): FixedEvent => ({
    id: existing?.id ?? newId(),
    kind,
    title: title.trim() || (kind === 'shift' ? 'Work' : 'Event'),
    abbr: abbr.trim() || undefined,
    date,
    endDate: endDate > date ? endDate : undefined,
    start: allDay ? 0 : start,
    end: allDay ? 0 : end,
    allDay: allDay || undefined,
    blocksTime: allDay ? blocksTime : undefined,
    color,
    location: location.trim() || undefined,
    notes: notes.trim() || undefined,
    repeat: freq === 'none' ? undefined : { freq, until: until && until >= date ? until : undefined },
    exceptions: existing?.exceptions,
  });

  const save = () => {
    if (series && scope === 'one') state.saveOccurrence(existing!.id, params.occ!, build());
    else state.saveEvent(build());
    router.back();
  };

  const heading = existing ? 'Edit' : kind === 'shift' ? 'New shift' : 'New event';

  return (
    <Screen padBottom={60}>
      <FormHeader title={heading} onCancel={() => router.back()} onSave={save} canSave={valid} />
      {series && (
        <View style={{ marginBottom: 12 }}>
          <Segmented
            value={scope}
            onChange={changeScope}
            options={[
              { value: 'one', label: `Only ${fmtDateShort(params.occ!)}` },
              { value: 'all', label: 'All in series' },
            ]}
          />
        </View>
      )}
      {kind !== 'busy' && (
        <Segmented
          value={kind}
          onChange={(k) => {
            setKind(k);
            if (k === 'shift' && !title) setTitle('Work');
            if (!existing?.color) setColor(DEFAULT_EVENT_COLOR[k]);
          }}
          options={[
            { value: 'event', label: 'Event' },
            { value: 'shift', label: 'Work shift' },
          ]}
        />
      )}
      <Row gap={8} style={{ marginTop: 12 }}>
        <Input value={title} onChangeText={setTitle} placeholder={kind === 'shift' ? 'Work' : 'e.g. Lena’s birthday'} style={{ flex: 1, minWidth: 0 }} />
        <Input
          value={abbr}
          onChangeText={(t) => setAbbr(t.toUpperCase().slice(0, 4))}
          placeholder="ABBR"
          autoCapitalize="characters"
          style={{ width: 82, textAlign: 'center' }}
        />
      </Row>

      <Label>When</Label>
      <FieldRow label="All day" hint="Birthdays, holidays, trips">
        <Switch value={allDay} onValueChange={setAllDay} trackColor={{ true: palette.sage.base, false: colors.stone }} thumbColor="#fff" />
      </FieldRow>
      {allDay && (
        <FieldRow label="Blocks the whole day" hint={blocksTime ? 'Nothing gets planned that day' : 'Shown on top, plans go on as usual'}>
          <Switch value={blocksTime} onValueChange={setBlocksTime} trackColor={{ true: palette.sage.base, false: colors.stone }} thumbColor="#fff" />
        </FieldRow>
      )}
      <Card style={{ marginTop: 8, gap: 12 }}>
        {(['Starts', 'Ends'] as const).map((label) => {
          const isStart = label === 'Starts';
          return (
            <View key={label} style={{ gap: 8 }}>
              <Text style={{ fontWeight: '600', fontSize: 15, color: colors.ink }}>{label}</Text>
              <Row gap={8} style={{ flexWrap: 'wrap' }}>
                <DateStepper value={isStart ? date : endDate} onChange={isStart ? changeDate : setEndDate} min={isStart ? undefined : date} />
                {!allDay && <TimeStepper value={isStart ? start : end} onChange={isStart ? setStart : setEnd} />}
              </Row>
            </View>
          );
        })}
      </Card>
      {overnight && <Sub style={{ marginTop: 6 }}>Ends the next day at {fmtTime(end)}.</Sub>}

      <Label>Repeat</Label>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {FREQS.map((f) => (
          <Chip key={f} label={FREQ_CHIP[f]} selected={freq === f} onPress={() => setFreq(f)} />
        ))}
      </Row>
      {freq !== 'none' && (
        <FieldRow label="Until" hint={until ? undefined : `${REPEAT_LABEL[freq]}, no end`}>
          {until ? (
            <Row gap={8}>
              <DateStepper value={until} onChange={setUntil} min={date} />
              <Chip label="✕" onPress={() => setUntil(undefined)} />
            </Row>
          ) : (
            <Chip label="Set end" onPress={() => setUntil(addDays(date, 90))} />
          )}
        </FieldRow>
      )}

      <Label>Color</Label>
      <ColorPicker value={color} onChange={setColor} options={ALL_COLORS} />

      <Label>Details</Label>
      <Input value={location} onChangeText={setLocation} placeholder="Location" />
      <Input value={notes} onChangeText={setNotes} placeholder="Notes" multiline style={{ marginTop: 8, minHeight: 80, textAlignVertical: 'top' }} />

      {kind === 'shift' && <Sub style={{ marginTop: 10 }}>After a late shift, the planner won’t put an early-morning session on the next day.</Sub>}

      {existing && (
        <View style={{ marginTop: 20, gap: 8 }}>
          {series && (
            <Button
              title={`Delete only ${fmtDateShort(params.occ!)}`}
              kind="danger"
              icon="trash-outline"
              onPress={() => {
                state.deleteOccurrence(existing.id, params.occ!);
                router.back();
              }}
            />
          )}
          <Button
            title={existing.repeat ? 'Delete all in series' : 'Delete'}
            kind={series ? 'ghost' : 'danger'}
            icon="trash-outline"
            onPress={() => {
              state.deleteEvent(existing.id);
              router.back();
            }}
          />
        </View>
      )}
    </Screen>
  );
}

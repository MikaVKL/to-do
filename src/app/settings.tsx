import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Chip, FieldRow, FormHeader, Label, Row, Screen, Stepper, Sub, TimeStepper } from '@/components/ui';
import { ROUTINE_PRESETS, routineWhen } from '@/planner/routines';
import type { Settings } from '@/planner/types';
import { newId, useStore } from '@/store/store';
import { colors } from '@/theme/theme';

export default function SettingsScreen() {
  const current = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const routines = useStore((st) => st.routines);
  const saveRoutine = useStore((st) => st.saveRoutine);
  const [s, setS] = useState<Settings>(current);
  const openRoutine = (id: string) => router.push({ pathname: '/routine/[id]', params: { id } });
  const missingPresets = ROUTINE_PRESETS.filter((p) => !routines.some((r) => r.title === p.title));
  const set = <K extends keyof Settings>(k: K) => (v: Settings[K]) => setS({ ...s, [k]: v });

  return (
    <Screen padBottom={60}>
      <FormHeader
        title="Day & routines"
        onCancel={() => router.back()}
        onSave={() => {
          updateSettings(s);
          router.back();
        }}
      />

      <Label>Normal days</Label>
      <FieldRow label="Wake up">
        <TimeStepper value={s.wakeTime} onChange={set('wakeTime')} />
      </FieldRow>
      <FieldRow label="Bedtime">
        <TimeStepper value={s.bedTime} onChange={set('bedTime')} />
      </FieldRow>

      <Label>Early days</Label>
      <Sub>Days with an early-morning goal, e.g. the gym before school.</Sub>
      <FieldRow label="Wake up">
        <TimeStepper value={s.earlyWakeTime} onChange={set('earlyWakeTime')} />
      </FieldRow>
      <FieldRow label="Bedtime the evening before">
        <TimeStepper value={s.earlyBedTime} onChange={set('earlyBedTime')} />
      </FieldRow>

      <Label>Routines</Label>
      <Sub>Shown in your day as thin blocks. Nothing gets planned on top of them. Saved right away.</Sub>
      <Card style={{ marginTop: 8, gap: 14 }}>
        {routines.map((r) => (
          <Row key={r.id} style={{ justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1 }}>
              <Text onPress={() => openRoutine(r.id)} style={{ fontWeight: '700', fontSize: 15, color: colors.ink }}>
                {r.emoji ? `${r.emoji} ` : ''}
                {r.title}
              </Text>
              <Sub style={{ fontSize: 12.5 }}>{routineWhen(r)}</Sub>
            </View>
            <Row gap={10}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{r.duration} min</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} onPress={() => openRoutine(r.id)} />
            </Row>
          </Row>
        ))}
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {missingPresets.map((p) => (
            <Chip key={p.title} label={`+ ${p.emoji} ${p.title}`} onPress={() => saveRoutine({ ...p, id: newId() })} />
          ))}
          <Chip label="+ Own routine" onPress={() => openRoutine('new')} />
        </Row>
      </Card>

      <Label>Around the day</Label>
      <FieldRow label="Get ready" hint="After waking up, before anything else.">
        <Stepper value={s.morningRoutine} onChange={set('morningRoutine')} step={5} min={0} max={120} format={(v) => `${v} min`} />
      </FieldRow>
      <FieldRow label="Wind down" hint="Nothing planned this long before bed.">
        <Stepper value={s.windDown} onChange={set('windDown')} step={5} min={0} max={120} format={(v) => `${v} min`} />
      </FieldRow>
      <FieldRow label="Buffer" hint="Gap around school, work and sessions (not routines).">
        <Stepper value={s.buffer} onChange={set('buffer')} step={5} min={0} max={60} format={(v) => `${v} min`} />
      </FieldRow>

      <Label>Keep it realistic</Label>
      <FieldRow label="Free time that stays unplanned" hint="Not everything has to be scheduled.">
        <Stepper
          value={Math.round(s.freeShare * 100)}
          onChange={(v) => set('freeShare')(v / 100)}
          step={5}
          min={0}
          max={80}
          format={(v) => `${v}%`}
        />
      </FieldRow>
      <FieldRow label="Max interests per day" hint="Duties like studying don't count here.">
        <Stepper value={s.dailyCap} onChange={set('dailyCap')} step={15} min={15} max={600} format={(v) => `${Math.floor(v / 60)}h ${v % 60 ? `${v % 60}m` : ''}`.trim()} />
      </FieldRow>

      <Sub style={{ marginTop: 20 }}>
        Defaults: up at 7:00 (early days 5:00), bed at 23:00 (21:00 before early days), 30% free time.
      </Sub>
    </Screen>
  );
}

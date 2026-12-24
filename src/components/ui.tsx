import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { addDays, fmtDateShort, fmtTime, parseDate, toDateStr, weekdayOf, weekdayShort, type Minutes } from '@/planner/time';
import type { ColorKey } from '@/planner/types';
import { colors, font, palette, radius, shadow } from '@/theme/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, scroll = true, padBottom = 120 }: { children: ReactNode; scroll?: boolean; padBottom?: number }) {
  const insets = useSafeAreaInsets();
  const style = { paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: padBottom };
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: colors.bg }, style]}>{children}</View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={style} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ children, style, gap = 12 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={font.title}>{children}</Text>;
}

export function Sub({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[font.sub, style]}>{children}</Text>;
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={[font.label, { marginTop: 22, marginBottom: 8 }]}>{children}</Text>;
}

export function Dot({ color, size = 10 }: { color: ColorKey; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: palette[color].base }} />;
}

type ButtonKind = 'primary' | 'soft' | 'ghost' | 'danger';
export function Button({
  title,
  onPress,
  kind = 'primary',
  color,
  icon,
  style,
  disabled,
}: {
  title: string;
  onPress: () => void;
  kind?: ButtonKind;
  color?: ColorKey;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const p = color ? palette[color] : null;
  const bg = { primary: p?.dark ?? colors.ink, soft: p?.light ?? colors.stoneLight, ghost: 'transparent', danger: '#FBE5DF' }[kind];
  const fg = { primary: '#fff', soft: p?.dark ?? colors.ink, ghost: colors.muted, danger: colors.danger }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, style]}
    >
      {icon && <Ionicons name={icon} size={16} color={fg} />}
      <Text style={{ color: fg, fontWeight: '600', fontSize: 14 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, style }: { label: string; selected?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSel, style]}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: selected ? '#fff' : colors.ink, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = Infinity,
  format = String,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  format?: (v: number) => string;
}) {
  return (
    <Row gap={10}>
      <Pressable style={styles.stepBtn} onPress={() => onChange(Math.max(min, value - step))} hitSlop={6}>
        <Ionicons name="remove" size={16} color={colors.ink} />
      </Pressable>
      <Text style={{ fontSize: 17, fontWeight: '700', minWidth: 54, textAlign: 'center', color: colors.ink }}>{format(value)}</Text>
      <Pressable style={styles.stepBtn} onPress={() => onChange(Math.min(max, value + step))} hitSlop={6}>
        <Ionicons name="add" size={16} color={colors.ink} />
      </Pressable>
    </Row>
  );
}

/**
 * Time to the minute. Android opens the system clock (dial or keyboard);
 * elsewhere (web preview) it falls back to a 5-minute stepper.
 */
export function TimeStepper({ value, onChange, step = 5 }: { value: Minutes; onChange: (v: Minutes) => void; step?: number }) {
  if (Platform.OS !== 'android') {
    return <Stepper value={value} onChange={onChange} step={step} min={0} max={24 * 60 - step} format={fmtTime} />;
  }
  const open = () => {
    const d = new Date();
    d.setHours(Math.floor(value / 60), value % 60, 0, 0);
    DateTimePickerAndroid.open({
      value: d,
      mode: 'time',
      is24Hour: true,
      design: 'material',
      onChange: (e, picked) => {
        if (e.type === 'set' && picked) onChange(picked.getHours() * 60 + picked.getMinutes());
      },
    });
  };
  return (
    <Pressable onPress={open} style={styles.pickBtn} hitSlop={6}>
      <Ionicons name="time-outline" size={15} color={colors.muted} />
      <Text style={styles.pickText}>{fmtTime(value)}</Text>
    </Pressable>
  );
}

/** A labelled row inside a card: "Label ........ control". */
export function FieldRow({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <Card style={{ marginTop: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontWeight: '600', fontSize: 15, color: colors.ink }}>{label}</Text>
          {hint ? <Sub style={{ fontSize: 12.5, marginTop: 2 }}>{hint}</Sub> : null}
        </View>
        {children}
      </Row>
    </Card>
  );
}

export function Input(props: ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, props.style]} />;
}

export function ColorPicker({ value, onChange, options }: { value: ColorKey; onChange: (c: ColorKey) => void; options: ColorKey[] }) {
  return (
    <Row gap={10} style={{ flexWrap: 'wrap' }}>
      {options.map((c) => (
        <Pressable
          key={c}
          onPress={() => onChange(c)}
          accessibilityLabel={palette[c].name}
          style={{
            width: 32,
            height: 32,
            borderRadius: 11,
            backgroundColor: palette[c].base,
            borderWidth: value === c ? 3 : 0,
            borderColor: colors.ink,
          }}
        />
      ))}
    </Row>
  );
}

export function Bar({ value, color, height = 8 }: { value: number; color: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: 99, backgroundColor: colors.stoneLight, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(3, Math.min(100, value * 100))}%`, height: '100%', borderRadius: 99, backgroundColor: color }} />
    </View>
  );
}

export function Ring({ value, size = 62, stroke = 8, color = palette.sage.base, children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.stoneLight} strokeWidth={stroke} fill="none" />
        {v > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c * v} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <Row gap={4} style={styles.segment}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segItem, value === o.value && styles.segItemOn]}>
          <Text style={{ fontWeight: '600', fontSize: 14, color: value === o.value ? colors.ink : colors.muted }}>{o.label}</Text>
        </Pressable>
      ))}
    </Row>
  );
}

/** Header for modal forms: Cancel · Title · Save */
export function FormHeader({ title, onCancel, onSave, saveLabel = 'Save', canSave = true }: { title: string; onCancel: () => void; onSave?: () => void; saveLabel?: string; canSave?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
      <Pressable onPress={onCancel} hitSlop={10}>
        <Text style={{ color: colors.muted, fontWeight: '600', fontSize: 15 }}>Cancel</Text>
      </Pressable>
      <Text style={{ fontWeight: '700', fontSize: 16, color: colors.ink }}>{title}</Text>
      {onSave ? (
        <Pressable onPress={onSave} disabled={!canSave} hitSlop={10}>
          <Text style={{ color: canSave ? palette.sage.dark : colors.stone, fontWeight: '700', fontSize: 15 }}>{saveLabel}</Text>
        </Pressable>
      ) : (
        <View style={{ width: 50 }} />
      )}
    </Row>
  );
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
      <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: palette.sage.light, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={24} color={palette.sage.dark} />
      </View>
      <Text style={[font.h2, { marginTop: 4 }]}>{title}</Text>
      <Sub style={{ textAlign: 'center', lineHeight: 20 }}>{text}</Sub>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, ...shadow },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  chip: { borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#fff', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 12 },
  chipSel: { backgroundColor: colors.ink, borderColor: colors.ink },
  pickBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 34, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#fff' },
  pickText: { fontSize: 15, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  stepBtn: { width: 34, height: 30, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  input: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, fontSize: 18, fontWeight: '600', color: colors.ink, ...shadow },
  segment: { backgroundColor: colors.stoneLight, borderRadius: 14, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  segItemOn: { backgroundColor: '#fff' },
});

export function DateStepper({ value, onChange, min }: { value: string; onChange: (v: string) => void; min?: string }) {
  return (
    <Row gap={10}>
      <Pressable style={styles.stepBtn} disabled={!!min && value <= min} onPress={() => onChange(addDays(value, -1))} hitSlop={6}>
        <Ionicons name="chevron-back" size={16} color={colors.ink} />
      </Pressable>
      <Pressable onPress={() => openDatePicker(value, onChange, min)} disabled={Platform.OS !== 'android'}>
        <Text style={{ fontSize: 15, fontWeight: '700', minWidth: 92, textAlign: 'center', color: colors.ink }}>
          {weekdayShort(weekdayOf(value))}, {fmtDateShort(value)}
        </Text>
      </Pressable>
      <Pressable style={styles.stepBtn} onPress={() => onChange(addDays(value, 1))} hitSlop={6}>
        <Ionicons name="chevron-forward" size={16} color={colors.ink} />
      </Pressable>
    </Row>
  );
}

/** Android: opens the system calendar to pick a date. */
export function openDatePicker(value: string, onChange: (v: string) => void, min?: string) {
  if (Platform.OS !== 'android') return;
  DateTimePickerAndroid.open({
    value: parseDate(value),
    mode: 'date',
    design: 'material',
    firstDayOfWeek: 1,
    minimumDate: min ? parseDate(min) : undefined,
    onChange: (e, picked) => {
      if (e.type === 'set' && picked) onChange(toDateStr(picked));
    },
  });
}

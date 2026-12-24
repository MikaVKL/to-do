import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View, type GestureResponderEvent } from 'react-native';
import { layoutColumns, type DayView, type Now } from '@/planner/planner';
import { addDays, dayOfMonth, fmtDuration, fmtTime, weekdayOf, type DateStr, type Minutes } from '@/planner/time';
import type { AllDayItem, ColorKey, FixedBlock, Goal, Session } from '@/planner/types';
import { useStore } from '@/store/store';
import { colors, NOW_COLOR, palette } from '@/theme/theme';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

type Item = { kind: 'block'; block: FixedBlock } | { kind: 'session'; session: Session };

export function openBlock(b: FixedBlock) {
  if (b.source === 'timetable') router.push({ pathname: '/timetable/[id]', params: { id: b.refId } });
  else if (b.source === 'routine') {
    if (b.refId === 'morning' || b.refId === 'winddown') router.push('/settings');
    else router.push({ pathname: '/routine/[id]', params: { id: b.refId } });
  } else
    router.push({
      pathname: '/event/[id]',
      params: { id: b.refId, occ: b.occurrence ?? '' },
    });
}

export function openAllDay(a: AllDayItem) {
  if (a.kind === 'holiday') router.push({ pathname: '/holiday/[id]', params: { id: a.refId } });
  else
    router.push({
      pathname: '/event/[id]',
      params: { id: a.refId, occ: a.occurrence ?? '' },
    });
}

export const openSession = (s: Session) => router.push({ pathname: '/session/[id]', params: { id: s.id } });

export function newEventAt(date: DateStr, start: Minutes) {
  router.push({
    pathname: '/event/[id]',
    params: { id: 'new', date, start: String(start) },
  });
}

const isOver = (date: DateStr, end: Minutes, now: Now) => date < now.date || (date === now.date && end <= now.minutes);

/** Upcoming = filled; past = light, faded, with an outline; done sessions get a tick. */
function look(color: ColorKey, past: boolean) {
  const p = palette[color];
  return past
    ? {
        backgroundColor: p.light,
        borderColor: p.base,
        borderWidth: 1.5,
        text: p.dark,
        opacity: 0.8,
      }
    : {
        backgroundColor: p.base,
        borderColor: p.base,
        borderWidth: 0,
        text: colors.ink,
        opacity: 1,
      };
}

function hourRange(views: DayView[]): [number, number] {
  let lo = Math.min(...views.map((v) => v.wake));
  let hi = Math.max(...views.map((v) => v.bed));
  for (const v of views) {
    for (const b of v.blocks)
      if (b.source !== 'routine' && !b.allDay && b.end > b.start) {
        lo = Math.min(lo, b.start);
        hi = Math.max(hi, b.end);
      }
    for (const s of v.sessions) {
      lo = Math.min(lo, s.start);
      hi = Math.max(hi, s.start + s.duration);
    }
  }
  return [Math.max(0, Math.floor(lo / 60)), Math.min(24, Math.ceil(hi / 60))];
}

function itemsOf(v: DayView) {
  const items = [
    ...v.blocks
      .filter((b) => b.source !== 'routine' && !b.allDay)
      .map((b) => ({
        item: { kind: 'block', block: b } as Item,
        start: b.start,
        end: b.end,
      })),
    ...v.sessions.map((s) => ({
      item: { kind: 'session', session: s } as Item,
      start: s.start,
      end: s.start + s.duration,
    })),
  ];
  return layoutColumns(items);
}

function minuteAt(e: GestureResponderEvent, h0: number, ph: number) {
  const m = h0 * 60 + (e.nativeEvent.locationY / ph) * 60;
  return Math.max(0, Math.min(24 * 60 - 60, Math.floor(m / 15) * 15));
}

function NowLine({ top, left, width, dot = true }: { top: number; left: number; width: number; dot?: boolean }) {
  return (
    <>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left,
          width,
          top: top - 1,
          height: 2.5,
          borderRadius: 2,
          backgroundColor: NOW_COLOR,
        }}
      />
      {dot && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: left - 4,
            top: top - 4,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: NOW_COLOR,
          }}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Week
// ---------------------------------------------------------------------------

const GUTTER = 24;

export function WeekCalendar({
  views,
  now,
  goals,
  selected,
  onSelectDay,
}: {
  views: DayView[];
  now: Now;
  goals: Map<string, Goal>;
  selected?: DateStr;
  onSelectDay?: (d: DateStr) => void;
}) {
  const [width, setWidth] = useState(0);
  const [h0, h1] = hourRange(views);
  const ph = 30;
  const allDayRows = Math.min(2, Math.max(0, ...views.map((v) => v.allDay.length)));
  const head = 22 + allDayRows * 19;
  const colW = width ? (width - GUTTER) / 7 : 0;
  const gridH = (h1 - h0) * ph;
  const y = (m: Minutes) => ((m - h0 * 60) / 60) * ph;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: head + gridH + 8 }}>
      {colW > 0 && (
        <>
          {/* day headers and all-day items */}
          {views.map((v, i) => {
            const isToday = v.date === now.date;
            const isSel = v.date === selected;
            return (
              <View
                key={v.date}
                style={{
                  position: 'absolute',
                  left: GUTTER + i * colW,
                  width: colW,
                  top: 0,
                }}
              >
                <Pressable onPress={() => onSelectDay?.(v.date)} hitSlop={4} style={{ alignItems: 'center' }}>
                  <View
                    style={{
                      paddingHorizontal: 5,
                      paddingVertical: 2,
                      borderRadius: 8,
                      backgroundColor: isToday ? colors.ink : isSel ? colors.stoneLight : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '700',
                        color: isToday ? '#fff' : colors.muted,
                      }}
                    >
                      {'MTWTFSS'[weekdayOf(v.date)]} {dayOfMonth(v.date)}
                    </Text>
                  </View>
                </Pressable>
                {v.allDay.slice(0, allDayRows).map((a, k) => {
                  const more = k === allDayRows - 1 && v.allDay.length > allDayRows;
                  return (
                    <Pressable
                      key={a.id}
                      onPress={() => (more ? onSelectDay?.(v.date) : openAllDay(a))}
                      style={{
                        marginTop: 2,
                        marginHorizontal: 1,
                        height: 17,
                        borderRadius: 6,
                        paddingHorizontal: 3,
                        justifyContent: 'center',
                        backgroundColor: palette[a.color].light,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 9,
                          fontWeight: '700',
                          color: palette[a.color].dark,
                        }}
                      >
                        {more ? `+${v.allDay.length - allDayRows + 1}` : a.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}

          <View
            style={{
              position: 'absolute',
              top: head,
              left: 0,
              right: 0,
              height: gridH,
            }}
          >
            {/* hour lines */}
            {Array.from({ length: h1 - h0 + 1 }, (_, k) => h0 + k)
              .filter((hh) => hh % 2 === 0)
              .map((hh) => (
                <View
                  key={hh}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: (hh - h0) * ph,
                  }}
                >
                  <Text
                    style={{
                      position: 'absolute',
                      width: GUTTER - 5,
                      top: -6,
                      fontSize: 9,
                      color: colors.muted,
                      textAlign: 'right',
                    }}
                  >
                    {hh}
                  </Text>
                  <View
                    style={{
                      marginLeft: GUTTER,
                      height: 1,
                      backgroundColor: '#F1EDE6',
                    }}
                  />
                </View>
              ))}

            {views.map((v, i) => {
              const left = GUTTER + i * colW;
              return (
                <View
                  key={v.date}
                  style={{
                    position: 'absolute',
                    left,
                    width: colW,
                    top: 0,
                    height: gridH,
                  }}
                >
                  {/* tap empty space to add an event */}
                  <Pressable style={{ position: 'absolute', inset: 0 }} onPress={(e) => newEventAt(v.date, minuteAt(e, h0, ph))} />
                  {/* sleep */}
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: 1,
                      right: 1,
                      top: 0,
                      height: Math.max(0, y(v.wake)),
                      backgroundColor: '#F7F5F1',
                      borderRadius: 6,
                    }}
                  />
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: 1,
                      right: 1,
                      top: y(v.bed),
                      bottom: 0,
                      backgroundColor: '#F7F5F1',
                      borderRadius: 6,
                    }}
                  />
                  {/* routines: thin, unlabelled */}
                  {v.blocks
                    .filter((b) => b.source === 'routine' && b.refId !== 'morning' && b.refId !== 'winddown')
                    .map((b) => (
                      <View
                        key={b.id}
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          left: 3,
                          right: 3,
                          top: y(b.start) + 0.5,
                          height: Math.max(2, y(b.end) - y(b.start) - 1),
                          borderRadius: 4,
                          backgroundColor: '#F0ECE5',
                        }}
                      />
                    ))}
                  {v.blocks
                    .filter((b) => b.allDay)
                    .map((b) => (
                      <Pressable
                        key={b.id}
                        onPress={() => openBlock(b)}
                        style={{
                          position: 'absolute',
                          left: 1,
                          right: 1,
                          top: 0,
                          bottom: 0,
                          borderRadius: 6,
                          backgroundColor: palette[b.color].light,
                          opacity: 0.7,
                        }}
                      />
                    ))}
                  {itemsOf(v).map((p) => {
                    const top = y(p.start);
                    const h = Math.max(4, y(p.end) - top - 1);
                    const w = (colW - 2) / p.cols;
                    if (p.item.kind === 'block') {
                      const b = p.item.block;
                      const st = look(b.color, isOver(v.date, b.end, now));
                      return (
                        <Pressable
                          key={b.id}
                          onPress={() => openBlock(b)}
                          style={{
                            position: 'absolute',
                            left: 1 + p.col * w,
                            width: w - 1,
                            top,
                            height: h,
                            borderRadius: 6,
                            padding: 2.5,
                            overflow: 'hidden',
                            ...st,
                          }}
                        >
                          {h >= 12 && (
                            <Text
                              numberOfLines={Math.max(1, Math.floor(h / 11))}
                              style={{
                                fontSize: 9.5,
                                fontWeight: '700',
                                color: st.text,
                              }}
                            >
                              {b.abbr || b.title}
                            </Text>
                          )}
                        </Pressable>
                      );
                    }
                    const s = p.item.session;
                    const g = goals.get(s.goalId);
                    const done = s.status === 'done';
                    const st = look(g?.color ?? 'stone', done || isOver(v.date, s.start + s.duration, now));
                    return (
                      <Pressable
                        key={s.id}
                        onPress={() => openSession(s)}
                        style={{
                          position: 'absolute',
                          left: 1 + p.col * w,
                          width: w - 1,
                          top,
                          height: h,
                          borderRadius: 6,
                          padding: 2.5,
                          overflow: 'hidden',
                          ...st,
                        }}
                      >
                        {h >= 12 && (
                          <Text
                            numberOfLines={1}
                            style={{
                              fontSize: 9.5,
                              fontWeight: '700',
                              color: st.text,
                            }}
                          >
                            {done ? '✓ ' : ''}
                            {g?.title ?? '?'}
                          </Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}

            {/* now */}
            {views.some((v) => v.date === now.date) && now.minutes >= h0 * 60 && now.minutes <= h1 * 60 && (
              <>
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: GUTTER,
                    right: 0,
                    top: y(now.minutes),
                    height: 1,
                    backgroundColor: 'rgba(224,83,61,0.35)',
                  }}
                />
                <NowLine top={y(now.minutes)} left={GUTTER + views.findIndex((v) => v.date === now.date) * colW} width={colW} />
              </>
            )}
          </View>
        </>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Day
// ---------------------------------------------------------------------------

const DAY_GUTTER = 46;

export function DayCalendar({
  view,
  now,
  goals,
  bedLabel,
  ph = 64,
  onNowY,
}: {
  view: DayView;
  now: Now;
  goals: Map<string, Goal>;
  bedLabel?: string;
  ph?: number;
  /** Reports where "now" (or the start of the day) is, so the screen can scroll there. */
  onNowY?: (y: number) => void;
}) {
  const markDone = useStore((s) => s.markDone);
  const changeDuration = useStore((s) => s.changeDuration);
  const [h0, h1] = hourRange([view]);
  const y = (m: Minutes) => ((m - h0 * 60) / 60) * ph;
  const gridH = (h1 - h0) * ph + 16;
  const isToday = view.date === now.date;
  const next = isToday ? view.sessions.find((s) => s.status === 'planned' && s.start + s.duration > now.minutes) : undefined;

  const marker = (m: Minutes, text: string, icon: 'alarm-outline' | 'moon-outline') => (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: DAY_GUTTER + 4,
        top: y(m) - 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: palette.slate.light,
        borderRadius: 9,
        paddingHorizontal: 8,
        paddingVertical: 2,
        zIndex: 5,
      }}
    >
      <Ionicons name={icon} size={12} color={palette.slate.dark} />
      <Text style={{ fontSize: 11.5, fontWeight: '700', color: palette.slate.dark }}>{text}</Text>
    </View>
  );

  return (
    <View style={{ height: gridH, marginTop: 8 }} onLayout={(e) => isToday && onNowY?.(e.nativeEvent.layout.y + Math.max(0, y(now.minutes) - 160))}>
      {Array.from({ length: h1 - h0 + 1 }, (_, k) => h0 + k).map((hh) => (
        <View
          key={hh}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: (hh - h0) * ph,
          }}
        >
          <Text
            style={{
              position: 'absolute',
              width: 40,
              top: -7,
              fontSize: 10.5,
              fontWeight: '600',
              color: colors.muted,
            }}
          >
            {String(hh % 24).padStart(2, '0')}:00
          </Text>
          <View
            style={{
              marginLeft: DAY_GUTTER,
              height: 1,
              backgroundColor: '#EAE5DC',
            }}
          />
        </View>
      ))}
      <Pressable
        style={{
          position: 'absolute',
          left: DAY_GUTTER,
          right: 0,
          top: 0,
          bottom: 0,
        }}
        onPress={(e) => newEventAt(view.date, minuteAt(e, h0, ph))}
      />

      {view.blocks
        .filter((b) => b.allDay)
        .map((b) => (
          <Pressable
            key={b.id}
            onPress={() => openBlock(b)}
            style={{
              position: 'absolute',
              left: DAY_GUTTER + 4,
              right: 0,
              top: 0,
              bottom: 0,
              borderRadius: 12,
              backgroundColor: palette[b.color].light,
              opacity: 0.6,
            }}
          />
        ))}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: DAY_GUTTER + 4, right: 0, top: 0, bottom: 0 }}>
        {layoutColumns(view.blocks.filter((b) => b.source === 'routine').map((b) => ({ item: b, start: b.start, end: b.end }))).map(
          ({ item: b, col, cols }) => {
            const h = y(b.end) - y(b.start) - 2;
            return (
              <Pressable
                key={b.id}
                onPress={() => openBlock(b)}
                style={{
                  position: 'absolute',
                  left: `${(col / cols) * 100}%`,
                  width: `${100 / cols}%`,
                  top: y(b.start) + 1,
                  height: Math.max(3, h),
                  borderRadius: 8,
                  backgroundColor: '#EEEAE3',
                  paddingHorizontal: 10,
                  justifyContent: 'center',
                  opacity: isOver(view.date, b.end, now) ? 0.6 : 1,
                  borderRightWidth: cols > 1 ? 2 : 0,
                  borderColor: colors.bg,
                }}
              >
                {h >= 13 && (
                  <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', color: '#8A8478' }}>
                    {b.title} · {fmtDuration(b.end - b.start)}
                  </Text>
                )}
              </Pressable>
            );
          },
        )}
      </View>

      {itemsOf(view).map((p) => {
        const top = y(p.start) + 1;
        const natural = y(p.end) - y(p.start) - 2;
        const isNext = p.item.kind === 'session' && p.item.session.id === next?.id;
        const h = Math.max(isNext ? 88 : 18, natural);
        const left = `${(p.col / p.cols) * 100}%` as const;
        const width = `${100 / p.cols}%` as const;
        let body: ReactNode;
        let onPress: () => void;
        let st: ReturnType<typeof look>;
        if (p.item.kind === 'block') {
          const b = p.item.block;
          st = look(b.color, isOver(view.date, b.end, now));
          onPress = () => openBlock(b);
          const sub = [
            b.partial ? 'continues' : `${fmtTime(b.start)} – ${fmtTime(b.end)}`,
            b.source === 'timetable' ? 'school' : b.source === 'shift' ? 'work' : b.source === 'busy' ? 'busy' : '',
            b.location,
          ].filter(Boolean);
          body = (
            <>
              <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: st.text }}>
                {b.title}
                {h < 34 && (
                  <Text style={{ fontSize: 11, fontWeight: '400' }}>
                    {'  '}
                    {sub[0]}
                  </Text>
                )}
              </Text>
              {h >= 34 && (
                <Text numberOfLines={1} style={{ fontSize: 11, color: st.text, opacity: 0.75 }}>
                  {sub.join(' · ')}
                </Text>
              )}
            </>
          );
        } else {
          const s = p.item.session;
          const g = goals.get(s.goalId);
          const done = s.status === 'done';
          const color = g?.color ?? 'stone';
          st = look(color, done || isOver(view.date, s.start + s.duration, now));
          if (isNext)
            st = {
              ...st,
              backgroundColor: '#fff',
              borderColor: palette[color].base,
              borderWidth: 2,
              text: colors.ink,
              opacity: 1,
            };
          onPress = () => openSession(s);
          const sub = [
            `${fmtTime(s.start)} – ${fmtTime(s.start + s.duration)}`,
            done && s.actualMinutes ? `${s.actualMinutes} of ${s.duration} min` : '',
            g?.kind === 'duty' ? `${g.dutyType} ${g.deadline.slice(5).replace('-', '/')}` : '',
            s.pinned && !done ? 'moved' : '',
            isNext ? 'next up' : '',
          ].filter(Boolean);
          body = (
            <>
              <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: st.text }}>
                {done ? '✓ ' : ''}
                {g?.title ?? 'Removed goal'}
                {h < 34 && (
                  <Text style={{ fontSize: 11, fontWeight: '400' }}>
                    {'  '}
                    {sub[0]}
                  </Text>
                )}
              </Text>
              {h >= 34 && (
                <Text numberOfLines={1} style={{ fontSize: 11, color: st.text, opacity: 0.75 }}>
                  {sub.join(' · ')}
                </Text>
              )}
              {isNext && (
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                  <SmallBtn label="✓ Done" bg={palette[color].dark} fg="#fff" onPress={() => markDone(s.id)} />
                  {s.duration > 5 && (
                    <SmallBtn label="Just 5 min" bg={palette[color].light} fg={palette[color].dark} onPress={() => changeDuration(s.id, 5)} />
                  )}
                  <SmallBtn label="Move" bg="transparent" fg={colors.muted} onPress={() => openSession(s)} />
                </View>
              )}
            </>
          );
        }
        return (
          <View
            key={p.item.kind === 'block' ? p.item.block.id : p.item.session.id}
            style={{
              position: 'absolute',
              left: DAY_GUTTER + 4,
              right: 0,
              top,
              height: h,
              zIndex: isNext ? 3 : 2,
            }}
            pointerEvents="box-none"
          >
            <Pressable
              onPress={onPress}
              style={{
                position: 'absolute',
                left,
                width,
                top: 0,
                bottom: 0,
                paddingRight: p.cols > 1 ? 3 : 0,
              }}
            >
              <View
                style={{
                  flex: 1,
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: h >= 30 ? 6 : 1,
                  overflow: 'hidden',
                  justifyContent: h >= 30 ? 'flex-start' : 'center',
                  ...st,
                }}
              >
                {body}
              </View>
            </Pressable>
          </View>
        );
      })}

      {marker(view.wake, `Wake up ${fmtTime(view.wake)}`, 'alarm-outline')}
      {view.bed <= h1 * 60 && marker(view.bed, bedLabel ?? `Bed ${fmtTime(view.bed)}`, 'moon-outline')}

      {isToday && now.minutes >= h0 * 60 && now.minutes <= h1 * 60 && (
        <>
          <NowLine top={y(now.minutes)} left={DAY_GUTTER} width={9999} />
          <Text
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: 0,
              top: y(now.minutes) - 16,
              fontSize: 10,
              fontWeight: '700',
              color: NOW_COLOR,
              zIndex: 6,
            }}
          >
            now {fmtTime(now.minutes)}
          </Text>
        </>
      )}
    </View>
  );
}

function SmallBtn({ label, bg, fg, onPress }: { label: string; bg: string; fg: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        backgroundColor: bg,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 5,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ fontSize: 12, fontWeight: '700', color: fg }}>{label}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Month
// ---------------------------------------------------------------------------

/** One month as a 6-week grid. Each day shows up to three items as colored bars. */
export function MonthCalendar({
  month,
  views,
  now,
  goals,
  onSelectDay,
}: {
  month: string;
  views: Map<DateStr, DayView>;
  now: Now;
  goals: Map<string, Goal>;
  onSelectDay: (d: DateStr) => void;
}) {
  const first = `${month}-01`;
  const start = addDays(first, -weekdayOf(first));
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        {'MTWTFSS'.split('').map((d, i) => (
          <Text
            key={i}
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: 11,
              fontWeight: '700',
              color: colors.muted,
              marginBottom: 4,
            }}
          >
            {d}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={{ flexDirection: 'row' }}>
          {week.map((d) => {
            const v = views.get(d);
            const inMonth = d.startsWith(month);
            const isToday = d === now.date;
            const items: { key: string; label: string; color: ColorKey }[] = v
              ? [
                  ...v.allDay.map((a) => ({
                    key: a.id,
                    label: a.title,
                    color: a.color,
                  })),
                  ...v.blocks
                    .filter((b) => b.source !== 'routine' && b.source !== 'timetable' && !b.allDay)
                    .map((b) => ({
                      key: b.id,
                      label: b.abbr || b.title,
                      color: b.color,
                    })),
                  ...(v.blocks.some((b) => b.source === 'timetable')
                    ? [
                        {
                          key: 'tt',
                          label: 'School',
                          color: v.blocks.find((b) => b.source === 'timetable')!.color,
                        },
                      ]
                    : []),
                  ...v.sessions.map((s) => ({
                    key: s.id,
                    label: goals.get(s.goalId)?.title ?? '',
                    color: goals.get(s.goalId)?.color ?? ('stone' as ColorKey),
                  })),
                ]
              : [];
            return (
              <Pressable
                key={d}
                onPress={() => onSelectDay(d)}
                style={{
                  flex: 1,
                  height: 78,
                  borderTopWidth: 1,
                  borderColor: colors.line,
                  paddingTop: 3,
                  paddingHorizontal: 1.5,
                  opacity: inMonth ? 1 : 0.4,
                }}
              >
                <View
                  style={{
                    alignSelf: 'center',
                    minWidth: 22,
                    paddingHorizontal: 4,
                    borderRadius: 9,
                    backgroundColor: isToday ? colors.ink : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      textAlign: 'center',
                      fontSize: 12,
                      fontWeight: '700',
                      color: isToday ? '#fff' : colors.ink,
                    }}
                  >
                    {dayOfMonth(d)}
                  </Text>
                </View>
                {items.slice(0, 3).map((it) => (
                  <View
                    key={it.key}
                    style={{
                      marginTop: 2,
                      borderRadius: 4,
                      paddingHorizontal: 2,
                      backgroundColor: palette[it.color].light,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 8.5,
                        fontWeight: '700',
                        color: palette[it.color].dark,
                      }}
                    >
                      {it.label}
                    </Text>
                  </View>
                ))}
                {items.length > 3 && (
                  <Text
                    style={{
                      fontSize: 8.5,
                      color: colors.muted,
                      textAlign: 'center',
                    }}
                  >
                    +{items.length - 3}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

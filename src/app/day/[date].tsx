import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { DayScreen, goBusy, HeaderButton } from '@/components/DayScreen';
import { Row, Sub, Title } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { addDays, fmtDateLong, type DateStr } from '@/planner/time';

/** Any single day as a calendar, e.g. opened from the week or month view. */
export default function DayPage() {
  const { date } = useLocalSearchParams<{ date: DateStr }>();
  const now = useNow();
  const go = (d: DateStr) => router.setParams({ date: d });
  const label = date === now.date ? 'Today' : date === addDays(now.date, 1) ? 'Tomorrow' : date === addDays(now.date, -1) ? 'Yesterday' : null;

  return (
    <View style={{ flex: 1 }}>
      <DayScreen
        date={date}
        now={now}
        header={
          <>
            <Row style={{ justifyContent: 'space-between' }}>
              <HeaderButton icon="close" label="Close" onPress={() => router.back()} />
              <Row gap={6}>
                <HeaderButton icon="chevron-back" onPress={() => go(addDays(date, -1))} label={undefined} />
                <HeaderButton icon="chevron-forward" onPress={() => go(addDays(date, 1))} label={undefined} />
              </Row>
            </Row>
            <View style={{ marginTop: 12 }}>
              <Sub>{label ?? ''}</Sub>
              <Title>{fmtDateLong(date)}</Title>
            </View>
            {date >= now.date && (
              <Row gap={8} style={{ marginTop: 10 }}>
                <HeaderButton icon="add" label="Event" onPress={() => router.push({ pathname: '/event/[id]', params: { id: 'new', date } })} />
                <HeaderButton icon="sunny-outline" label="All-day" onPress={() => router.push({ pathname: '/event/[id]', params: { id: 'new', date, allDay: '1' } })} />
                <HeaderButton icon="flash" label="Busy" onPress={() => goBusy(date)} />
              </Row>
            )}
          </>
        }
      />
    </View>
  );
}

import { NavigationBar } from 'expo-navigation-bar';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useStore } from '@/store/store';
import { colors } from '@/theme/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(useStore.persist.hasHydrated());

  useEffect(() => {
    const done = () => {
      useStore.getState().replan();
      setReady(true);
    };
    if (useStore.persist.hasHydrated()) done();
    const unsub = useStore.persist.onFinishHydration(done);
    // Replan whenever the app comes back to the foreground: time has passed.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && useStore.getState().replan());
    return () => {
      unsub();
      sub.remove();
    };
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* Android: hide the system buttons (home, back, recent apps); swipe up from the edge to show them */}
      <NavigationBar hidden style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="session/[id]" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        <Stack.Screen name="goal/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="timetable/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="event/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="holiday/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="routine/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="day/[date]" />
        <Stack.Screen name="busy" options={{ presentation: 'transparentModal', animation: 'fade' }} />
      </Stack>
    </SafeAreaProvider>
  );
}

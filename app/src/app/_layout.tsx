import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getDb } from '../lib/db';
import { refreshModelStatus } from '../lib/models';
import { loadSettings } from '../lib/settings';
import { useTheme } from '../lib/theme';

export default function RootLayout() {
  const t = useTheme();
  useEffect(() => {
    refreshModelStatus();
    getDb().then(loadSettings);
  }, []);
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: t.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="new" options={{ title: 'Nueva planta' }} />
        <Stack.Screen name="plant/[id]" options={{ title: 'Planta' }} />
      </Stack>
    </>
  );
}

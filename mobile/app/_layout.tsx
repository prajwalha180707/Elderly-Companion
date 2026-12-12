import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/i18n';
import { AccountProvider } from '../src/context/AccountContext';
import { SettingsProvider, useSettings } from '../src/context/SettingsContext';

function Gate() {
  const { loaded, settings } = useSettings();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!loaded) return;
    const onOnboarding = segments[0] === 'onboarding';
    if (!settings.onboarded && !onOnboarding) router.replace('/onboarding');
    if (settings.onboarded && onOnboarding) router.replace('/');
  }, [loaded, settings.onboarded, segments, router]);

  if (!loaded) return null;
  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <AccountProvider>
          <Gate />
        </AccountProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

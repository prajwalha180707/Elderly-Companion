import React from 'react';
import { useRouter } from 'expo-router';
import { Screen } from '../src/components/Screen';
import { SettingsScreenContent } from '../src/components/SettingsScreenContent';

export default function SettingsScreen() {
  const router = useRouter();
  return (
    <Screen>
      <SettingsScreenContent onDone={() => router.back()} />
    </Screen>
  );
}

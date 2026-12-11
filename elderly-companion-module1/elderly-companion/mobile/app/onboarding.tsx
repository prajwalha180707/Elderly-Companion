import React from 'react';
import { useTranslation } from 'react-i18next';
import { Screen } from '../src/components/Screen';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { SettingsControls } from '../src/components/SettingsControls';
import { useSettings } from '../src/context/SettingsContext';

export default function Onboarding() {
  const { t } = useTranslation();
  const { update } = useSettings();
  return (
    <Screen>
      <AppText variant="title">{t('welcome')}</AppText>
      <AppText style={{ marginTop: 8 }}>{t('intro')}</AppText>
      <SettingsControls />
      <BigButton label={t('start')} icon="▶" onPress={() => update({ onboarded: true })} />
    </Screen>
  );
}

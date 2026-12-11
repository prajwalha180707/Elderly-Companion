import React from 'react';
import { useTranslation } from 'react-i18next';
import { Screen } from '../../src/components/Screen';
import { AppText } from '../../src/components/AppText';

export default function Learn() {
  const { t } = useTranslation();
  return (
    <Screen>
      <AppText variant="title">{t('tabs.learn')}</AppText>
      <AppText style={{ marginTop: 12 }}>{t('comingSoon')}</AppText>
    </Screen>
  );
}

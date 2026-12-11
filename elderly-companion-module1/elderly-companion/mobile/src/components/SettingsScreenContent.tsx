import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { SettingsControls } from './SettingsControls';

export function SettingsScreenContent({ onDone }: { onDone?: () => void }) {
  const { t } = useTranslation();

  return (
    <>
      <AppText variant="title">{t('settings')}</AppText>
      <SettingsControls />
      {onDone ? <BigButton label={t('done')} icon="✔" onPress={onDone} /> : null}
    </>
  );
}

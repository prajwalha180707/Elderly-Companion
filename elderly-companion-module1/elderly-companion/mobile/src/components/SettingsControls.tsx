import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { useSettings, Lang, TextSize } from '../context/SettingsContext';

const LANGS: { id: Lang; label: string }[] = [
  { id: 'kn', label: 'ಕನ್ನಡ' },
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
];
const SIZES: TextSize[] = ['standard', 'large', 'xl'];

export function SettingsControls() {
  const { t } = useTranslation();
  const { settings, update } = useSettings();
  return (
    <View>
      <AppText variant="title" style={{ marginTop: 16 }}>{t('language')}</AppText>
      {LANGS.map((l) => (
        <BigButton
          key={l.id}
          label={l.label}
          variant="secondary"
          selected={settings.language === l.id}
          onPress={() => update({ language: l.id })}
        />
      ))}

      <AppText variant="title" style={{ marginTop: 24 }}>{t('textSize')}</AppText>
      {SIZES.map((s) => (
        <BigButton
          key={s}
          label={t(`size.${s}`)}
          variant="secondary"
          selected={settings.textSize === s}
          onPress={() => update({ textSize: s })}
        />
      ))}

      <AppText variant="title" style={{ marginTop: 24 }}>{t('contrast')}</AppText>
      <BigButton label={t('on')} variant="secondary" selected={settings.highContrast} onPress={() => update({ highContrast: true })} />
      <BigButton label={t('off')} variant="secondary" selected={!settings.highContrast} onPress={() => update({ highContrast: false })} />
    </View>
  );
}

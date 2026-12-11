import React from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '../../src/components/AppText';
import { BigButton } from '../../src/components/BigButton';
import { Screen } from '../../src/components/Screen';
import { useSettings } from '../../src/context/SettingsContext';
import { useTheme } from '../../src/theme/useTheme';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ',
};

const TEXT_SIZE_KEYS: Record<string, string> = {
  standard: 'size.standard',
  large: 'size.large',
  xl: 'size.xl',
};

export default function Profile() {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Screen>
      <AppText variant="title">{t('profile.title')}</AppText>
      <AppText style={{ marginTop: 8, marginBottom: 20 }}>{t('profile.intro')}</AppText>

      <AppText variant="label">{t('profile.mode')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 20 }}>{t('profile.guest')}</AppText>

      <AppText variant="label">{t('language')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 20 }}>
        {LANGUAGE_LABELS[settings.language]}
      </AppText>

      <AppText variant="label">{t('textSize')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 20 }}>
        {t(TEXT_SIZE_KEYS[settings.textSize])}
      </AppText>

      <AppText variant="label">{t('contrast')}</AppText>
      <AppText style={{ marginTop: 4, marginBottom: 20 }}>
        {settings.highContrast ? t('on') : t('off')}
      </AppText>

      <AppText
        style={{
          marginTop: 4,
          padding: 14,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 12,
          backgroundColor: colors.surface,
        }}
      >
        {t('profile.privacy')}
      </AppText>
      <BigButton
        label={t('profile.openSettings')}
        icon="⚙️"
        variant="secondary"
        onPress={() => router.navigate('/(tabs)/settings')}
      />
    </Screen>
  );
}

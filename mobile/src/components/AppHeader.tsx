import React, { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { Logo } from './Logo';
import { useAccount } from '../context/AccountContext';
import { useSettings, type Lang } from '../context/SettingsContext';
import { useTheme } from '../theme/useTheme';

const LANGS: readonly { id: Lang; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'hi', label: 'हिन्दी', short: 'हिं' },
  { id: 'kn', label: 'ಕನ್ನಡ', short: 'ಕನ' },
];

/**
 * Branded application header shown above every screen. It keeps the logo, name
 * and tagline together and offers the two global controls: a language selector
 * and a profile shortcut. Both controls keep a 48px or larger touch target.
 */
export function AppHeader() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors, fs } = useTheme();
  const { settings, update } = useSettings();
  const { status, updateProfile } = useAccount();
  const [langOpen, setLangOpen] = useState(false);

  const current = LANGS.find((item) => item.id === settings.language) ?? LANGS[0];

  const chooseLanguage = (language: Lang) => {
    update({ language });
    if (status === 'authenticated') {
      void updateProfile({ preferred_language: language }).catch(() => {});
    }
    setLangOpen(false);
  };

  const control = {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: colors.surface,
        borderBottomWidth: 2,
        borderBottomColor: colors.border,
      }}
    >
      <Logo size={40} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText
          variant="label"
          numberOfLines={1}
          style={{ fontSize: fs(18), lineHeight: fs(24) }}
        >
          {t('app.name')}
        </AppText>
        <AppText
          numberOfLines={1}
          style={{ fontSize: fs(12), lineHeight: fs(17), color: colors.muted }}
        >
          {t('app.tagline')}
        </AppText>
      </View>

      <Pressable
        onPress={() => setLangOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('language')}
        style={[control, { backgroundColor: colors.soft }]}
      >
        <AppText variant="label" style={{ fontSize: fs(15) }}>{current.short}</AppText>
      </Pressable>

      <Pressable
        onPress={() => router.navigate('/profile')}
        accessibilityRole="button"
        accessibilityLabel={t('tabs.profile')}
        style={[control, { borderRadius: 24, backgroundColor: colors.soft }]}
      >
        <AppText style={{ fontSize: fs(22) }}>👤</AppText>
      </Pressable>

      <Modal
        visible={langOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLangOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 18,
              borderWidth: 2,
              borderColor: colors.border,
              padding: 20,
            }}
          >
            <AppText variant="label" style={{ fontSize: fs(20), marginBottom: 8 }}>
              {t('language')}
            </AppText>
            {LANGS.map((item) => (
              <BigButton
                key={item.id}
                label={item.label}
                variant="secondary"
                selected={settings.language === item.id}
                onPress={() => chooseLanguage(item.id)}
              />
            ))}
            <BigButton label={t('done')} onPress={() => setLangOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

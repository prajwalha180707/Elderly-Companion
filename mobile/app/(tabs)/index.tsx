import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '../../src/components/Screen';
import { AppText } from '../../src/components/AppText';
import { BigButton } from '../../src/components/BigButton';
import { useAccount } from '../../src/context/AccountContext';
import { useTheme } from '../../src/theme/useTheme';

type Module = {
  id: string;
  icon: string;
  titleKey: string;
  textKey: string;
  path: string;
};

const MODULES: readonly Module[] = [
  {
    id: 'learn',
    icon: '📚',
    titleKey: 'tabs.learn',
    textKey: 'home.learnText',
    path: '/learn',
  },
  {
    id: 'practice',
    icon: '🎯',
    titleKey: 'home.practiceTitle',
    textKey: 'home.practiceText',
    path: '/learn?page=practice',
  },
  {
    id: 'care',
    icon: '🩺',
    titleKey: 'cat.healthcare',
    textKey: 'home.careText',
    path: '/healthcare',
  },
  {
    id: 'services',
    icon: '🧭',
    titleKey: 'services.title',
    textKey: 'home.servicesText',
    path: '/services',
  },
  {
    id: 'family',
    icon: '👨‍👩‍👧',
    titleKey: 'family.title',
    textKey: 'home.familyText',
    path: '/family',
  },
];

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { profile, status } = useAccount();

  return (
    <Screen>
      <AppText variant="title">
        {profile
          ? t('home.greetingName', { name: profile.full_name })
          : t('home.greeting')}
      </AppText>
      <AppText style={{ marginTop: 6 }}>{t('home.intro')}</AppText>

      {status === 'guest' ? (
        <View
          style={{
            marginTop: 14,
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 16,
            padding: 14,
            backgroundColor: colors.surface,
          }}
        >
          <AppText variant="label">{t('profile.guestBadge')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('profile.guest')}</AppText>
          <BigButton
            label={t('auth.signIn')}
            variant="secondary"
            onPress={() => router.push('/signin')}
          />
        </View>
      ) : null}

      <View
        style={{
          marginTop: 18,
          borderWidth: 2,
          borderColor: colors.primary,
          borderRadius: 18,
          padding: 18,
          backgroundColor: colors.soft,
        }}
      >
        <AppText variant="title" style={{ fontSize: 24 }}>💬 {t('home.aiTitle')}</AppText>
        <AppText style={{ marginTop: 6 }}>{t('home.aiText')}</AppText>
        <BigButton
          label={t('home.aiButton')}
          icon="🎤"
          onPress={() => router.navigate('/help')}
        />
      </View>

      <AppText variant="label" style={{ marginTop: 20 }}>{t('home.modulesTitle')}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {MODULES.map((module) => (
          <Pressable
            key={module.id}
            accessibilityRole="button"
            accessibilityLabel={t(module.titleKey)}
            onPress={() => router.navigate(module.path as Href)}
            style={{
              width: '48%',
              minHeight: 148,
              marginTop: 12,
              padding: 14,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              justifyContent: 'space-between',
            }}
          >
            <AppText variant="title" style={{ fontSize: 26 }}>{module.icon}</AppText>
            <AppText variant="label" style={{ marginTop: 8 }}>{t(module.titleKey)}</AppText>
            <AppText style={{ marginTop: 4, fontSize: 16 }}>{t(module.textKey)}</AppText>
          </Pressable>
        ))}
      </View>

      <AppText variant="label" style={{ marginTop: 20 }}>{t('home.quickTitle')}</AppText>
      <BigButton
        label={t('home.practiceAction')}
        icon="🎯"
        variant="secondary"
        onPress={() => router.navigate('/learn?page=practice')}
      />
      <BigButton
        label={t('home.emergencyAction')}
        icon="🆘"
        variant="secondary"
        onPress={() => router.navigate('/healthcare')}
      />

      <View
        style={{
          marginTop: 18,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 14,
          padding: 14,
          backgroundColor: colors.surface,
        }}
      >
        <AppText variant="label">🛡️ {t('home.safety')}</AppText>
      </View>
    </Screen>
  );
}

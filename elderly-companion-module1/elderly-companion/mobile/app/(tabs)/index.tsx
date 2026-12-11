import React from 'react';
import { View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '../../src/components/Screen';
import { AppText } from '../../src/components/AppText';
import { BigButton } from '../../src/components/BigButton';
import { CATEGORIES } from '../../src/constants/categories';
import { useTheme } from '../../src/theme/useTheme';

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Screen>
      <AppText variant="title">{t('greeting')}</AppText>

      {/* Placeholder: real voice assistant arrives in the AI/Voice modules */}
      <View style={{ marginTop: 16 }}>
        <BigButton label={t('talk')} icon="🎤" onPress={() => router.navigate('/help')} />
        <AppText style={{ textAlign: 'center' }}>{t('talkHint')}</AppText>
      </View>

      <AppText variant="title" style={{ marginTop: 24, marginBottom: 8 }}>{t('essential')}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {CATEGORIES.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={t(`cat.${c.id}`)}
            onPress={() => router.navigate(
              c.id === 'travel'
                ? '/travel'
                : c.id === 'government'
                  ? '/government'
                  : c.id === 'payments'
                    ? '/banking'
                    : c.id === 'communication'
                      ? '/communication'
                      : c.id === 'healthcare'
                        ? '/healthcare'
                        : c.id === 'daily'
                          ? '/daily'
                          : '/services'
            )}
            style={{
              width: '48%',
              minHeight: 120,
              marginBottom: 12,
              padding: 12,
              borderRadius: 14,
              borderWidth: 2,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <AppText variant="title">{c.icon}</AppText>
            <AppText variant="label" style={{ textAlign: 'center' }}>{t(`cat.${c.id}`)}</AppText>
          </Pressable>
        ))}
      </View>

    </Screen>
  );
}

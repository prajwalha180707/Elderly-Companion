import React from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BigButton } from '../../src/components/BigButton';
import { Screen } from '../../src/components/Screen';
import { AppText } from '../../src/components/AppText';
import { CATEGORIES } from '../../src/constants/categories';

export default function Services() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen>
      <AppText variant="title">{t('tabs.services')}</AppText>
      {CATEGORIES.map((c) => (
        <BigButton
          key={c.id}
          label={t(`cat.${c.id}`)}
          icon={c.icon}
          variant="secondary"
          onPress={() => {
            if (c.id === 'travel') {
              router.push('/travel');
            } else if (c.id === 'government') {
              router.push('/government');
            } else if (c.id === 'payments') {
              router.push('/banking');
            } else if (c.id === 'communication') {
              router.push('/communication');
            } else if (c.id === 'healthcare') {
              router.push('/healthcare');
            } else if (c.id === 'daily') {
              router.push('/daily');
            }
          }}
        />
      ))}
      <AppText style={{ marginTop: 12 }}>{t('travel.catalogHint')}</AppText>
    </Screen>
  );
}

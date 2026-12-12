import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BigButton } from '../../src/components/BigButton';
import { Screen } from '../../src/components/Screen';
import { AppText } from '../../src/components/AppText';
import { CATEGORIES } from '../../src/constants/categories';
import { useTheme } from '../../src/theme/useTheme';
import { listDirectoryServices, listServiceCategories, type DirectoryService, type ServiceCategory } from '../../src/services/services';
import { useSettings } from '../../src/context/SettingsContext';

type LoadState = 'loading' | 'error' | 'ready';

function safeHttpsUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function Services() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { settings } = useSettings();
  const [serviceCategories, setServiceCategories] = useState<ServiceCategory[]>([]);
  const [directoryServices, setDirectoryServices] = useState<DirectoryService[]>([]);
  const [directoryState, setDirectoryState] = useState<LoadState>('loading');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setDirectoryState('loading');
    setServiceCategories([]);
    setDirectoryServices([]);
    void Promise.all([listServiceCategories(settings.language), listDirectoryServices(settings.language)])
      .then(([categories, services]) => {
        if (!active) return;
        setServiceCategories(categories);
        setDirectoryServices(services);
        setDirectoryState('ready');
      })
      .catch(() => {
        if (active) setDirectoryState('error');
      });
    return () => { active = false; };
  }, [retry, settings.language]);

  const serviceGroups = useMemo(() => {
    const categoryById = new Map(serviceCategories.map((category) => [category.id, category]));
    const groups = new Map<string, { category: ServiceCategory | null; services: DirectoryService[] }>();
    for (const service of directoryServices) {
      const category = categoryById.get(service.category_id) ?? null;
      const key = category?.id ?? 'other';
      const group = groups.get(key) ?? { category, services: [] };
      group.services.push(service);
      groups.set(key, group);
    }
    return [...groups.values()];
  }, [directoryServices, serviceCategories]);

  const openService = async (service: DirectoryService) => {
    const url = safeHttpsUrl(service.official_url);
    if (!url || !service.is_verified) return;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('services.directoryTitle'), t('services.invalidLink'));
    }
  };

  const categoryTitle = (category: ServiceCategory | null): string => {
    if (!category) return t('services.otherCategory');
    const keys: Record<string, string> = {
      government: 'cat.government',
      'government-services': 'cat.government',
      banking: 'cat.payments',
      payments: 'cat.payments',
      'banking-payments': 'cat.payments',
      travel: 'cat.travel',
      communication: 'cat.communication',
      daily: 'cat.daily',
      'daily-needs': 'cat.daily',
    };
    const key = keys[category.slug.toLowerCase()];
    return category.is_fallback && key ? t(key) : category.title;
  };

  return (
    <Screen>
      <AppText variant="title">{t('services.title')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('services.intro')}</AppText>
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
      <View
        style={{
          marginTop: 14,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 14,
          padding: 14,
          backgroundColor: colors.surface,
        }}
      >
        <AppText variant="label">🛡️ {t('home.safety')}</AppText>
        <AppText style={{ marginTop: 6 }}>{t('services.safety')}</AppText>
      </View>

      <AppText variant="label" style={{ marginTop: 22 }}>{t('services.directoryTitle')}</AppText>
      <AppText style={{ marginTop: 4 }}>{t('services.directoryIntro')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('services.providedAsIs')}</AppText>
      {directoryServices.some((service) => service.is_fallback) || serviceCategories.some((category) => category.is_fallback) ? (
        <AppText style={{ marginTop: 6 }}>{t('services.translationFallback')}</AppText>
      ) : null}
      {directoryState === 'loading' ? (
        <View accessibilityRole="progressbar" style={{ marginTop: 14, alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
          <AppText style={{ marginTop: 8 }}>{t('services.loading')}</AppText>
        </View>
      ) : null}
      {directoryState === 'error' ? (
        <View accessibilityRole="alert" style={{ marginTop: 12 }}>
          <AppText>{t('services.error')}</AppText>
          <BigButton label={t('common.retry')} icon="↻" variant="secondary" onPress={() => setRetry((value) => value + 1)} />
        </View>
      ) : null}
      {directoryState === 'ready' && directoryServices.length === 0 ? (
        <View style={{ marginTop: 12, borderWidth: 2, borderColor: colors.border, borderRadius: 14, padding: 14, backgroundColor: colors.surface }}>
          <AppText variant="label">{t('services.emptyTitle')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('services.emptyText')}</AppText>
        </View>
      ) : null}
      {directoryState === 'ready' ? serviceGroups.map(({ category, services }) => (
        <View key={category?.id ?? 'other'} style={{ marginTop: 14 }}>
          <AppText variant="label">{categoryTitle(category)}</AppText>
          {category?.description ? <AppText style={{ marginTop: 4 }}>{category.description}</AppText> : null}
          {services.map((service) => {
            const secureUrl = safeHttpsUrl(service.official_url);
            const verified = service.is_verified && secureUrl !== null;
            return (
              <View key={service.id} style={{ marginTop: 8, borderWidth: 2, borderColor: colors.border, borderRadius: 14, padding: 14, backgroundColor: colors.surface }}>
                <AppText variant="label">{service.name}</AppText>
                {service.provider ? <AppText style={{ marginTop: 4 }}>{service.provider}</AppText> : null}
                <AppText style={{ marginTop: 4 }}>{service.description ?? t('services.noDescription')}</AppText>
                <AppText variant="label" style={{ marginTop: 8, color: verified ? colors.primary : colors.text }}>
                  {service.is_verified ? t('services.verified') : t('services.unverified')}
                </AppText>
                {verified && service.verified_at ? (
                  <AppText style={{ marginTop: 4 }}>{t('services.verifiedAt', { date: new Date(service.verified_at).toLocaleDateString(settings.language) })}</AppText>
                ) : null}
                {verified ? (
                  <BigButton label={t('services.openOfficial')} icon="↗" variant="secondary" onPress={() => { void openService(service); }} />
                ) : (
                  <>
                    <AppText style={{ marginTop: 6 }}>
                      {service.is_verified
                        ? t('services.invalidLink')
                        : t('services.unverifiedLink')}
                    </AppText>
                    {service.official_url ? <AppText style={{ marginTop: 4 }}>{service.official_url}</AppText> : null}
                  </>
                )}
              </View>
            );
          })}
        </View>
      )) : null}
    </Screen>
  );
}

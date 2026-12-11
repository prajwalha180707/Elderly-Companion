import React, { useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { Screen } from '../src/components/Screen';
import { useTheme } from '../src/theme/useTheme';

type ServiceId = 'digilocker' | 'umang' | 'aadhaar' | 'health';

type GovernmentService = {
  id: ServiceId;
  icon: string;
  url: string;
  playStoreUrl: string;
  videoUrl?: string;
};

const GOVERNMENT_SERVICES: GovernmentService[] = [
  {
    id: 'digilocker',
    icon: '📄',
    url: 'https://www.digilocker.gov.in/',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.digilocker.android',
  },
  {
    id: 'umang',
    icon: '🏛️',
    url: 'https://web.umang.gov.in/',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=in.gov.umang.negd.g2c',
    videoUrl: 'https://www.youtube.com/watch?v=k79qOiZ42C4',
  },
  {
    id: 'aadhaar',
    icon: '🪪',
    url: 'https://uidai.gov.in/',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=in.gov.uidai.pehchaan',
    videoUrl: 'https://www.youtube.com/watch?v=t2RfIMizWwc',
  },
  {
    id: 'health',
    icon: '🩺',
    url: 'https://nha.gov.in/',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=in.ndhm.phr',
    videoUrl: 'https://www.youtube.com/watch?v=a1sv93pYEI0',
  },
];

export default function GovernmentServices() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [selectedService, setSelectedService] = useState<ServiceId | null>(null);
  const selected = GOVERNMENT_SERVICES.find((service) => service.id === selectedService);

  const openExternal = (url: string, serviceName: string) => {
    Alert.alert(t('government.leaveTitle'), t('government.leaveBody', { service: serviceName }), [
      { text: t('government.cancel'), style: 'cancel' },
      {
        text: t('government.openLink'),
        onPress: () => {
          Linking.openURL(url).catch((error: unknown) => {
            console.warn(`Could not open the official ${serviceName} link`, error);
            Alert.alert(t('government.unavailableTitle'), t('government.unavailableBody'));
          });
        },
      },
    ]);
  };

  const renderTutorialSteps = (serviceId: ServiceId) => (
    <View style={{ marginTop: 12 }}>
      {[0, 1, 2, 3].map((index) => (
        <React.Fragment key={index}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              padding: 12,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              backgroundColor: colors.surface,
            }}
          >
            <View
              accessible
              accessibilityLabel={t('government.stepNumber', { number: index + 1 })}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.primary,
                marginRight: 12,
              }}
            >
              <AppText variant="label" style={{ color: colors.primaryText }}>{index + 1}</AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="label">
                {t(`government.services.${serviceId}.steps.${index}.title`)}
              </AppText>
              <AppText style={{ marginTop: 4 }}>
                {t(`government.services.${serviceId}.steps.${index}.body`)}
              </AppText>
            </View>
          </View>
          {index < 3 ? (
            <AppText
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={{ textAlign: 'center', fontSize: 24, fontWeight: '700' }}
            >
              ↓
            </AppText>
          ) : null}
        </React.Fragment>
      ))}
    </View>
  );

  const videoUrl = selected?.videoUrl;

  return (
    <Screen>
      {selected ? (
        <>
          <BigButton
            label={t('government.backToServices')}
            icon="←"
            variant="secondary"
            onPress={() => setSelectedService(null)}
          />
          <AppText variant="title" style={{ marginTop: 12 }}>
            {selected.icon} {t(`government.services.${selected.id}.name`)}
          </AppText>
          <AppText style={{ marginTop: 8 }}>
            {t(`government.services.${selected.id}.appDescription`)}
          </AppText>
          <AppText variant="label" style={{ marginTop: 20 }}>
            {t('government.tutorialTitle')}
          </AppText>
          {renderTutorialSteps(selected.id)}
          {videoUrl ? (
            <>
              <AppText style={{ marginTop: 12 }}>
                {selected.id === 'umang' ? t('government.videoOverviewNote') : t('government.videoOfficialNote')}
              </AppText>
              <BigButton
                label={t('government.watchOfficial')}
                icon="▶"
                variant="secondary"
                onPress={() => openExternal(videoUrl, t(`government.services.${selected.id}.appName`))}
              />
            </>
          ) : (
            <AppText style={{ marginTop: 12 }}>{t('government.noVideo')}</AppText>
          )}
          <BigButton
            label={t('government.downloadApp', {
              app: t(`government.services.${selected.id}.appName`),
            })}
            icon="↓"
            onPress={() => openExternal(
              selected.playStoreUrl,
              t(`government.services.${selected.id}.appName`),
            )}
          />
          <BigButton
            label={t('government.openOfficial')}
            icon="↗"
            variant="secondary"
            onPress={() => openExternal(selected.url, t(`government.services.${selected.id}.name`))}
          />
          <AppText style={{ marginTop: 8 }}>{t('government.safety')}</AppText>
        </>
      ) : (
        <>
          <AppText variant="title">{t('government.title')}</AppText>
          <AppText style={{ marginTop: 8, marginBottom: 16 }}>{t('government.intro')}</AppText>

          <View
            style={{
              padding: 14,
              marginBottom: 16,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              backgroundColor: colors.surface,
            }}
          >
            <AppText variant="label">{t('government.seniorTitle')}</AppText>
            <AppText style={{ marginTop: 8 }}>{t('government.seniorBody')}</AppText>
          </View>

          {GOVERNMENT_SERVICES.map((service) => {
            const serviceName = t(`government.services.${service.id}.name`);
            return (
              <View
                key={service.id}
                style={{
                  padding: 14,
                  marginBottom: 12,
                  borderWidth: 2,
                  borderColor: colors.border,
                  borderRadius: 12,
                  backgroundColor: colors.surface,
                }}
              >
                <AppText variant="label">
                  {service.icon} {serviceName}
                </AppText>
                <AppText style={{ marginTop: 8 }}>
                  {t(`government.services.${service.id}.description`)}
                </AppText>
                <AppText style={{ marginTop: 8 }}>
                  {t(`government.services.${service.id}.tip`)}
                </AppText>
                <BigButton
                  label={t('government.howToUse')}
                  icon="ⓘ"
                  onPress={() => setSelectedService(service.id)}
                />
                <BigButton
                  label={t('government.openOfficial')}
                  icon="↗"
                  variant="secondary"
                  onPress={() => openExternal(service.url, serviceName)}
                />
              </View>
            );
          })}

          <AppText style={{ marginTop: 8 }}>{t('government.safety')}</AppText>
          <AppText style={{ marginTop: 8 }}>{t('government.disclaimer')}</AppText>
        </>
      )}
    </Screen>
  );
}

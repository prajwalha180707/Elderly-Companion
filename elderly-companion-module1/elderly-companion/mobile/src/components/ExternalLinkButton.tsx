import React from 'react';
import { Alert, Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BigButton } from './BigButton';

interface Props {
  url: string;
  label: string;
  service: string;
  icon?: string;
}

export function ExternalLinkButton({ url, label, service, icon = '↗' }: Props) {
  const { t } = useTranslation();

  const confirmOpen = () => {
    Alert.alert(t('external.confirmTitle'), t('external.confirmBody', { service }), [
      { text: t('external.cancel'), style: 'cancel' },
      {
        text: t('external.open'),
        onPress: () => {
          Linking.openURL(url).catch((error: unknown) => {
            console.warn(`Could not open ${service}`, error);
            Alert.alert(t('external.unavailableTitle'), t('external.unavailableBody'));
          });
        },
      },
    ]);
  };

  return (
    <BigButton
      label={label}
      icon={icon}
      variant="secondary"
      onPress={confirmOpen}
    />
  );
}

import React, { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useTranslation } from 'react-i18next';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { VoiceHelp } from './VoiceHelp';
import { useTheme } from '../theme/useTheme';

const SPEECH_LANGUAGES: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

interface Props {
  title: string;
  steps: string[];
  onFinish: () => void;
  finishLabel?: string;
}

export function GuidedSteps({ title, steps, onFinish, finishLabel }: Props) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [step, setStep] = useState(0);
  const body = steps[step] ?? '';

  useEffect(() => () => {
    Speech.stop().catch((error: unknown) => {
      console.warn('Could not stop read-aloud guidance', error);
    });
  }, [step]);

  const readStep = async () => {
    try {
      await Speech.stop();
      Speech.speak(body, {
        language: SPEECH_LANGUAGES[i18n.language] ?? 'en-IN',
        onError: () => Alert.alert(t('travel.speechUnavailableTitle'), t('travel.speechUnavailableBody')),
      });
    } catch (error) {
      console.warn('Could not start read-aloud guidance', error);
      Alert.alert(t('travel.speechUnavailableTitle'), t('travel.speechUnavailableBody'));
    }
  };

  const nextKeywords = t('voiceNavigation.nextWords').split('|');
  const previousKeywords = t('voiceNavigation.previousWords').split('|');

  return (
    <View>
      <AppText variant="label">{title}</AppText>
      <AppText style={{ marginTop: 8 }}>{t('travel.stepOf', { current: step + 1, total: steps.length })}</AppText>
      <View
        accessibilityRole="summary"
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 2,
          borderRadius: 14,
          padding: 18,
          marginTop: 12,
          marginBottom: 8,
        }}
      >
        <AppText>{body}</AppText>
      </View>
      <BigButton label={t('travel.listen')} icon="🔊" variant="secondary" onPress={readStep} />
      {step > 0 ? (
        <BigButton
          label={t('travel.previous')}
          icon="←"
          variant="secondary"
          onPress={() => setStep((current) => current - 1)}
        />
      ) : null}
      {step < steps.length - 1 ? (
        <BigButton
          label={t('travel.next')}
          icon="→"
          onPress={() => setStep((current) => current + 1)}
        />
      ) : (
        <BigButton
          label={finishLabel ?? t('travel.finish')}
          icon="✓"
          onPress={onFinish}
        />
      )}
      <VoiceHelp
        title={t('voiceNavigation.title')}
        hint={t('voiceNavigation.hint')}
        placeholder={t('voiceNavigation.placeholder')}
        askLabel={t('voiceNavigation.ask')}
        repeatLabel={t('voiceNavigation.repeat')}
        fallback={t('voiceNavigation.fallback')}
        answers={[]}
        commands={[
          {
            keywords: nextKeywords,
            response: step < steps.length - 1
              ? t('voiceNavigation.nextResponse')
              : t('voiceNavigation.lastStep'),
            action: () => {
              if (step < steps.length - 1) setStep((current) => current + 1);
            },
          },
          {
            keywords: previousKeywords,
            response: step > 0
              ? t('voiceNavigation.previousResponse')
              : t('voiceNavigation.firstStep'),
            action: () => {
              if (step > 0) setStep((current) => current - 1);
            },
          },
        ]}
      />
    </View>
  );
}

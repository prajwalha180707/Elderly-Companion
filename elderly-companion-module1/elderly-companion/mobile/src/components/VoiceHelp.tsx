import React, { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useTranslation } from 'react-i18next';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { useTheme } from '../theme/useTheme';

const SPEECH_LANGUAGES: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

interface Answer {
  keywords: string[];
  response: string;
}

interface VoiceCommand extends Answer {
  action: () => void;
}

interface Props {
  title: string;
  hint: string;
  placeholder: string;
  askLabel: string;
  repeatLabel: string;
  fallback: string;
  answers: Answer[];
  commands?: VoiceCommand[];
}

export function VoiceHelp({
  title,
  hint,
  placeholder,
  askLabel,
  repeatLabel,
  fallback,
  answers,
  commands = [],
}: Props) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState('');

  const speak = async (text: string) => {
    try {
      await Speech.stop();
      Speech.speak(text, {
        language: SPEECH_LANGUAGES[i18n.language] ?? 'en-IN',
        onError: () => Alert.alert(t('travel.speechUnavailableTitle'), t('travel.speechUnavailableBody')),
      });
    } catch (error) {
      console.warn('Could not start read-aloud guidance', error);
      Alert.alert(t('travel.speechUnavailableTitle'), t('travel.speechUnavailableBody'));
    }
  };

  const ask = () => {
    const normalized = question.trim().toLocaleLowerCase();
    if (!normalized) {
      Alert.alert(title, hint);
      return;
    }

    const command = commands.find((item) =>
      item.keywords.some((keyword) => normalized.includes(keyword.toLocaleLowerCase()))
    );
    if (command) {
      command.action();
      setResponse(command.response);
      speak(command.response);
      return;
    }

    const match = answers.find((item) =>
      item.keywords.some((keyword) => normalized.includes(keyword.toLocaleLowerCase()))
    );
    const nextResponse = match?.response ?? fallback;
    setResponse(nextResponse);
    speak(nextResponse);
  };

  return (
    <View style={{ marginTop: 18 }}>
      <AppText variant="label">{title}</AppText>
      <AppText style={{ marginTop: 4 }}>{hint}</AppText>
      <TextInput
        accessibilityLabel={placeholder}
        value={question}
        onChangeText={setQuestion}
        placeholder={placeholder}
        placeholderTextColor={colors.text}
        multiline
        style={{
          minHeight: 72,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 12,
          backgroundColor: colors.surface,
          color: colors.text,
          fontSize: 18,
          lineHeight: 26,
          padding: 12,
          marginTop: 8,
          textAlignVertical: 'top',
        }}
      />
      <BigButton label={askLabel} icon="🎤" onPress={ask} />
      {response ? (
        <View
          accessibilityRole="summary"
          style={{
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 14,
            marginTop: 8,
            backgroundColor: colors.surface,
          }}
        >
          <AppText>{response}</AppText>
          <BigButton
            label={repeatLabel}
            icon="🔊"
            variant="secondary"
            onPress={() => speak(response)}
          />
        </View>
      ) : null}
    </View>
  );
}

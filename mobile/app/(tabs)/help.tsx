import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, TextInput, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useTranslation } from 'react-i18next';
import { AppText } from '../../src/components/AppText';
import { BigButton } from '../../src/components/BigButton';
import { Screen } from '../../src/components/Screen';
import { useSettings, type Lang } from '../../src/context/SettingsContext';
import { useAccount } from '../../src/context/AccountContext';
import {
  MAX_CHAT_MESSAGE_LENGTH,
  chatErrorKey,
  sendChatMessage,
  listSavedConversations,
  listSavedMessages,
  deleteSavedConversation,
  type SavedConversation,
} from '../../src/services/ai';
import { useTheme } from '../../src/theme/useTheme';

const SPEECH_LANGUAGES: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

const LANGS: readonly { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'kn', label: 'ಕನ್ನಡ' },
];

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

export default function Help() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { settings, update } = useSettings();
  const { status: accountStatus } = useAccount();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [savedConversations, setSavedConversations] = useState<SavedConversation[]>([]);

  const messageIdRef = useRef(0);
  const requestRef = useRef(0);
  const lastSentRef = useRef<string | null>(null);

  const nextMessageId = () => {
    messageIdRef.current += 1;
    return `message-${messageIdRef.current}`;
  };

  const refreshSavedConversations = async () => {
    if (accountStatus !== 'authenticated') { setSavedConversations([]); return; }
    try { setSavedConversations(await listSavedConversations()); }
    catch (error) { console.warn('Could not load saved conversations', error); }
  };

  useEffect(() => { void refreshSavedConversations(); }, [accountStatus]);

  const speak = async (text: string) => {
    try {
      await Speech.stop();
      Speech.speak(text, {
        language: SPEECH_LANGUAGES[settings.language] ?? 'en-IN',
        onError: () => Alert.alert(t('ai.readErrorTitle'), t('ai.readErrorText')),
      });
    } catch (error) {
      console.warn('Could not read the answer aloud', error);
      Alert.alert(t('ai.readErrorTitle'), t('ai.readErrorText'));
    }
  };

  const ask = async (text: string, appendUserMessage: boolean) => {
    const trimmed = text.trim();
    if (trimmed === '' || sending) {
      return;
    }

    requestRef.current += 1;
    const requestId = requestRef.current;
    lastSentRef.current = trimmed;

    const previousTurns = messages.map(({ role, content }) => ({ role, content }));
    const history = appendUserMessage ? previousTurns : previousTurns.slice(0, -1);

    if (appendUserMessage) {
      setMessages((current) => [
        ...current,
        { id: nextMessageId(), role: 'user', content: trimmed },
      ]);
    }

    setQuestion('');
    setErrorKey(null);
    setSending(true);

    try {
      const reply = await sendChatMessage({
        message: trimmed,
        language: settings.language,
        conversationId,
        history,
      });
      if (requestRef.current !== requestId) {
        return;
      }
      setConversationId(accountStatus !== 'authenticated' || reply.persisted ? reply.conversation_id : null);
      setMessages((current) => [
        ...current,
        { id: nextMessageId(), role: 'assistant', content: reply.reply },
      ]);
      if (reply.persisted) void refreshSavedConversations();
    } catch (error) {
      if (requestRef.current !== requestId) {
        return;
      }
      setErrorKey(chatErrorKey(error));
    } finally {
      if (requestRef.current === requestId) {
        setSending(false);
      }
    }
  };

  const clearConversation = () => {
    if (conversationId) void deleteSavedConversation(conversationId).then(() => refreshSavedConversations()).catch((error: unknown) => console.warn('Could not delete saved conversation', error));
    requestRef.current += 1;
    Speech.stop();
    setMessages([]);
    setConversationId(null);
    setQuestion('');
    setErrorKey(null);
    setSending(false);
    lastSentRef.current = null;
  };

  const readPage = () => {
    void speak(`${t('ai.title')}. ${t('ai.intro')} ${t('ai.noticeText')}`);
  };

  const showMicNotice = () => {
    Alert.alert(t('ai.micTitle'), t('ai.micText'));
  };

  return (
    <Screen>
      <AppText variant="title">{t('ai.title')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('ai.intro')}</AppText>

      <View
        style={{
          marginTop: 14,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 14,
          padding: 14,
          backgroundColor: colors.soft,
        }}
      >
        <AppText variant="label" style={{ color: colors.primary }}>
          {t('ai.noticeTitle')}
        </AppText>
        <AppText style={{ marginTop: 4 }}>{t('ai.noticeText')}</AppText>
      </View>

      <AppText variant="label" style={{ marginTop: 18 }}>
        {t('ai.languageLabel')}
      </AppText>
      {LANGS.map((lang) => (
        <BigButton
          key={lang.id}
          label={lang.label}
          variant="secondary"
          selected={settings.language === lang.id}
          onPress={() => update({ language: lang.id })}
        />
      ))}

      {accountStatus === 'authenticated' ? <BigButton label={`${t('ai.savedConversations')} (${savedConversations.length})`} variant="secondary" onPress={() => {
        const options = savedConversations.slice(0, 3).map((item) => ({ text: item.title || t('ai.untitledConversation'), onPress: () => {
          void listSavedMessages(item.id).then((turns) => {
            setConversationId(item.id.replace(/-/g, ''));
            setMessages(turns.map((turn) => ({ id: turn.id, role: turn.role, content: turn.content })));
            setErrorKey(null);
          }).catch((error: unknown) => console.warn('Could not open saved conversation', error));
        } }));
        Alert.alert(t('ai.savedConversations'), savedConversations.length ? undefined : t('ai.historyEmpty'), [...options, { text: t('family.cancel'), style: 'cancel' }]);
      }} /> : null}

      <View
        style={{
          marginTop: 18,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <AppText variant="label">{t('ai.assistantName')}</AppText>
        {messages.length > 0 || errorKey !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ai.clear')}
            onPress={clearConversation}
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}
          >
            <AppText variant="label" style={{ color: colors.primary, textDecorationLine: 'underline' }}>
              {t('ai.clear')}
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <ChatBubble
        role="assistant"
        content={t('ai.intro')}
        readLabel={t('ai.readAnswer')}
        onRead={speak}
      />

      {messages.map((message) => (
        <ChatBubble
          key={message.id}
          role={message.role}
          content={message.content}
          readLabel={t('ai.readAnswer')}
          onRead={speak}
        />
      ))}

      {sending ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            marginTop: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            padding: 12,
          }}
        >
          <ActivityIndicator color={colors.primary} />
          <AppText>{t('ai.thinking')}</AppText>
        </View>
      ) : null}

      {errorKey !== null ? (
        <View
          accessibilityRole="alert"
          style={{
            marginTop: 12,
            borderWidth: 2,
            borderColor: colors.danger,
            borderRadius: 14,
            padding: 14,
            backgroundColor: colors.surface,
          }}
        >
          <AppText variant="label" style={{ color: colors.danger }}>
            {t('ai.errorTitle')}
          </AppText>
          <AppText style={{ marginTop: 4 }}>{t(errorKey)}</AppText>
          <BigButton
            label={t('ai.retry')}
            variant="secondary"
            disabled={sending}
            onPress={() => {
              if (lastSentRef.current) {
                void ask(lastSentRef.current, false);
              }
            }}
          />
        </View>
      ) : null}

      <AppText variant="label" style={{ marginTop: 14 }}>
        {t('ai.inputLabel')}
      </AppText>
      <TextInput
        accessibilityLabel={t('ai.inputLabel')}
        value={question}
        onChangeText={setQuestion}
        placeholder={t('ai.placeholder')}
        placeholderTextColor={colors.muted}
        multiline
        maxLength={MAX_CHAT_MESSAGE_LENGTH}
        style={{
          minHeight: 80,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 12,
          backgroundColor: colors.surface,
          color: colors.text,
          fontSize: 18,
          lineHeight: 26,
          padding: 12,
          marginTop: 6,
          textAlignVertical: 'top',
        }}
      />
      <BigButton label={t('ai.micLabel')} icon="🎤" variant="secondary" onPress={showMicNotice} />
      <BigButton
        label={t('ai.send')}
        icon="➤"
        disabled={question.trim() === '' || sending}
        onPress={() => {
          void ask(question, true);
        }}
      />

      <BigButton label={t('ai.readAloud')} icon="🔊" variant="secondary" onPress={readPage} />
      <AppText style={{ marginTop: 12 }}>{t('ai.safety')}</AppText>
    </Screen>
  );
}

function ChatBubble({
  role,
  content,
  readLabel,
  onRead,
}: {
  role: 'user' | 'assistant';
  content: string;
  readLabel: string;
  onRead: (text: string) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const assistant = role === 'assistant';

  return (
    <View style={{ marginTop: 10, alignItems: assistant ? 'flex-start' : 'flex-end' }}>
      <View
        style={{
          maxWidth: '92%',
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: 14,
          padding: 12,
          backgroundColor: assistant ? colors.soft : colors.surface,
        }}
      >
        <AppText variant="label" style={{ color: assistant ? colors.primary : colors.muted }}>
          {assistant ? t('ai.assistantName') : t('ai.you')}
        </AppText>
        <AppText style={{ marginTop: 4 }}>{content}</AppText>
        {assistant ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={readLabel}
            onPress={() => onRead(content)}
            style={{ minHeight: 44, justifyContent: 'center', marginTop: 4 }}
          >
            <AppText variant="label" style={{ color: colors.primary, textDecorationLine: 'underline' }}>
              🔊 {readLabel}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

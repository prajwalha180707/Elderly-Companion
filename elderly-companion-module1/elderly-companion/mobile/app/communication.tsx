import React, { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { ExternalLinkButton } from '../src/components/ExternalLinkButton';
import { GuidedSteps } from '../src/components/GuidedSteps';
import { Screen } from '../src/components/Screen';
import { VoiceHelp } from '../src/components/VoiceHelp';
import { useTheme } from '../src/theme/useTheme';

const GUIDES = [
  { id: 'whatsapp', icon: '💬', steps: 10, url: 'https://www.whatsapp.com/', service: 'WhatsApp' },
  { id: 'gmail', icon: '✉️', steps: 7, url: 'https://mail.google.com/', service: 'Gmail' },
  { id: 'video', icon: '📹', steps: 5, url: 'https://meet.google.com/', service: 'Google Meet' },
  { id: 'maps', icon: '📍', steps: 5, url: 'https://www.google.com/maps/', service: 'Google Maps' },
  { id: 'safety', icon: '🛡️', steps: 5, url: null, service: null },
] as const;

type GuideId = (typeof GUIDES)[number]['id'];
type Page = 'home' | 'guide' | 'messagePractice' | 'emailPractice';

export default function Communication() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [page, setPage] = useState<Page>('home');
  const [guideId, setGuideId] = useState<GuideId>('whatsapp');
  const [guideComplete, setGuideComplete] = useState(false);
  const [message, setMessage] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [emailAnswer, setEmailAnswer] = useState<'safe' | 'scam' | null>(null);

  const selectedGuide = GUIDES.find((guide) => guide.id === guideId) ?? GUIDES[0];
  const startGuide = (id: GuideId) => {
    setGuideId(id);
    setGuideComplete(false);
    setPage('guide');
  };
  const goBack = () => {
    setPage('home');
    setSentMessage('');
    setEmailAnswer(null);
  };

  return (
    <Screen>
      <AppText variant="title">{t('communication.title')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('communication.intro')}</AppText>

      {page === 'home' ? (
        <>
          <VoiceHelp
            title={t('communication.voice.title')}
            hint={t('communication.voice.hint')}
            placeholder={t('communication.voice.placeholder')}
            askLabel={t('communication.voice.ask')}
            repeatLabel={t('communication.voice.repeat')}
            fallback={t('communication.voice.fallback')}
            answers={[
              { keywords: ['whatsapp', 'वॉट्सऐप', 'व्हाट्सएप', 'ವಾಟ್ಸಾಪ್'], response: t('communication.voice.whatsapp') },
              { keywords: ['gmail', 'email', 'ईमेल', 'ಜಿ ಮೇಲ್', 'ಇಮೇಲ್'], response: t('communication.voice.email') },
              { keywords: ['video', 'call', 'कॉल', 'वीडियो', 'ಕರೆ', 'ವೀಡಿಯೊ'], response: t('communication.voice.video') },
              { keywords: ['map', 'location', 'लोकेशन', 'मैप', 'ನಕ್ಷೆ', 'ಸ್ಥಳ'], response: t('communication.voice.maps') },
              { keywords: ['scam', 'fraud', 'otp', 'धोखा', 'ओटीपी', 'ವಂಚನೆ', 'ಒಟಿಪಿ'], response: t('communication.voice.safety') },
            ]}
          />

          <AppText variant="label" style={{ marginTop: 20, marginBottom: 4 }}>
            {t('communication.chooseService')}
          </AppText>
          {GUIDES.map((guide) => (
            <BigButton
              key={guide.id}
              label={t(`communication.guides.${guide.id}.title`)}
              icon={guide.icon}
              variant="secondary"
              onPress={() => startGuide(guide.id)}
            />
          ))}
          <AppText variant="label" style={{ marginTop: 18 }}>
            {t('communication.practice.title')}
          </AppText>
          <AppText style={{ marginTop: 4 }}>{t('communication.practice.intro')}</AppText>
          <BigButton
            label={t('communication.practice.messageButton')}
            icon="💬"
            onPress={() => setPage('messagePractice')}
          />
          <BigButton
            label={t('communication.practice.emailButton')}
            icon="🔎"
            variant="secondary"
            onPress={() => setPage('emailPractice')}
          />
          <AppText style={{ marginTop: 8 }}>{t('communication.practiceNotice')}</AppText>
        </>
      ) : null}

      {page === 'guide' ? (
        <>
          <BigButton
            label={t('communication.back')}
            icon="←"
            variant="secondary"
            onPress={goBack}
          />
          {!guideComplete ? (
            <>
              <AppText style={{ marginVertical: 8 }}>
                {t(`communication.guides.${selectedGuide.id}.summary`)}
              </AppText>
              <GuidedSteps
                key={guideId}
                title={t(`communication.guides.${selectedGuide.id}.title`)}
                steps={Array.from({ length: selectedGuide.steps }, (_, index) =>
                  t(`communication.guides.${selectedGuide.id}.steps.${index}`)
                )}
                onFinish={() => setGuideComplete(true)}
                finishLabel={t('communication.preparationDone')}
              />
            </>
          ) : (
            <>
              <AppText variant="label" style={{ marginTop: 12 }}>
                {t('communication.preparationDone')}
              </AppText>
              <AppText style={{ marginTop: 6 }}>{t('communication.handoffNotice')}</AppText>
              {selectedGuide.url && selectedGuide.service ? (
                <ExternalLinkButton
                  url={selectedGuide.url}
                  service={selectedGuide.service}
                  label={t('communication.openService', { service: selectedGuide.service })}
                />
              ) : null}
            </>
          )}
        </>
      ) : null}

      {page === 'messagePractice' ? (
        <>
          <BigButton label={t('communication.back')} icon="←" variant="secondary" onPress={goBack} />
          <AppText variant="label" style={{ marginTop: 12 }}>
            {t('communication.practice.messageTitle')}
          </AppText>
          <AppText style={{ marginTop: 6 }}>{t('communication.practice.messageInstructions')}</AppText>
          <AppText variant="label" style={{ marginTop: 12 }}>
            {t('communication.practice.sampleContact')}
          </AppText>
          <TextInput
            accessibilityLabel={t('communication.practice.messagePlaceholder')}
            value={message}
            onChangeText={setMessage}
            placeholder={t('communication.practice.messagePlaceholder')}
            placeholderTextColor={colors.text}
            multiline
            maxLength={240}
            style={{
              minHeight: 90,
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
          <BigButton
            label={t('communication.practice.sendMessage')}
            icon="➤"
            onPress={() => {
              const nextMessage = message.trim();
              if (!nextMessage) {
                Alert.alert(
                  t('communication.practice.messageTitle'),
                  t('communication.practice.messageEmpty')
                );
                return;
              }
              setSentMessage(nextMessage);
            }}
          />
          {sentMessage ? (
            <View
              accessibilityRole="summary"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 2,
                borderRadius: 14,
                padding: 16,
                marginTop: 10,
              }}
            >
              <AppText variant="label">{t('communication.practice.sentLocally')}</AppText>
              <AppText style={{ marginTop: 6 }}>{sentMessage}</AppText>
            </View>
          ) : null}
          <AppText style={{ marginTop: 10 }}>{t('communication.practiceNotice')}</AppText>
        </>
      ) : null}

      {page === 'emailPractice' ? (
        <>
          <BigButton label={t('communication.back')} icon="←" variant="secondary" onPress={goBack} />
          <AppText variant="label" style={{ marginTop: 12 }}>
            {t('communication.practice.emailTitle')}
          </AppText>
          <AppText style={{ marginTop: 6 }}>{t('communication.practice.emailInstructions')}</AppText>
          <View
            accessibilityRole="summary"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 2,
              borderRadius: 14,
              padding: 16,
              marginTop: 10,
            }}
          >
            <AppText variant="label">{t('communication.practice.emailExample')}</AppText>
            <AppText style={{ marginTop: 8 }}>{t('communication.practice.emailBody')}</AppText>
          </View>
          <BigButton
            label={t('communication.practice.safeEmail')}
            icon="✅"
            variant="secondary"
            selected={emailAnswer === 'safe'}
            onPress={() => setEmailAnswer('safe')}
          />
          <BigButton
            label={t('communication.practice.scamEmail')}
            icon="⚠️"
            selected={emailAnswer === 'scam'}
            onPress={() => setEmailAnswer('scam')}
          />
          {emailAnswer ? (
            <AppText accessibilityRole="summary" style={{ marginTop: 8 }}>
              {t(emailAnswer === 'scam'
                ? 'communication.practice.scamFeedback'
                : 'communication.practice.safeFeedback')}
            </AppText>
          ) : null}
          <AppText style={{ marginTop: 10 }}>{t('communication.practiceNotice')}</AppText>
        </>
      ) : null}
    </Screen>
  );
}

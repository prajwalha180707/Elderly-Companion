import React, { useEffect, useState } from 'react';
import { Alert, Linking, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { ExternalLinkButton } from '../src/components/ExternalLinkButton';
import { GuidedSteps } from '../src/components/GuidedSteps';
import { Screen } from '../src/components/Screen';
import { VoiceHelp } from '../src/components/VoiceHelp';
import {
  addHealthReminder,
  deleteHealthReminder,
  getHealthReminders,
  HealthReminder,
  ReminderFrequency,
  ReminderKind,
} from '../src/healthReminders';
import { useTheme } from '../src/theme/useTheme';

const GUIDES = [
  { id: 'abha', icon: '🪪', steps: 6, url: 'https://abha.abdm.gov.in/abha/v3', service: 'ABHA' },
  { id: 'sanjeevani', icon: '🩺', steps: 6, url: 'https://esanjeevani.mohfw.gov.in/', service: 'eSanjeevani' },
  {
    id: 'appointments',
    icon: '🏥',
    steps: 5,
    url: 'https://www.google.com/maps/search/?api=1&query=hospitals+and+clinics+near+me',
    service: 'Google Maps',
  },
  { id: 'medicines', icon: '💊', steps: 6, url: 'https://www.apollopharmacy.in/', service: 'Apollo Pharmacy' },
] as const;

type GuideId = (typeof GUIDES)[number]['id'];
type Page = 'home' | 'guide' | 'reminders' | 'emergency';
type TrustedContact = { name: string; phone: string };

const EMERGENCY_CONTACT_KEY = 'elderly-companion.trusted-emergency-contact.v1';

export default function Healthcare() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [page, setPage] = useState<Page>('home');
  const [guideId, setGuideId] = useState<GuideId>('abha');
  const [guideComplete, setGuideComplete] = useState(false);
  const [reminders, setReminders] = useState<HealthReminder[]>([]);
  const [reminderKind, setReminderKind] = useState<ReminderKind>('medicine');
  const [frequency, setFrequency] = useState<ReminderFrequency>('once');
  const [reminderLabel, setReminderLabel] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [contact, setContact] = useState<TrustedContact | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const selectedGuide = GUIDES.find((guide) => guide.id === guideId) ?? GUIDES[0];
  const errorMessage = (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    return message.startsWith('healthcare.') ? t(message) : message;
  };
  const fieldStyle = {
    minHeight: 56,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 18,
    paddingHorizontal: 12,
    marginTop: 6,
  } as const;

  useEffect(() => {
    let active = true;
    getHealthReminders()
      .then((saved) => {
        if (active) setReminders(saved);
      })
      .catch((error: unknown) => {
        console.warn('Could not load health reminders', error);
        Alert.alert(
          t('healthcare.reminders.errorTitle'),
          errorMessage(error)
        );
      });
    AsyncStorage.getItem(EMERGENCY_CONTACT_KEY)
      .then((stored) => {
        if (stored === null || !active) return;
        let parsed: unknown;
        try {
          parsed = JSON.parse(stored);
        } catch {
          throw new Error('healthcare.emergency.errors.invalidContact');
        }
        if (
          parsed
          && typeof parsed === 'object'
          && 'name' in parsed
          && typeof parsed.name === 'string'
          && 'phone' in parsed
          && typeof parsed.phone === 'string'
        ) {
          setContact({ name: parsed.name, phone: parsed.phone });
          setContactName(parsed.name);
          setContactPhone(parsed.phone);
        } else {
          throw new Error('healthcare.emergency.errors.invalidContact');
        }
      })
      .catch((error: unknown) => {
        console.warn('Could not load the saved emergency contact', error);
        if (active) {
          Alert.alert(
            t('healthcare.emergency.errorTitle'),
            errorMessage(error)
          );
        }
      });
    return () => {
      active = false;
    };
  }, [t]);

  const startGuide = (id: GuideId) => {
    setGuideId(id);
    setGuideComplete(false);
    setPage('guide');
  };

  const showError = (title: string, error: unknown) => {
    console.warn(title, error);
    Alert.alert(title, errorMessage(error));
  };

  const saveReminder = async () => {
    try {
      const updated = await addHealthReminder({
        kind: reminderKind,
        label: reminderLabel,
        time: reminderTime,
        date: reminderDate,
        frequency,
      }, {
        title: t('healthcare.reminders.notificationTitle'),
        body: t('healthcare.reminders.notificationBody'),
      });
      setReminders(updated);
      setReminderLabel('');
      Alert.alert(t('healthcare.reminders.savedTitle'), t('healthcare.reminders.savedBody'));
    } catch (error) {
      showError(t('healthcare.reminders.errorTitle'), error);
    }
  };

  const removeReminder = async (id: string) => {
    try {
      setReminders(await deleteHealthReminder(id));
    } catch (error) {
      showError(t('healthcare.reminders.errorTitle'), error);
    }
  };

  const confirmRemoveReminder = (id: string) => {
    Alert.alert(
      t('healthcare.reminders.removeTitle'),
      t('healthcare.reminders.removeBody'),
      [
        { text: t('healthcare.reminders.cancel'), style: 'cancel' },
        {
          text: t('healthcare.reminders.confirmRemove'),
          style: 'destructive',
          onPress: () => removeReminder(id),
        },
      ]
    );
  };

  const saveEmergencyContact = async () => {
    const name = contactName.trim();
    const phone = contactPhone.trim();
    const digits = phone.replace(/\D/g, '');
    if (!name || digits.length < 7 || digits.length > 15) {
      Alert.alert(
        t('healthcare.emergency.errorTitle'),
        t('healthcare.emergency.contactValidation')
      );
      return;
    }
    const nextContact = { name, phone };
    try {
      await AsyncStorage.setItem(EMERGENCY_CONTACT_KEY, JSON.stringify(nextContact));
      setContact(nextContact);
      Alert.alert(t('healthcare.emergency.savedTitle'), t('healthcare.emergency.savedBody'));
    } catch (error) {
      showError(t('healthcare.emergency.errorTitle'), error);
    }
  };

  const openDialer = (number: string, contactNameForCall: string) => {
    Alert.alert(
      t('healthcare.emergency.dialTitle'),
      t('healthcare.emergency.dialBody', { name: contactNameForCall, number }),
      [
        { text: t('healthcare.emergency.cancel'), style: 'cancel' },
        {
          text: t('healthcare.emergency.openDialer'),
          onPress: () => {
            Linking.openURL(`tel:${number.replace(/[^\d+]/g, '')}`).catch((error: unknown) => {
              showError(t('healthcare.emergency.errorTitle'), error);
            });
          },
        },
      ]
    );
  };

  return (
    <Screen>
      <AppText variant="title">{t('healthcare.title')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('healthcare.intro')}</AppText>

      {page === 'home' ? (
        <>
          <VoiceHelp
            title={t('healthcare.voice.title')}
            hint={t('healthcare.voice.hint')}
            placeholder={t('healthcare.voice.placeholder')}
            askLabel={t('healthcare.voice.ask')}
            repeatLabel={t('healthcare.voice.repeat')}
            fallback={t('healthcare.voice.fallback')}
            answers={[
              { keywords: ['abha', 'आभा', 'ಆಭಾ'], response: t('healthcare.voice.abha') },
              { keywords: ['sanjeevani', 'संजिवनी', 'ಸಂಜೀವಿನಿ', 'doctor', 'डॉक्टर', 'ವೈದ್ಯ'], response: t('healthcare.voice.consultation') },
              { keywords: ['appointment', 'अस्पताल', 'अपॉइंटमेंट', 'ಆಸ್ಪತ್ರೆ', 'ನೇಮಕ'], response: t('healthcare.voice.appointment') },
              { keywords: ['medicine', 'दवा', 'औषधि', 'ಔಷಧಿ', 'ಮದ್ದು'], response: t('healthcare.voice.medicine') },
              { keywords: ['reminder', 'याद', 'ಸ್ಮರಣೆ', 'ಜ್ಞಾಪನೆ'], response: t('healthcare.voice.reminder') },
              { keywords: ['emergency', 'आपातकाल', 'ತುರ್ತು'], response: t('healthcare.voice.emergency') },
            ]}
          />

          <AppText variant="label" style={{ marginTop: 20 }}>
            {t('healthcare.servicesTitle')}
          </AppText>
          {GUIDES.map((guide) => (
            <BigButton
              key={guide.id}
              label={t(`healthcare.guides.${guide.id}.title`)}
              icon={guide.icon}
              variant="secondary"
              onPress={() => startGuide(guide.id)}
            />
          ))}
          <BigButton
            label={t('healthcare.reminders.title')}
            icon="⏰"
            onPress={() => setPage('reminders')}
          />
          <BigButton
            label={t('healthcare.emergency.title')}
            icon="🆘"
            variant="secondary"
            onPress={() => setPage('emergency')}
          />
          <AppText style={{ marginTop: 8 }}>{t('healthcare.disclaimer')}</AppText>
        </>
      ) : null}

      {page === 'guide' ? (
        <>
          <BigButton
            label={t('healthcare.back')}
            icon="←"
            variant="secondary"
            onPress={() => setPage('home')}
          />
          {!guideComplete ? (
            <>
              <AppText style={{ marginVertical: 8 }}>
                {t(`healthcare.guides.${selectedGuide.id}.summary`)}
              </AppText>
              <GuidedSteps
                key={guideId}
                title={t(`healthcare.guides.${selectedGuide.id}.title`)}
                steps={Array.from({ length: selectedGuide.steps }, (_, index) =>
                  t(`healthcare.guides.${selectedGuide.id}.steps.${index}`)
                )}
                onFinish={() => setGuideComplete(true)}
                finishLabel={t('healthcare.preparationDone')}
              />
            </>
          ) : (
            <>
              <AppText variant="label" style={{ marginTop: 12 }}>
                {t('healthcare.preparationDone')}
              </AppText>
              <AppText style={{ marginTop: 6 }}>{t('healthcare.handoffNotice')}</AppText>
              <ExternalLinkButton
                url={selectedGuide.url}
                service={selectedGuide.service}
                label={t('healthcare.openService', { service: selectedGuide.service })}
              />
            </>
          )}
        </>
      ) : null}

      {page === 'reminders' ? (
        <>
          <BigButton label={t('healthcare.back')} icon="←" variant="secondary" onPress={() => setPage('home')} />
          <AppText variant="label" style={{ marginTop: 12 }}>{t('healthcare.reminders.title')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('healthcare.reminders.intro')}</AppText>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('healthcare.reminders.kindTitle')}</AppText>
          {(['medicine', 'appointment', 'checkup'] as const).map((kind) => (
            <BigButton
              key={kind}
              label={t(`healthcare.reminders.kinds.${kind}`)}
              variant="secondary"
              selected={reminderKind === kind}
              onPress={() => setReminderKind(kind)}
            />
          ))}
          <AppText variant="label" style={{ marginTop: 10 }}>{t('healthcare.reminders.label')}</AppText>
          <TextInput
            accessibilityLabel={t('healthcare.reminders.label')}
            value={reminderLabel}
            onChangeText={setReminderLabel}
            placeholder={t('healthcare.reminders.labelPlaceholder')}
            placeholderTextColor={colors.text}
            maxLength={70}
            style={fieldStyle}
          />
          <AppText variant="label" style={{ marginTop: 12 }}>{t('healthcare.reminders.frequencyTitle')}</AppText>
          {(['once', 'daily'] as const).map((value) => (
            <BigButton
              key={value}
              label={t(`healthcare.reminders.frequencies.${value}`)}
              variant="secondary"
              selected={frequency === value}
              onPress={() => setFrequency(value)}
            />
          ))}
          {frequency === 'once' ? (
            <>
              <AppText variant="label" style={{ marginTop: 10 }}>{t('healthcare.reminders.date')}</AppText>
              <TextInput
                accessibilityLabel={t('healthcare.reminders.date')}
                value={reminderDate}
                onChangeText={setReminderDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.text}
                keyboardType="numbers-and-punctuation"
                style={fieldStyle}
              />
            </>
          ) : null}
          <AppText variant="label" style={{ marginTop: 10 }}>{t('healthcare.reminders.time')}</AppText>
          <TextInput
            accessibilityLabel={t('healthcare.reminders.time')}
            value={reminderTime}
            onChangeText={setReminderTime}
            placeholder="HH:MM"
            placeholderTextColor={colors.text}
            keyboardType="numbers-and-punctuation"
            style={fieldStyle}
          />
          <BigButton label={t('healthcare.reminders.add')} icon="＋" onPress={saveReminder} />
          <AppText style={{ marginTop: 8 }}>{t('healthcare.reminders.privacy')}</AppText>
          <AppText variant="label" style={{ marginTop: 18 }}>{t('healthcare.reminders.savedTitle')}</AppText>
          {reminders.length === 0 ? (
            <AppText style={{ marginTop: 6 }}>{t('healthcare.reminders.empty')}</AppText>
          ) : reminders.map((reminder) => (
            <View
              key={reminder.id}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 2,
                borderRadius: 14,
                padding: 14,
                marginTop: 8,
              }}
            >
              <AppText variant="label">{reminder.label}</AppText>
              <AppText style={{ marginTop: 4 }}>
                {t(`healthcare.reminders.kinds.${reminder.kind}`)} · {reminder.time}
                {reminder.frequency === 'once' ? ` · ${reminder.date}` : ` · ${t('healthcare.reminders.frequencies.daily')}`}
              </AppText>
              <BigButton
                label={t('healthcare.reminders.remove')}
                icon="🗑️"
                variant="secondary"
                onPress={() => confirmRemoveReminder(reminder.id)}
              />
            </View>
          ))}
        </>
      ) : null}

      {page === 'emergency' ? (
        <>
          <BigButton label={t('healthcare.back')} icon="←" variant="secondary" onPress={() => setPage('home')} />
          <AppText variant="label" style={{ marginTop: 12 }}>{t('healthcare.emergency.title')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('healthcare.emergency.intro')}</AppText>
          <BigButton
            label={t('healthcare.emergency.call112')}
            icon="📞"
            onPress={() => openDialer('112', '112')}
          />
          <AppText>{t('healthcare.emergency.callNotice')}</AppText>
          <ExternalLinkButton
            url="https://www.google.com/maps/search/?api=1&query=hospitals+near+me"
            service="Google Maps"
            label={t('healthcare.emergency.nearbyHospitals')}
          />
          <AppText variant="label" style={{ marginTop: 16 }}>{t('healthcare.emergency.contactTitle')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('healthcare.emergency.localStorageNote')}</AppText>
          <TextInput
            accessibilityLabel={t('healthcare.emergency.name')}
            value={contactName}
            onChangeText={setContactName}
            placeholder={t('healthcare.emergency.name')}
            placeholderTextColor={colors.text}
            maxLength={70}
            style={fieldStyle}
          />
          <TextInput
            accessibilityLabel={t('healthcare.emergency.phone')}
            value={contactPhone}
            onChangeText={setContactPhone}
            placeholder={t('healthcare.emergency.phone')}
            placeholderTextColor={colors.text}
            keyboardType="phone-pad"
            maxLength={25}
            style={fieldStyle}
          />
          <BigButton label={t('healthcare.emergency.saveContact')} icon="💾" onPress={saveEmergencyContact} />
          {contact ? (
            <View
              accessibilityRole="summary"
              style={{
                borderWidth: 2,
                borderColor: colors.border,
                borderRadius: 14,
                padding: 14,
                marginTop: 10,
                backgroundColor: colors.surface,
              }}
            >
              <AppText variant="label">{t('healthcare.emergency.savedContact', { name: contact.name, phone: contact.phone })}</AppText>
              <BigButton
                label={t('healthcare.emergency.callTrusted', { name: contact.name })}
                icon="📞"
                variant="secondary"
                onPress={() => openDialer(contact.phone, contact.name)}
              />
            </View>
          ) : null}
          <AppText style={{ marginTop: 10 }}>{t('healthcare.emergency.locationAdvice')}</AppText>
        </>
      ) : null}
    </Screen>
  );
}

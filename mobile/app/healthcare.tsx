import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Notifications from 'expo-notifications';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { ExternalLinkButton } from '../src/components/ExternalLinkButton';
import { GuidedSteps } from '../src/components/GuidedSteps';
import { Screen } from '../src/components/Screen';
import { VoiceHelp } from '../src/components/VoiceHelp';
import { useAccount } from '../src/context/AccountContext';
import {
  createEmergencyContact,
  createCareEvent,
  createRoutine,
  createWellness,
  createReminder,
  deleteEmergencyContact,
  deleteReminder,
  isValidReminderDate,
  isValidReminderTime,
  listEmergencyContacts,
  listCareEvents,
  listRoutines,
  listReminders,
  listWellness,
  updateRoutine,
  deleteRoutine,
  updateReminder,
  type CareReminder,
  type EmergencyContact,
  type ReminderFrequency,
  type ReminderKind,
  type DailyRoutine,
  type WellnessCheckIn,
  type CareEvent,
} from '../src/services/care';
import { ApiError } from '../src/services/api';
import {
  cancelReminderNotification,
  forgetNotificationId,
  getNotificationId,
  getReminderNotificationMap,
  rememberNotificationId,
  scheduleReminderNotification,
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
type Page = 'home' | 'guide' | 'reminders' | 'emergency' | 'routines';
type LoadState = 'idle' | 'loading' | 'ready' | 'error';

const REMINDER_ERROR_KEYS: Record<string, string> = {
  network_error: 'auth.errorNetwork',
  reminder_date_required: 'healthcare.reminders.errors.dateRequired',
  not_found: 'healthcare.reminders.errors.notFound',
};

const CONTACT_ERROR_KEYS: Record<string, string> = {
  network_error: 'auth.errorNetwork',
  not_found: 'healthcare.emergency.errors.notFound',
};

export default function Healthcare() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { status } = useAccount();
  const router = useRouter();

  const [page, setPage] = useState<Page>('home');
  const [guideId, setGuideId] = useState<GuideId>('abha');
  const [guideComplete, setGuideComplete] = useState(false);

  const [reminders, setReminders] = useState<CareReminder[]>([]);
  const [remindersState, setRemindersState] = useState<LoadState>('idle');
  const [remindersError, setRemindersError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reminderKind, setReminderKind] = useState<ReminderKind>('medicine');
  const [frequency, setFrequency] = useState<ReminderFrequency>('once');
  const [reminderLabel, setReminderLabel] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');

  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [contactsState, setContactsState] = useState<LoadState>('idle');
  const [contactsError, setContactsError] = useState('');
  const [contactSaving, setContactSaving] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [routines, setRoutines] = useState<DailyRoutine[]>([]);
  const [wellness, setWellness] = useState<WellnessCheckIn[]>([]);
  const [careEvents, setCareEvents] = useState<CareEvent[]>([]);
  const [routineState, setRoutineState] = useState<LoadState>('idle');
  const [routineError, setRoutineError] = useState('');
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineTime, setRoutineTime] = useState('');
  const [routineFrequency, setRoutineFrequency] = useState<'daily' | 'weekly'>('daily');
  const [routineEditingId, setRoutineEditingId] = useState<string | null>(null);
  const [routineSaving, setRoutineSaving] = useState(false);
  const [wellnessMood, setWellnessMood] = useState<WellnessCheckIn['mood'] | null>(null);
  const [careHistoryState, setCareHistoryState] = useState<LoadState>('idle');

  const selectedGuide = GUIDES.find((guide) => guide.id === guideId) ?? GUIDES[0];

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

  const reminderErrorText = (error: unknown): string => {
    if (error instanceof ApiError && error.code in REMINDER_ERROR_KEYS) {
      return t(REMINDER_ERROR_KEYS[error.code]);
    }
    if (error instanceof Error && error.message.startsWith('healthcare.')) {
      return t(error.message);
    }
    return t('healthcare.reminders.errors.generic');
  };

  const contactErrorText = (error: unknown): string => {
    if (error instanceof ApiError && error.code in CONTACT_ERROR_KEYS) {
      return t(CONTACT_ERROR_KEYS[error.code]);
    }
    return t('healthcare.emergency.errors.generic');
  };

  const loadReminders = useCallback(async () => {
    setRemindersState('loading');
    setRemindersError('');
    try {
      const saved = await listReminders();
      setReminders(saved);
      setRemindersState('ready');
      try {
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        const scheduledIds = new Set(scheduled.map((item) => item.identifier));
        const known = await getReminderNotificationMap();
        const activeReminderIds = new Set(saved.map((item) => item.id));
        for (const [reminderId, notificationId] of Object.entries(known)) {
          if (!activeReminderIds.has(reminderId)) {
            if (scheduledIds.has(notificationId)) await cancelReminderNotification(notificationId);
            await forgetNotificationId(reminderId);
          }
        }
        for (const reminder of saved) {
          const notificationId = await getNotificationId(reminder.id);
          if (notificationId && scheduledIds.has(notificationId)) continue;
          if (notificationId) await forgetNotificationId(reminder.id);
          const restoredId = await scheduleNotification({
            kind: reminder.kind, label: reminder.label, time: reminder.reminder_time,
            date: reminder.reminder_date, frequency: reminder.frequency,
          });
          if (restoredId) await rememberNotificationId(reminder.id, restoredId);
        }
      } catch (error) {
        console.warn('Could not reconcile device notifications', error);
      }
    } catch (error) {
      setRemindersError(reminderErrorText(error));
      setRemindersState('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  const loadContacts = useCallback(async () => {
    setContactsState('loading');
    setContactsError('');
    try {
      const saved = await listEmergencyContacts();
      setContacts(saved);
      setContactsState('ready');
    } catch (error) {
      setContactsError(contactErrorText(error));
      setContactsState('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  const loadCareHistory = useCallback(async () => {
    setRoutineState('loading'); setRoutineError(''); setCareHistoryState('loading');
    try {
      const [savedRoutines, savedWellness, savedEvents] = await Promise.all([listRoutines(), listWellness(), listCareEvents()]);
      setRoutines(savedRoutines); setWellness(savedWellness); setCareEvents(savedEvents);
      setRoutineState('ready'); setCareHistoryState('ready');
    } catch (error) {
      setRoutineError(error instanceof Error ? error.message : t('healthcare.routines.loadError'));
      setRoutineState('error'); setCareHistoryState('error');
    }
  }, [t]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setReminders([]);
      setContacts([]);
      setRemindersState('idle');
      setContactsState('idle');
      setRoutines([]); setWellness([]); setCareEvents([]); setRoutineState('idle'); setCareHistoryState('idle');
      return;
    }
    void loadReminders();
    void loadContacts();
    void loadCareHistory();
  }, [status, loadReminders, loadContacts, loadCareHistory]);

  const saveRoutine = async () => {
    if (!routineTitle.trim() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(routineTime)) {
      Alert.alert(t('healthcare.routines.title'), t('healthcare.routines.validation')); return;
    }
    setRoutineSaving(true);
    try {
      const payload = { title: routineTitle.trim(), scheduled_time: routineTime, frequency: routineFrequency };
      if (routineEditingId) await updateRoutine(routineEditingId, payload); else await createRoutine(payload);
      setRoutineTitle(''); setRoutineTime(''); setRoutineEditingId(null);
      await loadCareHistory(); Alert.alert(t('healthcare.routines.title'), t('healthcare.routines.saved'));
    } catch { Alert.alert(t('healthcare.routines.title'), t('healthcare.routines.actionError')); }
    finally { setRoutineSaving(false); }
  };

  const completeRoutine = async (routine: DailyRoutine) => {
    try { await createCareEvent('routine_done', routine.id); await loadCareHistory(); }
    catch { Alert.alert(t('healthcare.routines.title'), t('healthcare.routines.actionError')); }
  };

  const submitWellness = async () => {
    if (!wellnessMood) return;
    try { await createWellness(wellnessMood); setWellnessMood(null); await loadCareHistory(); Alert.alert(t('healthcare.routines.title'), t('healthcare.routines.wellnessSaved')); }
    catch { Alert.alert(t('healthcare.routines.title'), t('healthcare.routines.actionError')); }
  };

  const startGuide = (id: GuideId) => {
    setGuideId(id);
    setGuideComplete(false);
    setPage('guide');
  };

  const resetReminderForm = () => {
    setEditingId(null);
    setReminderKind('medicine');
    setFrequency('once');
    setReminderLabel('');
    setReminderDate('');
    setReminderTime('');
  };

  const beginEdit = (reminder: CareReminder) => {
    setEditingId(reminder.id);
    setReminderKind(reminder.kind);
    setFrequency(reminder.frequency);
    setReminderLabel(reminder.label);
    setReminderDate(reminder.reminder_date ?? '');
    setReminderTime(reminder.reminder_time);
  };

  const scheduleNotification = async (input: {
    kind: ReminderKind;
    label: string;
    time: string;
    date: string | null;
    frequency: ReminderFrequency;
  }): Promise<string | null> => {
    try {
      return await scheduleReminderNotification(input, {
        title: t('healthcare.reminders.notificationTitle'),
        body: t('healthcare.reminders.notificationBody'),
      });
    } catch (error) {
      console.warn('Could not schedule the reminder notification', error);
      return null;
    }
  };

  const saveReminder = async () => {
    const label = reminderLabel.trim();
    if (!label) {
      Alert.alert(t('healthcare.reminders.errorTitle'), t('healthcare.reminders.errors.nameRequired'));
      return;
    }
    if (!isValidReminderTime(reminderTime)) {
      Alert.alert(t('healthcare.reminders.errorTitle'), t('healthcare.reminders.errors.invalidTime'));
      return;
    }
    if (frequency === 'once' && !isValidReminderDate(reminderDate)) {
      Alert.alert(t('healthcare.reminders.errorTitle'), t('healthcare.reminders.errors.invalidDate'));
      return;
    }

    const time = reminderTime.trim();
    const date = frequency === 'once' ? reminderDate.trim() : null;
    const payload = {
      kind: reminderKind,
      label,
      reminder_time: time,
      reminder_date: date,
      frequency,
    };
    const schedule = { kind: reminderKind, label, time, date, frequency };

    setSaving(true);
    let notificationScheduled = false;
    try {
      if (editingId) {
        await updateReminder(editingId, payload);
        const previous = await getNotificationId(editingId);
        if (previous) await cancelReminderNotification(previous);
        const notificationId = await scheduleNotification(schedule);
        if (notificationId) { await rememberNotificationId(editingId, notificationId); notificationScheduled = true; }
        else await forgetNotificationId(editingId);
      } else {
        const created = await createReminder(payload);
        const notificationId = await scheduleNotification(schedule);
        if (notificationId) { await rememberNotificationId(created.id, notificationId); notificationScheduled = true; }
      }
      resetReminderForm();
      await loadReminders();
      Alert.alert(t('healthcare.reminders.savedTitle'), t(notificationScheduled ? 'healthcare.reminders.savedBody' : 'healthcare.reminders.savedWithoutNotification'));
    } catch (error) {
      Alert.alert(t('healthcare.reminders.errorTitle'), reminderErrorText(error));
    } finally {
      setSaving(false);
    }
  };

  const removeReminder = async (id: string) => {
    try {
      await deleteReminder(id);
      const notificationId = await getNotificationId(id);
      if (notificationId) await cancelReminderNotification(notificationId);
      await forgetNotificationId(id);
      if (editingId === id) resetReminderForm();
      await loadReminders();
    } catch (error) {
      Alert.alert(t('healthcare.reminders.errorTitle'), reminderErrorText(error));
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
      ],
    );
  };

  const saveEmergencyContact = async () => {
    const name = contactName.trim();
    const phone = contactPhone.trim();
    const digits = phone.replace(/\D/g, '');
    if (!name || digits.length < 7 || digits.length > 15) {
      Alert.alert(t('healthcare.emergency.errorTitle'), t('healthcare.emergency.contactValidation'));
      return;
    }
    setContactSaving(true);
    try {
      const nextPriority = contacts.reduce((max, item) => Math.max(max, item.priority), 0) + 1;
      await createEmergencyContact({
        full_name: name,
        relationship: null,
        phone,
        priority: Math.min(nextPriority, 10),
      });
      setContactName('');
      setContactPhone('');
      await loadContacts();
      Alert.alert(t('healthcare.emergency.savedTitle'), t('healthcare.emergency.savedBody'));
    } catch (error) {
      Alert.alert(t('healthcare.emergency.errorTitle'), contactErrorText(error));
    } finally {
      setContactSaving(false);
    }
  };

  const removeEmergencyContact = async (id: string) => {
    try {
      await deleteEmergencyContact(id);
      await loadContacts();
    } catch (error) {
      Alert.alert(t('healthcare.emergency.errorTitle'), contactErrorText(error));
    }
  };

  const confirmRemoveContact = (id: string) => {
    Alert.alert(
      t('healthcare.emergency.removeTitle'),
      t('healthcare.emergency.removeBody'),
      [
        { text: t('healthcare.emergency.cancel'), style: 'cancel' },
        {
          text: t('healthcare.emergency.confirmRemove'),
          style: 'destructive',
          onPress: () => removeEmergencyContact(id),
        },
      ],
    );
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
              console.warn('Could not open the dialer', error);
            });
          },
        },
      ],
    );
  };

  const renderSignInGate = (noteKey: string) => (
    <View
      style={{
        marginTop: 14,
        borderWidth: 2,
        borderColor: colors.border,
        borderRadius: 16,
        padding: 14,
        backgroundColor: colors.surface,
      }}
    >
      <AppText variant="label">{t('profile.guestBadge')}</AppText>
      <AppText style={{ marginTop: 4 }}>{t(noteKey)}</AppText>
      <BigButton label={t('auth.signIn')} variant="secondary" onPress={() => router.push('/signin')} />
    </View>
  );

  const renderLoadState = (
    state: LoadState,
    errorText: string,
    onRetry: () => void,
    loadingKey: string,
    errorKey: string,
  ) => {
    if (state === 'loading') {
      return (
        <View style={{ marginTop: 14, alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
          <AppText style={{ marginTop: 8 }}>{t(loadingKey)}</AppText>
        </View>
      );
    }
    if (state === 'error') {
      return (
        <View style={{ marginTop: 14 }}>
          <AppText>{t(errorKey)}</AppText>
          {errorText ? <AppText style={{ marginTop: 4 }}>{errorText}</AppText> : null}
          <BigButton label={t('common.retry')} icon="↻" variant="secondary" onPress={onRetry} />
        </View>
      );
    }
    return null;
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
          <BigButton label={t('healthcare.routines.title')} icon="✓" variant="secondary" onPress={() => setPage('routines')} />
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

      {page === 'routines' ? (
        <>
          <BigButton label={t('healthcare.back')} icon="←" variant="secondary" onPress={() => setPage('home')} />
          <AppText variant="label" style={{ marginTop: 12 }}>{t('healthcare.routines.title')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('healthcare.routines.intro')}</AppText>
          {status !== 'authenticated' ? renderSignInGate('healthcare.routines.signInRequired') : <>
            <TextInput accessibilityLabel={t('healthcare.routines.name')} value={routineTitle} onChangeText={setRoutineTitle} placeholder={t('healthcare.routines.name')} placeholderTextColor={colors.text} style={fieldStyle} maxLength={200} />
            <TextInput accessibilityLabel={t('healthcare.routines.time')} value={routineTime} onChangeText={setRoutineTime} placeholder="HH:MM" placeholderTextColor={colors.text} keyboardType="numbers-and-punctuation" style={fieldStyle} maxLength={5} />
            {(['daily', 'weekly'] as const).map((item) => <BigButton key={item} label={t(`healthcare.routines.${item}`)} selected={routineFrequency === item} variant="secondary" onPress={() => setRoutineFrequency(item)} />)}
            <BigButton label={routineEditingId ? t('healthcare.routines.update') : t('healthcare.routines.save')} disabled={routineSaving} onPress={saveRoutine} />
            {routineEditingId ? <BigButton label={t('healthcare.routines.cancel')} variant="secondary" onPress={() => { setRoutineEditingId(null); setRoutineTitle(''); setRoutineTime(''); }} /> : null}
            {routineState === 'loading' ? <AppText style={{ marginTop: 8 }}>{t('healthcare.routines.loading')}</AppText> : null}
            {routineState === 'error' ? <><AppText style={{ marginTop: 8 }}>{t('healthcare.routines.loadError')}</AppText><BigButton label={t('common.retry')} variant="secondary" onPress={() => { void loadCareHistory(); }} /></> : null}
            {routineState === 'ready' && routines.length === 0 ? <AppText style={{ marginTop: 8 }}>{t('healthcare.routines.empty')}</AppText> : null}
            {routineState === 'ready' ? routines.map((routine) => <View key={routine.id} style={{ marginTop: 10, padding: 12, borderWidth: 2, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface }}>
              <AppText variant="label">{routine.title}</AppText><AppText>{routine.scheduled_time} · {t(`healthcare.routines.${routine.frequency}`)}</AppText>
              <BigButton label={t('healthcare.routines.complete')} onPress={() => { void completeRoutine(routine); }} />
              <BigButton label={t('healthcare.routines.edit')} variant="secondary" onPress={() => { setRoutineEditingId(routine.id); setRoutineTitle(routine.title); setRoutineTime(routine.scheduled_time); setRoutineFrequency(routine.frequency); }} />
              <BigButton label={t('healthcare.routines.remove')} variant="secondary" onPress={() => { Alert.alert(t('healthcare.routines.remove'), t('healthcare.routines.removeConfirm'), [{ text: t('healthcare.reminders.cancel'), style: 'cancel' }, { text: t('healthcare.routines.remove'), style: 'destructive', onPress: () => { void deleteRoutine(routine.id).then(loadCareHistory).catch(() => Alert.alert(t('healthcare.routines.title'), t('healthcare.routines.actionError'))); } }]); }} />
            </View>) : null}
            <AppText variant="label" style={{ marginTop: 20 }}>{t('healthcare.routines.wellnessTitle')}</AppText>
            {(['good', 'okay', 'low'] as const).map((mood) => <BigButton key={mood} label={t(`healthcare.routines.moods.${mood}`)} selected={wellnessMood === mood} variant="secondary" onPress={() => setWellnessMood(mood)} />)}
            <BigButton label={t('healthcare.routines.wellnessSave')} disabled={!wellnessMood} onPress={() => { void submitWellness(); }} />
            <AppText variant="label" style={{ marginTop: 16 }}>{t('healthcare.routines.wellnessHistory')}</AppText>
            {careHistoryState === 'ready' && wellness.length === 0 ? <AppText>{t('healthcare.routines.historyEmpty')}</AppText> : null}
            {wellness.map((item) => <AppText key={item.id} style={{ marginTop: 5 }}>{t(`healthcare.routines.moods.${item.mood}`)} · {new Date(item.recorded_at).toLocaleString()}</AppText>)}
            <AppText variant="label" style={{ marginTop: 16 }}>{t('healthcare.routines.eventHistory')}</AppText>
            {careHistoryState === 'ready' && careEvents.length === 0 ? <AppText>{t('healthcare.routines.historyEmpty')}</AppText> : null}
            {careEvents.map((event) => <AppText key={event.id} style={{ marginTop: 5 }}>{t(`healthcare.routines.events.${event.event_type}`)} · {new Date(event.occurred_at).toLocaleString()}</AppText>)}
          </>}
        </>
      ) : null}

      {page === 'reminders' ? (
        <>
          <BigButton label={t('healthcare.back')} icon="←" variant="secondary" onPress={() => setPage('home')} />
          <AppText variant="label" style={{ marginTop: 12 }}>{t('healthcare.reminders.title')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('healthcare.reminders.intro')}</AppText>

          {status !== 'authenticated' ? (
            renderSignInGate('healthcare.reminders.signInRequired')
          ) : (
            <>
              <AppText variant="label" style={{ marginTop: 12 }}>
                {editingId ? t('healthcare.reminders.editTitle') : t('healthcare.reminders.newTitle')}
              </AppText>
              <AppText variant="label" style={{ marginTop: 10 }}>{t('healthcare.reminders.kindTitle')}</AppText>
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
                maxLength={200}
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
                    maxLength={10}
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
                maxLength={5}
                style={fieldStyle}
              />
              <BigButton
                label={editingId ? t('healthcare.reminders.update') : t('healthcare.reminders.add')}
                icon={editingId ? '✓' : '＋'}
                disabled={saving}
                onPress={saveReminder}
              />
              {editingId ? (
                <BigButton
                  label={t('healthcare.reminders.cancelEdit')}
                  variant="secondary"
                  onPress={resetReminderForm}
                />
              ) : null}
              <AppText style={{ marginTop: 8 }}>{t('healthcare.reminders.privacy')}</AppText>

              <AppText variant="label" style={{ marginTop: 18 }}>{t('healthcare.reminders.savedTitle')}</AppText>
              {renderLoadState(
                remindersState,
                remindersError,
                () => { void loadReminders(); },
                'healthcare.reminders.loading',
                'healthcare.reminders.loadError',
              )}
              {remindersState === 'ready' && reminders.length === 0 ? (
                <AppText style={{ marginTop: 6 }}>{t('healthcare.reminders.empty')}</AppText>
              ) : null}
              {remindersState === 'ready'
                ? reminders.map((reminder) => (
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
                        {t(`healthcare.reminders.kinds.${reminder.kind}`)} · {reminder.reminder_time}
                        {reminder.frequency === 'once'
                          ? ` · ${reminder.reminder_date}`
                          : ` · ${t('healthcare.reminders.frequencies.daily')}`}
                      </AppText>
                      <BigButton
                        label={t('healthcare.reminders.edit')}
                        icon="✏️"
                        variant="secondary"
                        onPress={() => beginEdit(reminder)}
                      />
                      <BigButton
                        label={t('healthcare.reminders.remove')}
                        icon="🗑️"
                        variant="secondary"
                        onPress={() => confirmRemoveReminder(reminder.id)}
                      />
                    </View>
                  ))
                : null}
            </>
          )}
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

          {status !== 'authenticated' ? (
            renderSignInGate('healthcare.emergency.signInRequired')
          ) : (
            <>
              <AppText style={{ marginTop: 6 }}>{t('healthcare.emergency.accountNote')}</AppText>
              <TextInput
                accessibilityLabel={t('healthcare.emergency.name')}
                value={contactName}
                onChangeText={setContactName}
                placeholder={t('healthcare.emergency.name')}
                placeholderTextColor={colors.text}
                maxLength={160}
                style={fieldStyle}
              />
              <TextInput
                accessibilityLabel={t('healthcare.emergency.phone')}
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder={t('healthcare.emergency.phone')}
                placeholderTextColor={colors.text}
                keyboardType="phone-pad"
                maxLength={20}
                style={fieldStyle}
              />
              <BigButton
                label={t('healthcare.emergency.saveContact')}
                icon="💾"
                disabled={contactSaving}
                onPress={saveEmergencyContact}
              />

              {renderLoadState(
                contactsState,
                contactsError,
                () => { void loadContacts(); },
                'healthcare.emergency.loading',
                'healthcare.emergency.loadError',
              )}
              {contactsState === 'ready' && contacts.length === 0 ? (
                <AppText style={{ marginTop: 6 }}>{t('healthcare.emergency.empty')}</AppText>
              ) : null}
              {contactsState === 'ready'
                ? contacts.map((contact) => (
                    <View
                      key={contact.id}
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
                      <AppText variant="label">
                        {t('healthcare.emergency.savedContact', { name: contact.full_name, phone: contact.phone })}
                      </AppText>
                      <BigButton
                        label={t('healthcare.emergency.callTrusted', { name: contact.full_name })}
                        icon="📞"
                        variant="secondary"
                        onPress={() => openDialer(contact.phone, contact.full_name)}
                      />
                      <BigButton
                        label={t('healthcare.emergency.removeContact')}
                        icon="🗑️"
                        variant="secondary"
                        onPress={() => confirmRemoveContact(contact.id)}
                      />
                    </View>
                  ))
                : null}
            </>
          )}
          <AppText style={{ marginTop: 10 }}>{t('healthcare.emergency.locationAdvice')}</AppText>
        </>
      ) : null}
    </Screen>
  );
}

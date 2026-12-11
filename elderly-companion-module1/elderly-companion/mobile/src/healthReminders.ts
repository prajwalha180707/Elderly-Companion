import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const STORAGE_KEY = 'elderly-companion.health-reminders.v1';
const ANDROID_CHANNEL_ID = 'health-reminders';

export type ReminderKind = 'medicine' | 'appointment' | 'checkup';
export type ReminderFrequency = 'once' | 'daily';

export interface HealthReminder {
  id: string;
  kind: ReminderKind;
  label: string;
  time: string;
  date: string;
  frequency: ReminderFrequency;
  notificationId: string;
}

export interface ReminderInput {
  kind: ReminderKind;
  label: string;
  time: string;
  date: string;
  frequency: ReminderFrequency;
}

export interface ReminderNotificationCopy {
  title: string;
  body: string;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function isReminder(value: unknown): value is HealthReminder {
  if (!value || typeof value !== 'object') return false;
  const reminder = value as Record<string, unknown>;
  return typeof reminder.id === 'string'
    && (reminder.kind === 'medicine' || reminder.kind === 'appointment' || reminder.kind === 'checkup')
    && typeof reminder.label === 'string'
    && typeof reminder.time === 'string'
    && typeof reminder.date === 'string'
    && (reminder.frequency === 'once' || reminder.frequency === 'daily')
    && typeof reminder.notificationId === 'string';
}

export async function getHealthReminders(): Promise<HealthReminder[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (stored === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    throw new Error('healthcare.reminders.errors.invalidData');
  }
  if (!Array.isArray(parsed) || !parsed.every(isReminder)) {
    throw new Error('healthcare.reminders.errors.invalidData');
  }
  return parsed;
}

function parseLocalDate(date: string, time: string): Date {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!dateMatch || !timeMatch) {
    throw new Error('healthcare.reminders.errors.invalidDateTime');
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const target = new Date(year, month - 1, day, hour, minute, 0, 0);

  if (
    target.getFullYear() !== year
    || target.getMonth() !== month - 1
    || target.getDate() !== day
    || target <= new Date()
  ) {
    throw new Error('healthcare.reminders.errors.futureDate');
  }
  return target;
}

async function ensureNotificationPermission(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Health reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted
    ? current
    : await Notifications.requestPermissionsAsync();

  if (!permission.granted) {
    throw new Error('healthcare.reminders.errors.permission');
  }
}

function createTrigger(input: ReminderInput): Notifications.NotificationTriggerInput {
  if (input.frequency === 'once') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: parseLocalDate(input.date, input.time),
      channelId: ANDROID_CHANNEL_ID,
    };
  }

  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(input.time);
  if (!timeMatch) {
    throw new Error('healthcare.reminders.errors.invalidTime');
  }
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  if (Platform.OS === 'android') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: ANDROID_CHANNEL_ID,
    };
  }

  return {
    type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
    hour,
    minute,
    repeats: true,
  };
}

export async function addHealthReminder(
  input: ReminderInput,
  notificationCopy: ReminderNotificationCopy
): Promise<HealthReminder[]> {
  const label = input.label.trim();
  if (!label) throw new Error('healthcare.reminders.errors.nameRequired');
  if (input.frequency !== 'once' && input.frequency !== 'daily') {
    throw new Error('healthcare.reminders.errors.frequencyRequired');
  }

  const trigger = createTrigger({ ...input, label });
  await ensureNotificationPermission();

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: notificationCopy.title,
      body: notificationCopy.body,
      data: { screen: 'healthcare' },
    },
    trigger,
  });

  const reminder: HealthReminder = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    notificationId,
  };

  try {
    const reminders = await getHealthReminders();
    const updated = [...reminders, reminder];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (error) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (cancelError) {
      console.warn('Could not cancel an unsaved health reminder notification', cancelError);
    }
    throw error;
  }
}

export async function deleteHealthReminder(id: string): Promise<HealthReminder[]> {
  const reminders = await getHealthReminders();
  const reminder = reminders.find((item) => item.id === id);
  if (!reminder) throw new Error('healthcare.reminders.errors.notFound');

  await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);
  const updated = reminders.filter((item) => item.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

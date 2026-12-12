import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

/**
 * Device-side notification scheduling for care reminders.
 *
 * The reminder record itself is owned by the backend (`/care/reminders`).
 * This module only schedules the local Android/iOS notification and keeps a
 * small device-local map from a backend reminder id to the notification id so
 * the notification can be cancelled when the reminder is removed.
 */

const MAP_KEY = 'elderly-companion.reminder-notifications.v1';
const ANDROID_CHANNEL_ID = 'health-reminders';

export type ReminderKind = 'medicine' | 'appointment' | 'checkup';
export type ReminderFrequency = 'once' | 'daily';

export interface ReminderSchedule {
  kind: ReminderKind;
  label: string;
  /** Time in 24-hour HH:MM format. */
  time: string;
  /** Date in YYYY-MM-DD format. Required when the frequency is `once`. */
  date: string | null;
  frequency: ReminderFrequency;
}

export interface ReminderNotificationCopy {
  title: string;
  body: string;
}

type NotificationMap = Record<string, string>;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function loadMap(): Promise<NotificationMap> {
  const raw = await AsyncStorage.getItem(MAP_KEY);
  if (raw === null) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const map: NotificationMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') map[key] = value;
    }
    return map;
  } catch {
    return {};
  }
}

async function saveMap(map: NotificationMap): Promise<void> {
  await AsyncStorage.setItem(MAP_KEY, JSON.stringify(map));
}

export async function rememberNotificationId(
  reminderId: string,
  notificationId: string,
): Promise<void> {
  const map = await loadMap();
  map[reminderId] = notificationId;
  await saveMap(map);
}

export async function getNotificationId(reminderId: string): Promise<string | null> {
  const map = await loadMap();
  return map[reminderId] ?? null;
}

export async function getReminderNotificationMap(): Promise<NotificationMap> {
  return loadMap();
}

export async function forgetNotificationId(reminderId: string): Promise<void> {
  const map = await loadMap();
  if (!(reminderId in map)) return;
  delete map[reminderId];
  await saveMap(map);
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

function createTrigger(input: ReminderSchedule): Notifications.NotificationTriggerInput {
  if (input.frequency === 'once') {
    if (!input.date) {
      throw new Error('healthcare.reminders.errors.invalidDateTime');
    }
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

/** Schedules a local notification and returns its notification id. */
export async function scheduleReminderNotification(
  input: ReminderSchedule,
  copy: ReminderNotificationCopy,
): Promise<string> {
  const label = input.label.trim();
  if (!label) throw new Error('healthcare.reminders.errors.nameRequired');

  const trigger = createTrigger({ ...input, label });
  await ensureNotificationPermission();

  return Notifications.scheduleNotificationAsync({
    content: {
      title: copy.title,
      body: copy.body,
      data: { screen: 'healthcare' },
    },
    trigger,
  });
}

export async function cancelReminderNotification(notificationId: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn('Could not cancel a reminder notification', error);
  }
}

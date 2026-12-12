import { authorizedRequest } from './account';

/**
 * Elderly Care records owned by the authenticated user.
 *
 * All records are stored in PostgreSQL through the FastAPI backend under
 * `/api/v1/care/...` and `/api/v1/family/emergency-contacts`. Nothing is seeded
 * or fabricated on the device: an empty account shows an empty list.
 */

export type ReminderKind = 'medicine' | 'appointment' | 'checkup';
export type ReminderFrequency = 'once' | 'daily';
export type DailyRoutine = { id: string; title: string; description: string | null; scheduled_time: string; frequency: 'daily' | 'weekly'; is_active: boolean; created_at: string; updated_at: string };
export type WellnessCheckIn = { id: string; mood: 'good' | 'okay' | 'low'; note: string | null; recorded_at: string };
export type CareEvent = { id: string; event_type: 'reminder_done' | 'reminder_skipped' | 'routine_done'; resource_id: string; occurred_at: string; note: string | null };

export const listRoutines = () => authorizedRequest<DailyRoutine[]>('/care/routines');
export const createRoutine = (input: { title: string; description?: string | null; scheduled_time: string; frequency: 'daily' | 'weekly' }) => authorizedRequest<DailyRoutine>('/care/routines', { method: 'POST', body: JSON.stringify(input) });
export const updateRoutine = (id: string, input: Partial<{ title: string; description: string | null; scheduled_time: string; frequency: 'daily' | 'weekly'; is_active: boolean }>) => authorizedRequest<DailyRoutine>(`/care/routines/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const deleteRoutine = (id: string) => authorizedRequest<void>(`/care/routines/${id}`, { method: 'DELETE' });
export const listWellness = () => authorizedRequest<WellnessCheckIn[]>('/care/wellness');
export const createWellness = (mood: WellnessCheckIn['mood']) => authorizedRequest<WellnessCheckIn>('/care/wellness', { method: 'POST', body: JSON.stringify({ mood }) });
export const listCareEvents = () => authorizedRequest<CareEvent[]>('/care/events?limit=100');
export const createCareEvent = (event_type: CareEvent['event_type'], resource_id: string) => authorizedRequest<CareEvent>('/care/events', { method: 'POST', body: JSON.stringify({ event_type, resource_id }) });

export type CareReminder = {
  id: string;
  kind: ReminderKind;
  label: string;
  /** 24-hour HH:MM. */
  reminder_time: string;
  /** ISO date (YYYY-MM-DD) or null for a daily reminder. */
  reminder_date: string | null;
  frequency: ReminderFrequency;
  created_at: string;
  updated_at: string;
};

export type CareReminderInput = {
  kind: ReminderKind;
  label: string;
  reminder_time: string;
  reminder_date: string | null;
  frequency: ReminderFrequency;
};

export type EmergencyContact = {
  id: string;
  full_name: string;
  relationship: string | null;
  phone: string;
  priority: number;
  created_at: string;
  updated_at: string;
};

export type EmergencyContactInput = {
  full_name: string;
  relationship: string | null;
  phone: string;
  priority: number;
};

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidReminderTime(value: string): boolean {
  return TIME_PATTERN.test(value.trim());
}

export function isValidReminderDate(value: string): boolean {
  const trimmed = value.trim();
  if (!DATE_PATTERN.test(trimmed)) return false;
  const [year, month, day] = trimmed.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year
    && parsed.getMonth() === month - 1
    && parsed.getDate() === day
  );
}

export function listReminders(): Promise<CareReminder[]> {
  return authorizedRequest<CareReminder[]>('/care/reminders');
}

export function createReminder(input: CareReminderInput): Promise<CareReminder> {
  return authorizedRequest<CareReminder>('/care/reminders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateReminder(
  id: string,
  input: Partial<CareReminderInput>,
): Promise<CareReminder> {
  return authorizedRequest<CareReminder>(`/care/reminders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteReminder(id: string): Promise<void> {
  return authorizedRequest<void>(`/care/reminders/${id}`, { method: 'DELETE' });
}

export function listEmergencyContacts(): Promise<EmergencyContact[]> {
  return authorizedRequest<EmergencyContact[]>('/family/emergency-contacts');
}

export function createEmergencyContact(input: EmergencyContactInput): Promise<EmergencyContact> {
  return authorizedRequest<EmergencyContact>('/family/emergency-contacts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateEmergencyContact(
  id: string,
  input: Partial<EmergencyContactInput>,
): Promise<EmergencyContact> {
  return authorizedRequest<EmergencyContact>(`/family/emergency-contacts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteEmergencyContact(id: string): Promise<void> {
  return authorizedRequest<void>(`/family/emergency-contacts/${id}`, { method: 'DELETE' });
}

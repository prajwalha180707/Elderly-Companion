import { authorizedRequest } from '../account/accountApi';

/** Typed access to the authenticated Elderly Care endpoints. */

export type Medication = {
  id: string;
  name: string;
  dosage: string | null;
  instructions: string | null;
  frequency: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Appointment = {
  id: string;
  doctor_id: string | null;
  facility_id: string | null;
  title: string;
  scheduled_at: string;
  duration_minutes: number;
  location: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  updated_at: string;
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

export type NewMedication = {
  name: string;
  dosage?: string;
  frequency?: string;
};

export type NewAppointment = {
  title: string;
  scheduled_at: string;
  location?: string;
};

export type NewEmergencyContact = {
  full_name: string;
  phone: string;
  relationship?: string;
};

export type DailyRoutine = { id: string; title: string; description: string | null; scheduled_time: string; frequency: 'daily' | 'weekly'; is_active: boolean; created_at: string; updated_at: string };
export type WellnessCheckIn = { id: string; mood: 'good' | 'okay' | 'low'; note: string | null; recorded_at: string };
export type CareEvent = { id: string; event_type: string; resource_id: string; occurred_at: string; note: string | null };

export const listRoutines = () => authorizedRequest<DailyRoutine[]>('/care/routines');
export const createRoutine = (input: { title: string; scheduled_time: string; frequency: 'daily' | 'weekly'; description?: string }) => authorizedRequest<DailyRoutine>('/care/routines', { method: 'POST', body: JSON.stringify(input) });
export const deleteRoutine = (id: string) => authorizedRequest<void>(`/care/routines/${id}`, { method: 'DELETE' });
export const listWellness = () => authorizedRequest<WellnessCheckIn[]>('/care/wellness');
export const createWellness = (mood: WellnessCheckIn['mood']) => authorizedRequest<WellnessCheckIn>('/care/wellness', { method: 'POST', body: JSON.stringify({ mood }) });
export const listCareEvents = () => authorizedRequest<CareEvent[]>('/care/events');
export const createCareEvent = (input: Pick<CareEvent, 'event_type' | 'resource_id'>) => authorizedRequest<CareEvent>('/care/events', { method: 'POST', body: JSON.stringify(input) });

export function listMedications(): Promise<Medication[]> {
  return authorizedRequest<Medication[]>('/care/medications');
}

export function createMedication(input: NewMedication): Promise<Medication> {
  return authorizedRequest<Medication>('/care/medications', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteMedication(id: string): Promise<void> {
  return authorizedRequest<void>(`/care/medications/${id}`, { method: 'DELETE' });
}

export function listAppointments(): Promise<Appointment[]> {
  return authorizedRequest<Appointment[]>('/care/appointments');
}

export function createAppointment(input: NewAppointment): Promise<Appointment> {
  return authorizedRequest<Appointment>('/care/appointments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteAppointment(id: string): Promise<void> {
  return authorizedRequest<void>(`/care/appointments/${id}`, { method: 'DELETE' });
}

export function listEmergencyContacts(): Promise<EmergencyContact[]> {
  return authorizedRequest<EmergencyContact[]>('/family/emergency-contacts');
}

export function createEmergencyContact(
  input: NewEmergencyContact,
): Promise<EmergencyContact> {
  return authorizedRequest<EmergencyContact>('/family/emergency-contacts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteEmergencyContact(id: string): Promise<void> {
  return authorizedRequest<void>(`/family/emergency-contacts/${id}`, {
    method: 'DELETE',
  });
}

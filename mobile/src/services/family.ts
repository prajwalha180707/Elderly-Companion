import { authorizedRequest } from './account';

/**
 * Family Companion records owned by the authenticated user.
 *
 * Contacts, sharing permissions and consent history are stored in PostgreSQL
 * through the FastAPI backend. Nothing is shared with anyone unless the user
 * explicitly grants a permission, and nothing is pre-populated.
 */

export type PermissionKind = 'reminders' | 'wellness' | 'requests' | 'care' | 'profile';

export type FamilyContact = {
  id: string;
  full_name: string;
  relationship: string | null;
  phone: string | null;
  email: string | null;
  is_trusted: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type FamilyContactInput = {
  full_name: string;
  relationship: string | null;
  phone: string;
  is_trusted: boolean;
};

export type SharingPermission = {
  id: string;
  contact_id: string;
  permission: PermissionKind;
  is_granted: boolean;
  granted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FamilyInvitation = { id: string; contact_id: string | null; invited_email: string; status: string; expires_at: string; responded_at: string | null; created_at: string; invitation_token?: string };
export type SharedLink = { owner_id: string; display_name: string | null; permissions: PermissionKind[] };
export type SharedProfile = { full_name: string };
export type SharedReminder = { id: string; label: string; reminder_time: string; reminder_date: string | null; frequency: string; kind: string };
export type SharedWellness = { id: string; mood: 'good' | 'okay' | 'low'; recorded_at: string; note: string | null };
export type SharedCare = { medications: { id: string; name: string; dosage: string | null; frequency: string | null }[]; appointments: { id: string; title: string; scheduled_at: string; status: string }[] };
export type AssistanceRequest = { id: string; user_id: string; title: string; details: string | null; status: 'open' | 'accepted' | 'resolved' | 'cancelled'; responded_by_user_id: string | null; responded_at: string | null; created_at: string; updated_at: string };

export const listSharedLinks = () => authorizedRequest<SharedLink[]>('/family/shared-links');
export const getSharedProfile = (ownerId: string) => authorizedRequest<SharedProfile>(`/family/shared/${ownerId}/profile`);
export const getSharedReminders = (ownerId: string) => authorizedRequest<SharedReminder[]>(`/family/shared/${ownerId}/reminders`);
export const getSharedWellness = (ownerId: string) => authorizedRequest<SharedWellness[]>(`/family/shared/${ownerId}/wellness`);
export const getSharedCare = (ownerId: string) => authorizedRequest<SharedCare>(`/family/shared/${ownerId}/care`);
export const listMyAssistanceRequests = () => authorizedRequest<AssistanceRequest[]>('/family/assistance-requests');
export const createAssistanceRequest = (input: { title: string; details?: string }) => authorizedRequest<AssistanceRequest>('/family/assistance-requests', { method: 'POST', body: JSON.stringify(input) });
export const cancelAssistanceRequest = (id: string) => authorizedRequest<AssistanceRequest>(`/family/assistance-requests/${id}/cancel`, { method: 'POST' });
export const getSharedRequests = (ownerId: string) => authorizedRequest<AssistanceRequest[]>(`/family/shared/${ownerId}/requests`);
export const updateSharedRequest = (ownerId: string, requestId: string, status: 'accepted' | 'resolved') => authorizedRequest<AssistanceRequest>(`/family/shared/${ownerId}/requests/${requestId}`, { method: 'PATCH', body: JSON.stringify({ status }) });

export function listContacts(): Promise<FamilyContact[]> {
  return authorizedRequest<FamilyContact[]>('/family/contacts');
}

export function createContact(input: FamilyContactInput): Promise<FamilyContact> {
  return authorizedRequest<FamilyContact>('/family/contacts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateContact(
  id: string,
  input: Partial<FamilyContactInput>,
): Promise<FamilyContact> {
  return authorizedRequest<FamilyContact>(`/family/contacts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteContact(id: string): Promise<void> {
  return authorizedRequest<void>(`/family/contacts/${id}`, { method: 'DELETE' });
}

export function listPermissions(): Promise<SharingPermission[]> {
  return authorizedRequest<SharingPermission[]>('/family/permissions');
}

export function createPermission(input: {
  contact_id: string;
  permission: PermissionKind;
  is_granted: boolean;
}): Promise<SharingPermission> {
  return authorizedRequest<SharingPermission>('/family/permissions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updatePermission(
  id: string,
  isGranted: boolean,
): Promise<SharingPermission> {
  return authorizedRequest<SharingPermission>(`/family/permissions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_granted: isGranted }),
  });
}

export function listInvitations(): Promise<FamilyInvitation[]> {
  return authorizedRequest<FamilyInvitation[]>('/family/invitations');
}

export function createInvitation(input: { invited_email: string; contact_id?: string }): Promise<FamilyInvitation> {
  return authorizedRequest<FamilyInvitation>('/family/invitations', { method: 'POST', body: JSON.stringify(input) });
}

export function respondToInvitation(invitation_token: string, accept: boolean): Promise<FamilyInvitation> {
  return authorizedRequest<FamilyInvitation>(`/family/invitations/${accept ? 'accept' : 'reject'}`, { method: 'POST', body: JSON.stringify({ invitation_token }) });
}

export function cancelInvitation(id: string): Promise<void> {
  return authorizedRequest<void>(`/family/invitations/${id}/cancel`, { method: 'POST' });
}

/** Appends an immutable consent decision alongside the permission change. */
export function recordConsent(input: {
  contact_id: string;
  consent_type: PermissionKind;
  is_granted: boolean;
}): Promise<void> {
  return authorizedRequest<void>('/family/consent-records', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

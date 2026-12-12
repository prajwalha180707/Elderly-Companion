import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Share, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { Screen } from '../src/components/Screen';
import { useAccount } from '../src/context/AccountContext';
import { ApiError } from '../src/services/api';
import {
  createContact,
  createPermission,
  deleteContact,
  listContacts,
  listPermissions,
  updateContact,
  updatePermission,
  listInvitations,
  createInvitation,
  respondToInvitation,
  cancelInvitation,
  listSharedLinks,
  getSharedCare,
  getSharedProfile,
  getSharedReminders,
  getSharedWellness,
  getSharedRequests,
  updateSharedRequest,
  listMyAssistanceRequests,
  createAssistanceRequest,
  cancelAssistanceRequest,
  type FamilyContact,
  type SharedLink,
  type AssistanceRequest,
  type PermissionKind,
  type SharingPermission,
} from '../src/services/family';
import { useTheme } from '../src/theme/useTheme';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

const PERMISSION_KINDS: readonly PermissionKind[] = ['reminders', 'wellness', 'care', 'requests', 'profile'];

const PERMISSION_LABEL_KEYS: Record<PermissionKind, string> = {
  reminders: 'family.permissionReminders',
  wellness: 'family.permissionWellness',
  care: 'family.permissionCare',
  requests: 'family.permissionRequests',
  profile: 'family.permissionProfile',
};

function normalizeInternationalPhone(value: string): string | null {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!/^\+?[0-9\s().-]+$/.test(trimmed)) {
    return null;
  }
  if (trimmed.startsWith('+') && !trimmed.slice(1).includes('+') && digits.length >= 7 && digits.length <= 15) {
    return `+${digits}`;
  }
  return !trimmed.startsWith('+') && digits.length === 10 ? `+91${digits}` : null;
}

const ERROR_KEYS: Record<string, string> = {
  network_error: 'auth.errorNetwork',
  not_found: 'family.errors.notFound',
};

export default function Family() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { status } = useAccount();
  const router = useRouter();

  const [contacts, setContacts] = useState<FamilyContact[]>([]);
  const [contactsState, setContactsState] = useState<LoadState>('idle');
  const [contactsError, setContactsError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [isTrusted, setIsTrusted] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<SharingPermission[]>([]);
  const [permissionsState, setPermissionsState] = useState<LoadState>('idle');
  const [permissionsError, setPermissionsError] = useState('');
  const [permissionSaving, setPermissionSaving] = useState<PermissionKind | null>(null);
  const [invitations, setInvitations] = useState<Awaited<ReturnType<typeof listInvitations>>>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [responseToken, setResponseToken] = useState('');
  const [invitationBusy, setInvitationBusy] = useState(false);
  const [sharedLinks, setSharedLinks] = useState<SharedLink[]>([]);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [sharedContent, setSharedContent] = useState<{ profile?: Awaited<ReturnType<typeof getSharedProfile>>; reminders?: Awaited<ReturnType<typeof getSharedReminders>>; wellness?: Awaited<ReturnType<typeof getSharedWellness>>; care?: Awaited<ReturnType<typeof getSharedCare>>; requests?: AssistanceRequest[] }>({});
  const [sharedState, setSharedState] = useState<LoadState>('idle');
  const [sharedRetry, setSharedRetry] = useState(0);
  const [sharedError, setSharedError] = useState('');
  const [myRequests, setMyRequests] = useState<AssistanceRequest[]>([]);
  const [requestTitle, setRequestTitle] = useState('');
  const [requestDetails, setRequestDetails] = useState('');
  const [requestSaving, setRequestSaving] = useState(false);

  const errorText = (error: unknown): string => {
    if (error instanceof ApiError && error.code in ERROR_KEYS) {
      return t(ERROR_KEYS[error.code]);
    }
    return t('family.errors.generic');
  };

  const loadContacts = useCallback(async () => {
    setContactsState('loading');
    setContactsError('');
    try {
      const saved = await listContacts();
      setContacts(saved);
      setContactsState('ready');
      setSelectedId((current) =>
        current && saved.some((item) => item.id === current) ? current : saved[0]?.id ?? null,
      );
    } catch (error) {
      setContactsError(errorText(error));
      setContactsState('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  const loadPermissions = useCallback(async () => {
    setPermissionsState('loading');
    setPermissionsError('');
    try {
      setPermissions(await listPermissions());
      setPermissionsState('ready');
    } catch (error) {
      setPermissionsError(errorText(error));
      setPermissionsState('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setContacts([]);
      setPermissions([]);
      setContactsState('idle');
      setPermissionsState('idle');
      setInvitations([]);
      setSharedLinks([]); setSharedId(null); setSharedContent({}); setMyRequests([]);
      return;
    }
    void loadContacts();
    void loadPermissions();
    void listInvitations().then(setInvitations).catch((error: unknown) => console.warn('Could not load invitations', error));
    void listSharedLinks().then((items) => { setSharedLinks(items); setSharedId(items[0]?.owner_id ?? null); }).catch(() => setSharedError(t('family.dashboardError')));
    void listMyAssistanceRequests().then(setMyRequests).catch(() => setSharedError(t('family.dashboardError')));
  }, [status, loadContacts, loadPermissions, t]);

  const reloadMyRequests = async () => { setMyRequests(await listMyAssistanceRequests()); };
  const submitRequest = async () => {
    if (!requestTitle.trim() || requestSaving) return;
    setRequestSaving(true);
    try { await createAssistanceRequest({ title: requestTitle.trim(), ...(requestDetails.trim() ? { details: requestDetails.trim() } : {}) }); setRequestTitle(''); setRequestDetails(''); await reloadMyRequests(); Alert.alert(t('family.requestsTitle'), t('family.requestSaved')); }
    catch { Alert.alert(t('family.requestsTitle'), t('family.dashboardError')); }
    finally { setRequestSaving(false); }
  };

  const updateRequestStatus = async (ownerId: string, requestId: string, next: 'accepted' | 'resolved') => {
    try { await updateSharedRequest(ownerId, requestId, next); const data = await getSharedRequests(ownerId); setSharedContent((current) => ({ ...current, requests: data })); }
    catch { Alert.alert(t('family.requestsTitle'), t('family.dashboardError')); }
  };

  useEffect(() => {
    const link = sharedLinks.find((item) => item.owner_id === sharedId);
    if (!link) { setSharedContent({}); setSharedState('ready'); return; }
    let cancelled = false;
    const next: typeof sharedContent = {};
    setSharedState('loading'); setSharedError(''); setSharedContent({});
    const calls: Promise<void>[] = [];
    if (link.permissions.includes('profile')) calls.push(getSharedProfile(link.owner_id).then((value) => { next.profile = value; }));
    if (link.permissions.includes('reminders')) calls.push(getSharedReminders(link.owner_id).then((value) => { next.reminders = value; }));
    if (link.permissions.includes('wellness')) calls.push(getSharedWellness(link.owner_id).then((value) => { next.wellness = value; }));
    if (link.permissions.includes('care')) calls.push(getSharedCare(link.owner_id).then((value) => { next.care = value; }));
    if (link.permissions.includes('requests')) calls.push(getSharedRequests(link.owner_id).then((value) => { next.requests = value; }));
    void Promise.all(calls).then(() => { if (!cancelled) { setSharedContent(next); setSharedState('ready'); } }).catch(() => { if (!cancelled) { setSharedError(t('family.dashboardError')); setSharedState('error'); } });
    return () => { cancelled = true; };
  }, [sharedLinks, sharedId, sharedRetry, t]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRelationship('');
    setPhone('+91 ');
    setIsTrusted(false);
  };

  const beginEdit = (contact: FamilyContact) => {
    setEditingId(contact.id);
    setName(contact.full_name);
    setRelationship(contact.relationship ?? '');
    setPhone(contact.phone ?? '+91 ');
    setIsTrusted(contact.is_trusted);
  };

  const saveContact = async () => {
    const trimmedName = name.trim();
    const normalizedPhone = normalizeInternationalPhone(phone);
    if (!trimmedName) {
      Alert.alert(t('family.contactTitle'), t('family.validation'));
      return;
    }
    if (!normalizedPhone) {
      Alert.alert(t('family.contactTitle'), t('family.phoneValidation'));
      return;
    }
    const payload = {
      full_name: trimmedName,
      relationship: relationship.trim() === '' ? null : relationship.trim(),
      phone: normalizedPhone,
      is_trusted: isTrusted,
    };
    setSaving(true);
    try {
      if (editingId) {
        await updateContact(editingId, payload);
      } else {
        await createContact(payload);
      }
      resetForm();
      await loadContacts();
      Alert.alert(t('family.contactTitle'), t('family.saved'));
    } catch (error) {
      Alert.alert(t('family.contactTitle'), errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const removeContact = async (id: string) => {
    try {
      await deleteContact(id);
      if (selectedId === id) setSelectedId(null);
      if (editingId === id) resetForm();
      await loadContacts();
      await loadPermissions();
    } catch (error) {
      Alert.alert(t('family.contactTitle'), errorText(error));
    }
  };

  const confirmRemoveContact = (id: string) => {
    Alert.alert(t('family.removeTitle'), t('family.removeBody'), [
      { text: t('family.cancel'), style: 'cancel' },
      {
        text: t('family.confirmRemove'),
        style: 'destructive',
        onPress: () => removeContact(id),
      },
    ]);
  };

  const callContact = (contact: FamilyContact) => {
    const phoneNumber = contact.phone ? normalizeInternationalPhone(contact.phone) : null;
    if (!phoneNumber) {
      Alert.alert(t('family.call'), t('family.noPhone'));
      return;
    }
    Alert.alert(t('family.callConfirmTitle'), t('family.callConfirmText', { name: contact.full_name }), [
      { text: t('family.cancel'), style: 'cancel' },
      {
        text: t('family.call'),
        onPress: () => {
          Linking.openURL(`tel:${phoneNumber}`).catch((error: unknown) => {
            console.warn('Could not open the family member dialer', error);
            Alert.alert(t('family.call'), t('family.callUnavailable'));
          });
        },
      },
    ]);
  };

  const isGranted = (kind: PermissionKind): boolean =>
    permissions.some(
      (item) => item.contact_id === selectedId && item.permission === kind && item.is_granted,
    );

  const togglePermission = async (kind: PermissionKind) => {
    if (!selectedId || permissionSaving) return;
    const next = !isGranted(kind);
    setPermissionSaving(kind);
    try {
      const existing = permissions.find(
        (item) => item.contact_id === selectedId && item.permission === kind,
      );
      if (existing) {
        await updatePermission(existing.id, next);
      } else {
        await createPermission({ contact_id: selectedId, permission: kind, is_granted: next });
      }
      await loadPermissions();
    } catch (error) {
      Alert.alert(t('family.consentTitle'), errorText(error));
    } finally {
      setPermissionSaving(null);
    }
  };

  const sendInvitation = async () => {
    if (!selectedId || !inviteEmail.trim() || invitationBusy) return;
    setInvitationBusy(true);
    try {
      const created = await createInvitation({ invited_email: inviteEmail.trim().toLowerCase(), contact_id: selectedId });
      setInviteToken(created.invitation_token ?? ''); setInviteEmail('');
      setInvitations(await listInvitations());
      Alert.alert(t('family.inviteTitle'), t('family.inviteCreatedText'));
    } catch (error) { Alert.alert(t('family.inviteTitle'), errorText(error)); }
    finally { setInvitationBusy(false); }
  };

  const answerInvitation = async (accept: boolean) => {
    if (!responseToken.trim() || invitationBusy) return;
    setInvitationBusy(true);
    try {
      await respondToInvitation(responseToken.trim(), accept);
      setResponseToken('');
      Alert.alert(t('family.inviteTitle'), t(accept ? 'family.inviteAccepted' : 'family.inviteRejected'));
    } catch (error) { Alert.alert(t('family.inviteTitle'), errorText(error)); }
    finally { setInvitationBusy(false); }
  };

  const revokeInvitation = async (id: string) => {
    try { await cancelInvitation(id); setInvitations(await listInvitations()); }
    catch (error) { Alert.alert(t('family.inviteTitle'), errorText(error)); }
  };

  const callEmergency = () => {
    Alert.alert(t('family.emergency'), t('healthcare.emergency.callNotice'), [
      { text: t('healthcare.emergency.cancel'), style: 'cancel' },
      {
        text: t('healthcare.emergency.openDialer'),
        onPress: () => {
          Linking.openURL('tel:112').catch((error: unknown) => {
            console.warn('Could not open the dialer', error);
            Alert.alert(t('family.emergency'), t('healthcare.emergency.callNotice'));
          });
        },
      },
    ]);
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

  const selectedContact = contacts.find((item) => item.id === selectedId) ?? null;

  return (
    <Screen>
      <AppText variant="title">{t('family.title')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('family.intro')}</AppText>

      {status !== 'authenticated' ? (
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
          <AppText style={{ marginTop: 4 }}>{t('family.signInRequired')}</AppText>
          <BigButton label={t('auth.signIn')} variant="secondary" onPress={() => router.push('/signin')} />
        </View>
      ) : (
        <>
          <AppText variant="label" style={{ marginTop: 18 }}>
            {editingId ? t('family.editTitle') : t('family.contactTitle')}
          </AppText>
          <AppText style={{ marginTop: 4 }}>{t('family.accountNote')}</AppText>
          <AppText style={{ marginTop: 8 }}>{t('family.name')}</AppText>
          <TextInput
            accessibilityLabel={t('family.name')}
            value={name}
            onChangeText={setName}
            placeholder={t('family.name')}
            placeholderTextColor={colors.text}
            maxLength={160}
            style={fieldStyle}
          />
          <AppText style={{ marginTop: 8 }}>{t('family.relationship')}</AppText>
          <TextInput
            accessibilityLabel={t('family.relationship')}
            value={relationship}
            onChangeText={setRelationship}
            placeholder={t('family.relationshipPlaceholder')}
            placeholderTextColor={colors.text}
            maxLength={80}
            style={fieldStyle}
          />
          <AppText style={{ marginTop: 8 }}>{t('family.phone')}</AppText>
          <TextInput
            accessibilityLabel={t('family.phone')}
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 98765 43210"
            placeholderTextColor={colors.text}
            keyboardType="phone-pad"
            maxLength={20}
            style={fieldStyle}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginTop: 10,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              padding: 12,
              backgroundColor: colors.surface,
            }}
          >
            <AppText style={{ flex: 1 }}>{t('family.trustedToggle')}</AppText>
            <Switch
              accessibilityLabel={t('family.trustedToggle')}
              value={isTrusted}
              onValueChange={setIsTrusted}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.surface}
            />
          </View>
          <BigButton
            label={editingId ? t('family.update') : t('family.save')}
            icon={editingId ? '✓' : '＋'}
            disabled={saving}
            onPress={saveContact}
          />
          {editingId ? (
            <BigButton label={t('family.cancelEdit')} variant="secondary" onPress={resetForm} />
          ) : null}

          <AppText variant="label" style={{ marginTop: 18 }}>{t('family.membersTitle')}</AppText>
          {contactsState === 'loading' ? (
            <View style={{ marginTop: 12, alignItems: 'center' }}>
              <ActivityIndicator color={colors.primary} />
              <AppText style={{ marginTop: 8 }}>{t('family.loading')}</AppText>
            </View>
          ) : null}
          {contactsState === 'error' ? (
            <View style={{ marginTop: 12 }}>
              <AppText>{t('family.loadError')}</AppText>
              {contactsError ? <AppText style={{ marginTop: 4 }}>{contactsError}</AppText> : null}
              <BigButton label={t('common.retry')} icon="↻" variant="secondary" onPress={() => { void loadContacts(); }} />
            </View>
          ) : null}
          {contactsState === 'ready' && contacts.length === 0 ? (
            <AppText style={{ marginTop: 6 }}>{t('family.empty')}</AppText>
          ) : null}
          {contactsState === 'ready'
            ? contacts.map((contact) => (
                <View
                  key={contact.id}
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: contact.id === selectedId ? colors.primary : colors.border,
                    borderWidth: 2,
                    borderRadius: 14,
                    padding: 14,
                    marginTop: 8,
                  }}
                >
                  <AppText variant="label">{contact.full_name}</AppText>
                  <AppText style={{ marginTop: 4 }}>
                    {contact.relationship ? `${contact.relationship} · ` : ''}
                    {contact.phone ?? t('family.noPhone')}
                    {contact.is_trusted ? ` · ${t('family.trustedBadge')}` : ''}
                  </AppText>
                  <BigButton
                    label={t('family.call')}
                    icon="☎"
                    disabled={!contact.phone}
                    variant="primary"
                    onPress={() => callContact(contact)}
                  />
                  <BigButton
                    label={t('family.manageSharing')}
                    icon="🔒"
                    variant={contact.id === selectedId ? 'primary' : 'secondary'}
                    selected={contact.id === selectedId}
                    onPress={() => setSelectedId(contact.id)}
                  />
                  <BigButton
                    label={t('family.edit')}
                    icon="✏️"
                    variant="secondary"
                    onPress={() => beginEdit(contact)}
                  />
                  <BigButton
                    label={t('family.remove')}
                    icon="🗑️"
                    variant="secondary"
                    onPress={() => confirmRemoveContact(contact.id)}
                  />
                </View>
              ))
            : null}

          <AppText variant="label" style={{ marginTop: 18 }}>{t('family.inviteTitle')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('family.inviteNote')}</AppText>
          <TextInput accessibilityLabel={t('family.email')} value={inviteEmail} onChangeText={setInviteEmail} placeholder={t('family.email')} placeholderTextColor={colors.text} keyboardType="email-address" autoCapitalize="none" style={fieldStyle} />
          <BigButton label={t('family.invite')} icon="✉️" disabled={invitationBusy || !selectedId || !inviteEmail.trim()} onPress={() => { void sendInvitation(); }} />
          {inviteToken ? <View style={{ marginTop: 8, borderWidth: 2, borderColor: colors.border, borderRadius: 12, padding: 12, backgroundColor: colors.surface }}>
            <AppText variant="label">{t('family.invitationToken')}</AppText>
            <AppText selectable style={{ marginTop: 6 }}>{inviteToken}</AppText>
            <BigButton label={t('family.shareToken')} variant="secondary" onPress={() => { void Share.share({ message: inviteToken }); }} />
          </View> : null}
          {invitations.map((invitation) => <View key={invitation.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8 }}>
            <AppText style={{ flex: 1 }}>{invitation.invited_email} · {invitation.status === 'pending' && Date.parse(invitation.expires_at) <= Date.now() ? t('family.inviteExpired') : t(`family.inviteStatuses.${invitation.status}`)}</AppText>
            {invitation.status === 'pending' && Date.parse(invitation.expires_at) > Date.now() ? <BigButton label={t('family.cancelInvite')} variant="secondary" onPress={() => { void revokeInvitation(invitation.id); }} /> : null}
          </View>)}
          <AppText variant="label" style={{ marginTop: 16 }}>{t('family.respondInviteTitle')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('family.respondInviteText')}</AppText>
          <TextInput accessibilityLabel={t('family.invitationToken')} value={responseToken} onChangeText={setResponseToken} placeholder={t('family.invitationToken')} autoCapitalize="none" style={fieldStyle} />
          <BigButton label={t('family.acceptInvite')} disabled={invitationBusy || !responseToken.trim()} onPress={() => { void answerInvitation(true); }} />
          <BigButton label={t('family.rejectInvite')} variant="secondary" disabled={invitationBusy || !responseToken.trim()} onPress={() => { void answerInvitation(false); }} />

          <AppText variant="label" style={{ marginTop: 20 }}>{t('family.requestsTitle')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('family.requestIntro')}</AppText>
          <TextInput accessibilityLabel={t('family.requestTitle')} value={requestTitle} onChangeText={setRequestTitle} placeholder={t('family.requestTitle')} placeholderTextColor={colors.text} maxLength={160} style={fieldStyle} />
          <TextInput accessibilityLabel={t('family.requestDetails')} value={requestDetails} onChangeText={setRequestDetails} placeholder={t('family.requestDetails')} placeholderTextColor={colors.text} multiline maxLength={2000} style={[fieldStyle, { minHeight: 96, textAlignVertical: 'top' }]} />
          <BigButton label={t('family.newRequest')} disabled={requestSaving || !requestTitle.trim()} onPress={() => { void submitRequest(); }} />
          {myRequests.length === 0 ? <AppText style={{ marginTop: 6 }}>{t('family.requestsEmpty')}</AppText> : myRequests.map((item) => <View key={item.id} style={{ marginTop: 8 }}><AppText variant="label">{item.title} · {t(`family.requestStatuses.${item.status}`)}</AppText>{item.details ? <AppText>{item.details}</AppText> : null}{item.status === 'open' || item.status === 'accepted' ? <BigButton label={t('family.cancelRequest')} variant="secondary" onPress={() => { void cancelAssistanceRequest(item.id).then(reloadMyRequests).catch(() => Alert.alert(t('family.requestsTitle'), t('family.dashboardError'))); }} /> : null}</View>)}

          <AppText variant="label" style={{ marginTop: 22 }}>{t('family.sharedTitle')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('family.sharedIntro')}</AppText>
          {sharedError ? <View><AppText>{sharedError}</AppText><BigButton label={t('common.retry')} variant="secondary" onPress={() => { void listSharedLinks().then(setSharedLinks).catch(() => setSharedError(t('family.dashboardError'))); }} /></View> : null}
          {sharedLinks.length === 0 && !sharedError ? <AppText style={{ marginTop: 6 }}>{t('family.sharedEmpty')}</AppText> : sharedLinks.map((link) => <View key={link.owner_id} style={{ marginTop: 8, padding: 12, borderWidth: 2, borderColor: link.owner_id === sharedId ? colors.primary : colors.border, borderRadius: 12, backgroundColor: colors.surface }}>
            <BigButton label={link.display_name ?? t('family.sharedPrivate')} variant={link.owner_id === sharedId ? 'primary' : 'secondary'} onPress={() => setSharedId(link.owner_id)} />
            <AppText>{t('family.sharedPermissions')}: {link.permissions.map((permission) => t(PERMISSION_LABEL_KEYS[permission])).join(', ') || t('family.sharedNone')}</AppText>
            {link.owner_id === sharedId && sharedState === 'loading' ? <AppText>{t('family.dashboardLoading')}</AppText> : null}
            {link.owner_id === sharedId && sharedState === 'error' ? <><AppText>{t('family.dashboardError')}</AppText><BigButton label={t('common.retry')} variant="secondary" onPress={() => setSharedRetry((count) => count + 1)} /></> : null}
            {link.owner_id === sharedId && sharedContent.profile ? <><AppText variant="label" style={{ marginTop: 8 }}>{t('family.permissionProfile')}</AppText><AppText>{sharedContent.profile.full_name}</AppText></> : null}
            {link.owner_id === sharedId && sharedContent.reminders ? <><AppText variant="label" style={{ marginTop: 8 }}>{t('family.permissionReminders')}</AppText>{sharedContent.reminders.length ? sharedContent.reminders.map((item) => <AppText key={item.id}>{item.label} · {item.reminder_time}</AppText>) : <AppText>{t('family.sharedSectionEmpty')}</AppText>}</> : null}
            {link.owner_id === sharedId && sharedContent.wellness ? <><AppText variant="label" style={{ marginTop: 8 }}>{t('family.permissionWellness')}</AppText>{sharedContent.wellness.length ? sharedContent.wellness.map((item) => <AppText key={item.id}>{t(`healthcare.routines.moods.${item.mood}`)} · {new Date(item.recorded_at).toLocaleDateString()}</AppText>) : <AppText>{t('family.sharedSectionEmpty')}</AppText>}</> : null}
            {link.owner_id === sharedId && sharedContent.care ? <><AppText variant="label" style={{ marginTop: 8 }}>{t('family.permissionCare')}</AppText>{sharedContent.care.medications.map((item) => <AppText key={item.id}>{item.name}{item.dosage ? ` · ${item.dosage}` : ''}</AppText>)}{sharedContent.care.appointments.map((item) => <AppText key={item.id}>{item.title} · {new Date(item.scheduled_at).toLocaleDateString()}</AppText>)}{sharedContent.care.medications.length + sharedContent.care.appointments.length === 0 ? <AppText>{t('family.sharedSectionEmpty')}</AppText> : null}</> : null}
            {link.owner_id === sharedId && sharedContent.requests ? <><AppText variant="label" style={{ marginTop: 8 }}>{t('family.permissionRequests')}</AppText>{sharedContent.requests.map((item) => <View key={item.id}><AppText>{item.title} · {t(`family.requestStatuses.${item.status}`)}</AppText>{item.status === 'open' ? <BigButton label={t('family.acceptRequest')} onPress={() => { void updateRequestStatus(link.owner_id, item.id, 'accepted'); }} /> : null}{item.status === 'open' || item.status === 'accepted' ? <BigButton label={t('family.resolveRequest')} variant="secondary" onPress={() => { void updateRequestStatus(link.owner_id, item.id, 'resolved'); }} /> : null}</View>)}{sharedContent.requests.length === 0 ? <AppText>{t('family.sharedSectionEmpty')}</AppText> : null}</> : null}
          </View>)}

          <AppText variant="label" style={{ marginTop: 18 }}>{t('family.consentTitle')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('family.consentNote')}</AppText>
          {!selectedContact ? (
            <AppText style={{ marginTop: 6 }}>{t('family.sharingSelect')}</AppText>
          ) : (
            <>
              <AppText variant="label" style={{ marginTop: 8 }}>
                {t('family.sharingFor', { name: selectedContact.full_name })}
              </AppText>
              {permissionsState === 'loading' ? (
                <ActivityIndicator style={{ marginTop: 12 }} color={colors.primary} />
              ) : null}
              {permissionsState === 'error' ? (
                <View style={{ marginTop: 8 }}>
                  <AppText>{t('family.sharingLoadError')}</AppText>
                  {permissionsError ? <AppText style={{ marginTop: 4 }}>{permissionsError}</AppText> : null}
                  <BigButton label={t('common.retry')} icon="↻" variant="secondary" onPress={() => { void loadPermissions(); }} />
                </View>
              ) : null}
              {permissionsState === 'ready'
                ? PERMISSION_KINDS.map((kind) => (
                    <View
                      key={kind}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        marginTop: 10,
                        borderWidth: 2,
                        borderColor: colors.border,
                        borderRadius: 12,
                        padding: 12,
                        backgroundColor: colors.surface,
                      }}
                    >
                      <AppText style={{ flex: 1 }}>{t(PERMISSION_LABEL_KEYS[kind])}</AppText>
                      <Switch
                        accessibilityLabel={t(PERMISSION_LABEL_KEYS[kind])}
                        value={isGranted(kind)}
                        disabled={permissionSaving !== null}
                        onValueChange={() => { void togglePermission(kind); }}
                        trackColor={{ true: colors.primary, false: colors.border }}
                        thumbColor={colors.surface}
                      />
                    </View>
                  ))
                : null}
            </>
          )}

          <AppText variant="label" style={{ marginTop: 18 }}>{t('family.privacyTitle')}</AppText>
          <AppText style={{ marginTop: 4 }}>{t('family.privacyText')}</AppText>
          <BigButton label={t('family.emergency')} icon="🆘" onPress={callEmergency} />
        </>
      )}
    </Screen>
  );
}

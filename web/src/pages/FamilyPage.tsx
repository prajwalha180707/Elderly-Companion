import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { FormNotice } from '../components/ui/FormNotice';
import {
  CareIcon,
  ChatIcon,
  FamilyIcon,
  PhoneIcon,
  ShieldIcon,
  UserIcon,
} from '../components/ui/icons';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionCard } from '../components/ui/SectionCard';
import { TextField } from '../components/ui/TextField';
import { useAccount } from '../features/account/useAccount';
import {
  CONSENT_KINDS,
  createFamilyContact,
  createInvitation,
  createPermission,
  deleteFamilyContact,
  listFamilyContacts,
  listInvitations,
  listPermissions,
  updatePermission,
  cancelInvitation,
  respondToInvitation,
  listSharedLinks,
  getSharedCare,
  getSharedProfile,
  getSharedReminders,
  getSharedWellness,
  getSharedRequests,
  updateSharedRequest,
  type SharedLink,
  listMyAssistanceRequests,
  createAssistanceRequest,
  cancelAssistanceRequest,
  type AssistanceRequest,
  type ConsentKind,
  type FamilyContact,
  updateFamilyContact,
} from '../features/family/api';
import { useAsyncData } from '../hooks/useAsyncData';
import { useTranslation } from '../hooks/useTranslation';
import type { TranslationKey } from '../i18n';

const CONSENT_LABEL_KEYS: Record<ConsentKind, TranslationKey> = {
  reminders: 'family.consentReminders',
  wellness: 'family.consentWellness',
  requests: 'family.consentRequests',
  care: 'family.consentCare',
  profile: 'family.consentProfile',
};
const INVITATION_STATUS_KEYS: Record<string, TranslationKey> = {
  pending: 'family.inviteStatus.pending', accepted: 'family.inviteStatus.accepted',
  declined: 'family.inviteStatus.declined', revoked: 'family.inviteStatus.revoked',
  expired: 'family.inviteStatus.expired',
};

function phoneForDialer(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (phone.trim().startsWith('+')) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  return digits;
}

export function FamilyPage() {
  const { t } = useTranslation();
  const account = useAccount();
  const signedIn = account.status === 'authenticated';

  const loadContacts = useCallback(
    () => (signedIn ? listFamilyContacts() : Promise.resolve([])),
    [signedIn],
  );
  const loadPermissions = useCallback(
    () => (signedIn ? listPermissions() : Promise.resolve([])),
    [signedIn],
  );
  const loadInvitations = useCallback(
    () => (signedIn ? listInvitations() : Promise.resolve([])),
    [signedIn],
  );

  const contacts = useAsyncData(signedIn ? loadContacts : null);
  const permissions = useAsyncData(signedIn ? loadPermissions : null);
  const invitations = useAsyncData(signedIn ? loadInvitations : null);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingContact, setEditingContact] = useState<FamilyContact | null>(null);
  const [contactFormOpen, setContactFormOpen] = useState(false);

  async function togglePermission(
    contactId: string,
    kind: ConsentKind,
    granted: boolean,
  ) {
    const key = `${contactId}:${kind}`;
    setBusyKey(key);
    setActionError(null);
    try {
      const existing = (permissions.data ?? []).find(
        (item) => item.contact_id === contactId && item.permission === kind,
      );
      if (existing) {
        await updatePermission(existing.id, granted);
      } else {
        await createPermission({
          contact_id: contactId,
          permission: kind,
          is_granted: granted,
        });
      }
      await permissions.reload();
    } catch {
      setActionError(t('family.consentError'));
    } finally {
      setBusyKey(null);
    }
  }

  function removeContact(id: string) {
    if (!window.confirm(t('family.removeConfirm'))) {
      return;
    }
    setActionError(null);
    void deleteFamilyContact(id)
      .then(async () => {
        await contacts.reload();
        await permissions.reload();
      })
      .catch(() => setActionError(t('family.removeError')));
  }

  return (
    <>
      <PageHeader title={t('nav.family')} description={t('page.family.description')} />

      <div className="flex flex-col gap-8">
        {!signedIn ? (
          <FormNotice tone="info" title={t('family.guestTitle')}>
            <p>{t('family.guestText')}</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/signin" variant="secondary">
                {t('auth.signIn')}
              </ButtonLink>
              <ButtonLink to="/register" variant="secondary">
                {t('auth.createAccount')}
              </ButtonLink>
            </div>
          </FormNotice>
        ) : null}

        {actionError ? (
          <FormNotice tone="error" title={t('family.actionErrorTitle')}>
            {actionError}
          </FormNotice>
        ) : null}

        <section aria-labelledby="connections-heading">
          <h2 id="connections-heading" className="text-2xl font-bold text-ink">
            {t('family.connectionsTitle')}
          </h2>
          <p className="mt-2 max-w-3xl text-lg leading-relaxed text-muted">
            {t('family.connectionsText')}
          </p>

          {contacts.loading ? <p className="mt-4 text-base text-muted">…</p> : null}
          {contacts.error ? (
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-base text-danger">{t('care.loadError')}</p>
              <Button variant="secondary" onClick={() => void contacts.reload()}>
                {t('care.retry')}
              </Button>
            </div>
          ) : null}
          {(contacts.data ?? []).length === 0 && !contacts.loading && !contacts.error ? (
            <p className="mt-4 text-base leading-relaxed text-muted">
              {t('family.contactsEmpty')}
            </p>
          ) : null}

          <ul className="mt-4 grid list-none gap-5 p-0 md:grid-cols-2">
            {(contacts.data ?? []).map((contact) => (
              <li key={contact.id}>
                <div className="flex h-full flex-col gap-4 rounded-card border-2 border-line bg-surface p-6 shadow-card">
                  <div className="flex items-start gap-4">
                    <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <UserIcon className="h-7 w-7" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xl font-bold text-ink">{contact.full_name}</h3>
                      {contact.relationship ? (
                        <p className="text-base text-muted">{contact.relationship}</p>
                      ) : null}
                      <p className="text-base text-muted">
                        {contact.phone ?? t('family.noPhone')}
                      </p>
                    </div>
                  </div>

                  <fieldset className="flex flex-col gap-2">
                    <legend className="text-base font-bold text-ink">
                      {t('family.contactConsentLegend')}
                    </legend>
                    {CONSENT_KINDS.map((kind) => {
                      const record = (permissions.data ?? []).find(
                        (item) =>
                          item.contact_id === contact.id && item.permission === kind,
                      );
                      const checked = record?.is_granted ?? false;
                      const key = `${contact.id}:${kind}`;
                      return (
                        <label
                          key={kind}
                          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-line bg-surface px-3 py-2 text-base font-semibold text-ink"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={busyKey === key}
                            onChange={(event) =>
                              void togglePermission(contact.id, kind, event.target.checked)
                            }
                            className="h-6 w-6 shrink-0 accent-accent"
                          />
                          <span>{t(CONSENT_LABEL_KEYS[kind])}</span>
                        </label>
                      );
                    })}
                  </fieldset>

                  <div className="mt-auto flex flex-wrap gap-3">
                    {contact.phone ? (
                      <a
                        href={`tel:${phoneForDialer(contact.phone)}`}
                        aria-label={`${t('family.call')} ${contact.full_name}`}
                        className="inline-flex min-h-14 items-center justify-center gap-2 rounded-control border-2 border-accent bg-accent px-6 py-3 text-center text-lg font-semibold text-accent-ink"
                      >
                        <PhoneIcon className="h-5 w-5" />
                        {t('family.call')}
                      </a>
                    ) : (
                      <Button variant="accent" disabled aria-label={t('family.noPhone')}>
                        <PhoneIcon className="h-5 w-5" />
                        {t('family.call')}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEditingContact(contact);
                        setContactFormOpen(true);
                      }}
                    >
                      {t('family.editContact')}
                    </Button>
                    <button
                      type="button"
                      className="inline-flex min-h-12 items-center text-base font-semibold text-danger underline"
                      onClick={() => removeContact(contact.id)}
                    >
                      {t('family.removeContact')}
                    </button>
                  </div>
                  {contact.phone ? (
                    <p className="text-sm text-muted">{t('family.callNote')}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          {signedIn ? (
            <details
              className="mt-5 rounded-2xl border-2 border-line p-4"
              open={contactFormOpen || editingContact !== null}
              onToggle={(event) => setContactFormOpen(event.currentTarget.open)}
            >
              <summary className="cursor-pointer text-lg font-semibold text-brand underline">
                {editingContact ? t('family.editContact') : t('family.addContact')}
              </summary>
              <ContactForm
                contact={editingContact}
                onCancel={() => {
                  setEditingContact(null);
                  setContactFormOpen(false);
                }}
                onSaved={async () => {
                  await contacts.reload();
                  setEditingContact(null);
                  setContactFormOpen(false);
                }}
              />
            </details>
          ) : null}
        </section>

        <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
          <SectionCard
            title={t('family.inviteTitle')}
            description={t('family.inviteNote')}
            icon={<FamilyIcon className="h-6 w-6" />}
            tone="accent"
          >
            {signedIn ? (
              <InviteForm contacts={contacts.data ?? []} onSaved={invitations.reload} />
            ) : (
              <p className="text-base leading-relaxed text-muted">
                {t('family.inviteGuest')}
              </p>
            )}

            {(invitations.data ?? []).length > 0 ? (
              <ul className="mt-5 flex list-none flex-col gap-2 p-0">
                {(invitations.data ?? []).map((invitation) => (
                  <li
                    key={invitation.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface p-3"
                  >
                    <span className="break-all text-base font-semibold text-ink">
                      {invitation.invited_email}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">{invitation.status === 'pending' && Date.parse(invitation.expires_at) <= Date.now() ? t('family.inviteExpired') : t(INVITATION_STATUS_KEYS[invitation.status] ?? 'family.invitePending')}</Badge>
                      {invitation.status === 'pending' && Date.parse(invitation.expires_at) > Date.now() ? <Button variant="quiet" onClick={() => void cancelInvitation(invitation.id).then(invitations.reload).catch(() => setActionError(t('family.inviteError')))}>{t('family.cancelInvite')}</Button> : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </SectionCard>

          <SectionCard title={t('family.respondInviteTitle')} description={t('family.respondInviteText')} icon={<ShieldIcon className="h-6 w-6" />}>
            {signedIn ? <InvitationTokenForm onSaved={invitations.reload} /> : <p className="text-base text-muted">{t('family.inviteGuest')}</p>}
          </SectionCard>

          <SectionCard
            title={t('family.requestsTitle')}
            icon={<ChatIcon className="h-6 w-6" />}
          >
            {signedIn ? <OwnerRequests /> : <p className="text-base leading-relaxed text-muted">{t('family.guestText')}</p>}
          </SectionCard>
        </div>

        {signedIn ? <SharedDashboard /> : null}

        <section
          aria-labelledby="family-emergency-heading"
          className="rounded-card border-2 border-accent/30 bg-accent-soft p-6 shadow-card sm:p-8"
        >
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h2
                id="family-emergency-heading"
                className="flex items-center gap-3 text-2xl font-bold text-accent-soft-ink"
              >
                <PhoneIcon className="h-7 w-7" />
                {t('family.emergencyTitle')}
              </h2>
              <p className="mt-2 text-lg leading-relaxed text-ink">
                {t('family.emergencyText')}
              </p>
              <p className="mt-2 flex items-start gap-2 text-base leading-relaxed text-muted">
                <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                {t('family.privacyNote')}
              </p>
            </div>
            <ButtonLink to="/care" variant="accent" className="md:min-w-56">
              <CareIcon className="h-5 w-5" />
              {t('family.emergencyLink')}
            </ButtonLink>
          </div>
        </section>
      </div>
    </>
  );
}

function OwnerRequests() {
  const { t } = useTranslation();
  const [items, setItems] = useState<AssistanceRequest[]>([]);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const reload = useCallback(async () => {
    setLoading(true); setError(false);
    try { setItems(await listMyAssistanceRequests()); } catch { setError(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!title.trim() || busy) return;
    setBusy(true);
    try { await createAssistanceRequest({ title: title.trim(), ...(details.trim() ? { details: details.trim() } : {}) }); setTitle(''); setDetails(''); await reload(); }
    catch { setError(true); } finally { setBusy(false); }
  }
  return <div className="flex flex-col gap-4">
    <p className="text-base leading-relaxed text-muted">{t('family.requestIntro')}</p>
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
      <TextField label={t('family.requestTitle')} name="assistanceTitle" value={title} onChange={(event) => setTitle(event.target.value)} required />
      <label className="flex flex-col gap-1 text-base font-semibold text-ink">{t('family.requestDetails')}<textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={2000} rows={3} className="rounded-control border-2 border-line bg-surface p-3" /></label>
      <Button type="submit" disabled={busy || !title.trim()}>{t('family.newRequest')}</Button>
    </form>
    {loading ? <p className="text-base text-muted">{t('family.dashboardLoading')}</p> : null}
    {error ? <div><p role="alert" className="text-danger">{t('family.dashboardError')}</p><Button variant="secondary" onClick={() => void reload()}>{t('care.retry')}</Button></div> : null}
    {!loading && !error && items.length === 0 ? <p className="text-base text-muted">{t('family.requestsEmpty')}</p> : null}
    {items.map((item) => <div key={item.id} className="rounded-control border border-line p-3"><p className="font-bold">{item.title} <Badge tone="neutral">{t(`family.status.${item.status}`)}</Badge></p>{item.details ? <p className="mt-1 text-muted">{item.details}</p> : null}{item.status === 'open' || item.status === 'accepted' ? <Button className="mt-2" variant="quiet" onClick={() => void cancelAssistanceRequest(item.id).then(reload).catch(() => setError(true))}>{t('family.cancelRequest')}</Button> : null}</div>)}
  </div>;
}

function SharedDashboard() {
  const { t } = useTranslation();
  const [links, setLinks] = useState<SharedLink[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [shared, setShared] = useState<{ profile?: Awaited<ReturnType<typeof getSharedProfile>>; reminders?: Awaited<ReturnType<typeof getSharedReminders>>; wellness?: Awaited<ReturnType<typeof getSharedWellness>>; care?: Awaited<ReturnType<typeof getSharedCare>>; requests?: AssistanceRequest[] }>({});
  const [dataLoading, setDataLoading] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const reload = useCallback(async () => {
    setLoading(true); setError(false);
    try { const result = await listSharedLinks(); setLinks(result); setSelectedId((current) => result.some((item) => item.owner_id === current) ? current : result[0]?.owner_id ?? ''); }
    catch { setError(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  const active = links.find((item) => item.owner_id === selectedId);
  useEffect(() => {
    if (!active) { setShared({}); return; }
    let cancelled = false;
    setDataLoading(true); setError(false); setShared({});
    const tasks: Promise<void>[] = [];
    const next: typeof shared = {};
    if (active.permissions.includes('profile')) tasks.push(getSharedProfile(active.owner_id).then((value) => { next.profile = value; }));
    if (active.permissions.includes('reminders')) tasks.push(getSharedReminders(active.owner_id).then((value) => { next.reminders = value; }));
    if (active.permissions.includes('wellness')) tasks.push(getSharedWellness(active.owner_id).then((value) => { next.wellness = value; }));
    if (active.permissions.includes('care')) tasks.push(getSharedCare(active.owner_id).then((value) => { next.care = value; }));
    if (active.permissions.includes('requests')) tasks.push(getSharedRequests(active.owner_id).then((value) => { next.requests = value; }));
    void Promise.all(tasks).then(() => { if (!cancelled) setShared(next); }).catch(() => { if (!cancelled) setError(true); }).finally(() => { if (!cancelled) setDataLoading(false); });
    return () => { cancelled = true; };
  }, [active, retryCount]);
  async function setRequestStatus(requestId: string, status: 'accepted' | 'resolved') {
    if (!active) return;
    try { await updateSharedRequest(active.owner_id, requestId, status); const refreshed = await getSharedRequests(active.owner_id); setShared((value) => ({ ...value, requests: refreshed })); }
    catch { setError(true); }
  }
  return <SectionCard title={t('family.sharedTitle')} description={t('family.sharedIntro')} icon={<FamilyIcon className="h-6 w-6" />}>
    {loading ? <p>{t('family.dashboardLoading')}</p> : null}
    {error && !active ? <div><p role="alert">{t('family.dashboardError')}</p><Button variant="secondary" onClick={() => void reload()}>{t('care.retry')}</Button></div> : null}
    {!loading && !error && links.length === 0 ? <p className="text-muted">{t('family.sharedEmpty')}</p> : null}
    {links.length > 0 ? <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-2 text-base font-bold">{t('family.sharedSelect')}<select className="min-h-12 rounded-control border-2 border-line bg-surface px-3" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{links.map((link) => <option key={link.owner_id} value={link.owner_id}>{link.display_name ?? t('family.sharedPrivate')}</option>)}</select></label>
      {active ? <p className="text-sm text-muted">{t('family.sharedPermissions')}: {active.permissions.map((item) => t(`family.permission.${item}`)).join(', ') || t('family.sharedNone')}</p> : null}
      {dataLoading ? <p>{t('family.dashboardLoading')}</p> : null}
      {error ? <div><p role="alert" className="text-danger">{t('family.dashboardError')}</p><Button variant="secondary" onClick={() => setRetryCount((count) => count + 1)}>{t('care.retry')}</Button></div> : null}
      {shared.profile ? <section><h3 className="font-bold">{t('family.permission.profile')}</h3><p>{shared.profile.full_name}</p></section> : null}
      {shared.reminders ? <section><h3 className="font-bold">{t('family.permission.reminders')}</h3>{shared.reminders.length ? shared.reminders.map((item) => <p key={item.id}>{item.label} · {item.reminder_time}</p>) : <p>{t('family.sharedSectionEmpty')}</p>}</section> : null}
      {shared.wellness ? <section><h3 className="font-bold">{t('family.permission.wellness')}</h3>{shared.wellness.length ? shared.wellness.map((item) => <p key={item.id}>{t(`family.mood.${item.mood}`)} · {new Date(item.recorded_at).toLocaleDateString()}</p>) : <p>{t('family.sharedSectionEmpty')}</p>}</section> : null}
      {shared.care ? <section><h3 className="font-bold">{t('family.permission.care')}</h3>{shared.care.medications.map((item) => <p key={item.id}>{item.name}{item.dosage ? ` · ${item.dosage}` : ''}</p>)}{shared.care.appointments.map((item) => <p key={item.id}>{item.title} · {new Date(item.scheduled_at).toLocaleDateString()}</p>)}{shared.care.medications.length + shared.care.appointments.length === 0 ? <p>{t('family.sharedSectionEmpty')}</p> : null}</section> : null}
      {shared.requests ? <section><h3 className="font-bold">{t('family.permission.requests')}</h3>{shared.requests.length ? shared.requests.map((item) => <div key={item.id} className="mt-2 rounded-control border border-line p-3"><p>{item.title} · {t(`family.status.${item.status}`)}</p>{item.details ? <p>{item.details}</p> : null}{item.status === 'open' ? <Button className="mt-2" onClick={() => void setRequestStatus(item.id, 'accepted')}>{t('family.acceptRequest')}</Button> : null}{item.status === 'open' || item.status === 'accepted' ? <Button className="mt-2" variant="secondary" onClick={() => void setRequestStatus(item.id, 'resolved')}>{t('family.resolveRequest')}</Button> : null}</div>) : <p>{t('family.sharedSectionEmpty')}</p>}</section> : null}
    </div> : null}
  </SectionCard>;
}

function ContactForm({
  contact,
  onCancel,
  onSaved,
}: {
  contact: FamilyContact | null;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(contact?.full_name ?? '');
  const [relationship, setRelationship] = useState(contact?.relationship ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '+91 ');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(contact?.full_name ?? '');
    setRelationship(contact?.relationship ?? '');
    setPhone(contact?.phone ?? '+91 ');
    setError(null);
  }, [contact]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = phone.replace(/\D/g, '');
    const trimmedPhone = phone.trim();
    const phoneCharactersAreValid = /^\+?[0-9\s().-]+$/.test(trimmedPhone);
    const normalizedPhone = phoneCharactersAreValid && trimmedPhone.startsWith('+')
      && !phone.trim().slice(1).includes('+')
      && digits.length >= 7
      && digits.length <= 15
      ? `+${digits}`
      : phoneCharactersAreValid && !trimmedPhone.startsWith('+') && digits.length === 10
        ? `+91${digits}`
        : null;
    if (!name.trim()) {
      setError(t('care.fieldRequired'));
      return;
    }
    if (!normalizedPhone) {
      setError(t('family.phoneValidation'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const input = {
        full_name: name.trim(),
        relationship: relationship.trim() || undefined,
        phone: normalizedPhone,
      };
      if (contact) {
        await updateFamilyContact(contact.id, input);
      } else {
        await createFamilyContact(input);
      }
      await onSaved();
      if (!contact) {
        setName('');
        setRelationship('');
        setPhone('+91 ');
      }
    } catch {
      setError(t('family.saveError'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
      {error ? (
        <FormNotice tone="error" title={t('auth.errorTitle')}>
          {error}
        </FormNotice>
      ) : null}
      <TextField
        label={t('family.fieldName')}
        name="familyName"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <TextField
        label={t('family.fieldRelationship')}
        name="familyRelationship"
        value={relationship}
        onChange={(event) => setRelationship(event.target.value)}
      />
      <TextField
        label={t('family.fieldPhone')}
        name="familyPhone"
        type="tel"
        required
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        autoComplete="tel"
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? t('care.saving') : contact ? t('family.updateContact') : t('care.save')}
        </Button>
        {contact ? (
          <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>
            {t('family.cancel')}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function InviteForm({ onSaved, contacts }: { onSaved: () => Promise<void>; contacts: { id: string; full_name: string }[] }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [token, setToken] = useState('');
  const [contactId, setContactId] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) {
      setError(t('care.fieldRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    setSent(false);
    try {
      if (!contactId || !contacts.some((contact) => contact.id === contactId)) {
        setError(t('family.selectContact'));
        return;
      }
      const created = await createInvitation({ invited_email: email.trim().toLowerCase(), contact_id: contactId });
      setToken(created.invitation_token ?? '');
      setEmail('');
      setSent(true);
      await onSaved();
    } catch {
      setError(t('family.inviteError'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error ? (
        <FormNotice tone="error" title={t('auth.errorTitle')}>
          {error}
        </FormNotice>
      ) : null}
      {sent ? (
        <FormNotice tone="success" title={t('family.inviteCreatedTitle')}>
          {t('family.inviteCreatedText')}
          {token ? <div className="mt-3"><label htmlFor="family-invite-token" className="text-sm font-bold">{t('family.invitationToken')}</label><textarea id="family-invite-token" readOnly value={token} className="mt-2 min-h-20 w-full rounded-control border-2 border-line bg-surface p-3 font-mono text-sm" /><Button type="button" variant="secondary" className="mt-2" onClick={() => void navigator.clipboard?.writeText(token)}>{t('family.copyToken')}</Button></div> : null}
        </FormNotice>
      ) : null}
      <TextField
        label={t('family.fieldEmail')}
        name="inviteEmail"
        type="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <label className="flex flex-col gap-1 text-base font-semibold text-ink">{t('family.selectContact')}<select required value={contactId} onChange={(event) => setContactId(event.target.value)} className="min-h-12 rounded-control border-2 border-line bg-surface px-3"><option value="">{t('family.selectContact')}</option>{contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.full_name}</option>)}</select></label>
      <Button type="submit" disabled={saving || contacts.length === 0 || !contactId} variant="accent">
        {saving ? t('care.saving') : t('family.invite')}
      </Button>
    </form>
  );
}

function InvitationTokenForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const { t } = useTranslation();
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  async function respond(accept: boolean) {
    if (!token.trim() || saving) return;
    setSaving(true); setMessage('');
    try { await respondToInvitation(token.trim(), accept); setToken(''); setMessage(accept ? t('family.inviteAccepted') : t('family.inviteRejected')); await onSaved(); }
    catch { setMessage(t('family.inviteError')); }
    finally { setSaving(false); }
  }
  return <div className="flex flex-col gap-3"><TextField label={t('family.invitationToken')} name="invitationToken" value={token} onChange={(event) => setToken(event.target.value)} /><div className="flex flex-wrap gap-3"><Button disabled={saving || !token.trim()} onClick={() => void respond(true)}>{t('family.acceptInvite')}</Button><Button variant="secondary" disabled={saving || !token.trim()} onClick={() => void respond(false)}>{t('family.rejectInvite')}</Button></div>{message ? <p role="status" className="text-base text-muted">{message}</p> : null}</div>;
}

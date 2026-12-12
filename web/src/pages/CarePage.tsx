import { useCallback, useState, type FormEvent } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormNotice } from '../components/ui/FormNotice';
import {
  CalendarIcon,
  ClockIcon,
  PhoneIcon,
  PillIcon,
  ShieldIcon,
  UserIcon,
} from '../components/ui/icons';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionCard } from '../components/ui/SectionCard';
import { TextField } from '../components/ui/TextField';
import {
  createAppointment,
  createEmergencyContact,
  createMedication,
  deleteAppointment,
  deleteEmergencyContact,
  deleteMedication,
  listAppointments,
  listEmergencyContacts,
  listMedications,
  listRoutines,
  createRoutine,
  deleteRoutine,
  listWellness,
  createWellness,
} from '../features/care/api';
import { useAccount } from '../features/account/useAccount';
import { useAsyncData } from '../hooks/useAsyncData';
import { useTranslation } from '../hooks/useTranslation';

type WellnessChoice = 'well' | 'help' | null;

function ListStatus({
  loading,
  error,
  empty,
  emptyText,
  errorText,
  retryLabel,
  onRetry,
}: {
  loading: boolean;
  error: boolean;
  empty: boolean;
  emptyText: string;
  errorText: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  if (loading) {
    return <p className="text-base text-muted">…</p>;
  }
  if (error) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-base text-danger">{errorText}</p>
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      </div>
    );
  }
  if (empty) {
    return <p className="text-base leading-relaxed text-muted">{emptyText}</p>;
  }
  return null;
}

export function CarePage() {
  const { t } = useTranslation();
  const account = useAccount();
  const signedIn = account.status === 'authenticated';

  const loadMedications = useCallback(
    () => (signedIn ? listMedications() : Promise.resolve([])),
    [signedIn],
  );
  const loadAppointments = useCallback(
    () => (signedIn ? listAppointments() : Promise.resolve([])),
    [signedIn],
  );
  const loadContacts = useCallback(
    () => (signedIn ? listEmergencyContacts() : Promise.resolve([])),
    [signedIn],
  );

  const medications = useAsyncData(signedIn ? loadMedications : null);
  const appointments = useAsyncData(signedIn ? loadAppointments : null);
  const contacts = useAsyncData(signedIn ? loadContacts : null);
  const routines = useAsyncData(signedIn ? listRoutines : null);
  const wellnessHistory = useAsyncData(signedIn ? listWellness : null);

  const [wellness, setWellness] = useState<WellnessChoice>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineTime, setRoutineTime] = useState('08:00');
  const [routineSaving, setRoutineSaving] = useState(false);

  async function saveRoutine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!routineTitle.trim()) return;
    setRoutineSaving(true);
    setActionError(null);
    try {
      await createRoutine({ title: routineTitle.trim(), scheduled_time: routineTime, frequency: 'daily' });
      setRoutineTitle('');
      await routines.reload();
    } catch { setActionError(t('care.saveError')); }
    finally { setRoutineSaving(false); }
  }

  async function saveWellness(choice: WellnessChoice) {
    if (!choice) return;
    setWellness(choice);
    if (!signedIn) return;
    try {
      await createWellness(choice === 'well' ? 'good' : 'low');
      await wellnessHistory.reload();
    } catch { setActionError(t('care.saveError')); }
  }

  function handleDelete(action: Promise<void>, reload: () => Promise<void>) {
    setActionError(null);
    void action
      .then(reload)
      .catch(() => setActionError(t('care.removeError')));
  }

  return (
    <>
      <PageHeader title={t('nav.care')} description={t('page.care.description')} />

      <div className="flex flex-col gap-8">
        {!signedIn ? (
          <FormNotice tone="info" title={t('care.guestTitle')}>
            <p>{t('care.guestText')}</p>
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
          <FormNotice tone="error" title={t('care.removeErrorTitle')}>
            {actionError}
          </FormNotice>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
          <SectionCard title={t('care.routinesTitle')} description={t('care.routinesText')} icon={<ClockIcon className="h-6 w-6" />}>
            <ListStatus loading={routines.loading} error={routines.error} empty={(routines.data ?? []).length === 0} emptyText={t('care.routinesEmpty')} errorText={t('care.loadError')} retryLabel={t('care.retry')} onRetry={() => void routines.reload()} />
            <ul className="flex list-none flex-col gap-2 p-0">
              {(routines.data ?? []).map((routine) => <li key={routine.id} className="flex items-center justify-between gap-3 rounded-control border border-line p-3">
                <span className="text-base font-semibold text-ink">{routine.title} · {routine.scheduled_time}</span>
                <Button variant="quiet" onClick={() => handleDelete(deleteRoutine(routine.id), routines.reload)}>{t('care.remove')}</Button>
              </li>)}
            </ul>
            {signedIn ? <form onSubmit={(event) => void saveRoutine(event)} className="mt-4 flex flex-col gap-3">
              <TextField label={t('care.routineName')} name="routineTitle" value={routineTitle} onChange={(event) => setRoutineTitle(event.target.value)} required />
              <TextField label={t('care.routineTime')} name="routineTime" type="time" value={routineTime} onChange={(event) => setRoutineTime(event.target.value)} required />
              <Button type="submit" disabled={routineSaving || !routineTitle.trim()}>{routineSaving ? t('care.saving') : t('care.addRoutine')}</Button>
            </form> : null}
          </SectionCard>

          <SectionCard
            title={t('care.medicinesTitle')}
            description={t('care.medicinesText')}
            icon={<PillIcon className="h-6 w-6" />}
          >
            <ListStatus
              loading={medications.loading}
              error={medications.error}
              empty={(medications.data ?? []).length === 0}
              emptyText={t('care.medicinesEmpty')}
              errorText={t('care.loadError')}
              retryLabel={t('care.retry')}
              onRetry={() => void medications.reload()}
            />
            {(medications.data ?? []).length > 0 ? (
              <ul className="flex list-none flex-col gap-3 p-0">
                {(medications.data ?? []).map((medicine) => (
                  <li
                    key={medicine.id}
                    className="flex items-start gap-3 rounded-control border border-line bg-surface p-4"
                  >
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <PillIcon className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-ink">{medicine.name}</p>
                      <p className="flex flex-wrap items-center gap-2 text-base text-muted">
                        {medicine.dosage ? <span>{medicine.dosage}</span> : null}
                        {medicine.frequency ? (
                          <span className="inline-flex items-center gap-1">
                            <ClockIcon className="h-4 w-4" />
                            {medicine.frequency}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="ml-auto inline-flex min-h-11 items-center text-base font-semibold text-danger underline"
                      onClick={() =>
                        handleDelete(deleteMedication(medicine.id), medications.reload)
                      }
                    >
                      {t('care.remove')}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {signedIn ? (
              <details className="mt-5 rounded-2xl border-2 border-line p-4">
                <summary className="cursor-pointer text-lg font-semibold text-brand underline">
                  {t('care.addMedicine')}
                </summary>
                <MedicineForm onSaved={medications.reload} />
              </details>
            ) : null}
          </SectionCard>

          <SectionCard
            title={t('care.appointmentsTitle')}
            icon={<CalendarIcon className="h-6 w-6" />}
          >
            <ListStatus
              loading={appointments.loading}
              error={appointments.error}
              empty={(appointments.data ?? []).length === 0}
              emptyText={t('care.appointmentsEmpty')}
              errorText={t('care.loadError')}
              retryLabel={t('care.retry')}
              onRetry={() => void appointments.reload()}
            />
            {(appointments.data ?? []).length > 0 ? (
              <ul className="flex list-none flex-col gap-3 p-0">
                {(appointments.data ?? []).map((appointment) => (
                  <li
                    key={appointment.id}
                    className="flex items-start gap-3 rounded-control border border-line bg-surface p-4"
                  >
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <CalendarIcon className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-ink">{appointment.title}</p>
                      <p className="text-base text-muted">
                        {new Date(appointment.scheduled_at).toLocaleString()}
                      </p>
                      {appointment.location ? (
                        <p className="text-base text-muted">{appointment.location}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="ml-auto inline-flex min-h-11 items-center text-base font-semibold text-danger underline"
                      onClick={() =>
                        handleDelete(deleteAppointment(appointment.id), appointments.reload)
                      }
                    >
                      {t('care.remove')}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {signedIn ? (
              <details className="mt-5 rounded-2xl border-2 border-line p-4">
                <summary className="cursor-pointer text-lg font-semibold text-brand underline">
                  {t('care.addAppointment')}
                </summary>
                <AppointmentForm onSaved={appointments.reload} />
              </details>
            ) : null}
          </SectionCard>
        </div>

        <section
          aria-labelledby="emergency-heading"
          className="rounded-card border-2 border-danger/40 bg-surface p-6 shadow-card sm:p-8"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2
                id="emergency-heading"
                className="flex items-center gap-3 text-2xl font-bold text-ink sm:text-3xl"
              >
                <PhoneIcon className="h-7 w-7 text-danger" />
                {t('care.emergencyTitle')}
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-ink">
                {t('care.emergencyText')}
              </p>
              <p className="mt-2 text-base leading-relaxed text-muted">
                {t('care.callNote')}
              </p>
            </div>
            <a
              href="tel:112"
              className="inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-control border-2 border-danger bg-danger px-6 py-3 text-xl font-bold text-white shadow-card hover:bg-danger-strong lg:w-auto lg:min-w-72"
            >
              <PhoneIcon className="h-6 w-6" />
              {t('care.call112')}
            </a>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
          <SectionCard
            title={t('care.contactsTitle')}
            icon={<UserIcon className="h-6 w-6" />}
          >
            <ListStatus
              loading={contacts.loading}
              error={contacts.error}
              empty={(contacts.data ?? []).length === 0}
              emptyText={t('care.contactsEmpty')}
              errorText={t('care.loadError')}
              retryLabel={t('care.retry')}
              onRetry={() => void contacts.reload()}
            />
            {(contacts.data ?? []).length > 0 ? (
              <ul className="flex list-none flex-col gap-3 p-0">
                {(contacts.data ?? []).map((contact) => (
                  <li
                    key={contact.id}
                    className="flex items-center gap-3 rounded-control border border-line bg-surface p-4"
                  >
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <UserIcon className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-ink">{contact.full_name}</p>
                      {contact.relationship ? (
                        <p className="text-base text-muted">{contact.relationship}</p>
                      ) : null}
                      <a
                        href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                        className="text-base font-semibold text-brand underline"
                      >
                        {contact.phone}
                      </a>
                    </div>
                    <button
                      type="button"
                      className="ml-auto inline-flex min-h-11 items-center text-base font-semibold text-danger underline"
                      onClick={() =>
                        handleDelete(deleteEmergencyContact(contact.id), contacts.reload)
                      }
                    >
                      {t('care.remove')}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {signedIn ? (
              <details className="mt-5 rounded-2xl border-2 border-line p-4">
                <summary className="cursor-pointer text-lg font-semibold text-brand underline">
                  {t('care.addContact')}
                </summary>
                <ContactForm onSaved={contacts.reload} />
              </details>
            ) : null}
          </SectionCard>

          <SectionCard
            title={t('care.wellnessTitle')}
            description={t('care.wellnessText')}
            icon={<ShieldIcon className="h-6 w-6" />}
            tone="accent"
          >
            <div className="flex flex-col gap-3">
              <Button variant="accent" fullWidth onClick={() => void saveWellness('well')}>
                {t('care.wellnessWell')}
              </Button>
              <Button variant="secondary" fullWidth onClick={() => void saveWellness('help')}>
                {t('care.wellnessHelp')}
              </Button>
            </div>
            {wellness ? (
              <FormNotice className="mt-4" tone="info" title={t('care.wellnessNotice')}>
                {wellness === 'well'
                  ? t('care.wellnessWellMessage')
                  : t('care.wellnessHelpMessage')}
              </FormNotice>
            ) : null}
            {wellnessHistory.loading ? <p role="status" className="mt-3 text-muted">{t('profile.loading')}</p> : null}
            {wellnessHistory.error ? <p role="alert" className="mt-3 text-danger">{t('care.loadError')}</p> : null}
            {(wellnessHistory.data ?? []).slice(0, 5).map((entry) => <p key={entry.id} className="mt-2 text-sm text-muted">{new Date(entry.recorded_at).toLocaleDateString()} · {t(entry.mood === 'good' ? 'care.wellnessWell' : entry.mood === 'low' ? 'care.wellnessHelp' : 'care.wellnessOkay')}</p>)}
          </SectionCard>
        </div>

        <Card
          headingLevel={2}
          title={t('care.healthTitle')}
          icon={<ShieldIcon className="h-7 w-7" />}
          accent
        >
          <p className="leading-relaxed">{t('care.healthText')}</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-control border border-line bg-surface-muted px-4 py-3 text-base font-semibold text-muted">
            <PhoneIcon className="h-5 w-5 text-accent" />
            {t('care.healthLink')}
            <Badge tone="neutral">{t('common.linkPending')}</Badge>
          </p>
        </Card>
      </div>
    </>
  );
}

function MedicineForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError(t('care.fieldRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createMedication({
        name: name.trim(),
        ...(dosage.trim() ? { dosage: dosage.trim() } : {}),
        ...(frequency.trim() ? { frequency: frequency.trim() } : {}),
      });
      setName('');
      setDosage('');
      setFrequency('');
      await onSaved();
    } catch {
      setError(t('care.saveError'));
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
        label={t('care.fieldMedicineName')}
        name="medicineName"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <TextField
        label={t('care.fieldDosage')}
        name="dosage"
        value={dosage}
        onChange={(event) => setDosage(event.target.value)}
      />
      <TextField
        label={t('care.fieldFrequency')}
        name="frequency"
        value={frequency}
        onChange={(event) => setFrequency(event.target.value)}
      />
      <Button type="submit" disabled={saving}>
        {saving ? t('care.saving') : t('care.save')}
      </Button>
    </form>
  );
}

function AppointmentForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !date || !time) {
      setError(t('care.fieldRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createAppointment({
        title: title.trim(),
        scheduled_at: new Date(`${date}T${time}`).toISOString(),
        ...(location.trim() ? { location: location.trim() } : {}),
      });
      setTitle('');
      setDate('');
      setTime('');
      setLocation('');
      await onSaved();
    } catch {
      setError(t('care.saveError'));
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
        label={t('care.fieldAppointmentTitle')}
        name="appointmentTitle"
        required
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TextField
        label={t('care.fieldDate')}
        name="appointmentDate"
        type="date"
        required
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
      <TextField
        label={t('care.fieldTime')}
        name="appointmentTime"
        type="time"
        required
        value={time}
        onChange={(event) => setTime(event.target.value)}
      />
      <TextField
        label={t('care.fieldLocation')}
        name="appointmentLocation"
        value={location}
        onChange={(event) => setLocation(event.target.value)}
      />
      <Button type="submit" disabled={saving}>
        {saving ? t('care.saving') : t('care.save')}
      </Button>
    </form>
  );
}

function ContactForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError(t('care.fieldRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createEmergencyContact({
        full_name: name.trim(),
        phone: phone.trim(),
        ...(relationship.trim() ? { relationship: relationship.trim() } : {}),
      });
      setName('');
      setPhone('');
      setRelationship('');
      await onSaved();
    } catch {
      setError(t('care.contactSaveError'));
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
        label={t('care.fieldContactName')}
        name="contactName"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <TextField
        label={t('care.fieldPhone')}
        name="contactPhone"
        type="tel"
        required
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <TextField
        label={t('care.fieldRelationship')}
        name="contactRelationship"
        value={relationship}
        onChange={(event) => setRelationship(event.target.value)}
      />
      <Button type="submit" disabled={saving}>
        {saving ? t('care.saving') : t('care.save')}
      </Button>
    </form>
  );
}

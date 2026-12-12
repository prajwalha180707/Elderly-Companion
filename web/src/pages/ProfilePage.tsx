import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { Button, ButtonLink } from '../components/ui/Button';
import { FormNotice } from '../components/ui/FormNotice';
import { PageHeader } from '../components/ui/PageHeader';
import { TextField } from '../components/ui/TextField';
import { useAccessibility } from '../context/AccessibilityContext';
import { useLanguage } from '../context/LanguageContext';
import { authErrorKey, type Gender } from '../features/account/accountApi';
import { useAccount } from '../features/account/useAccount';
import { isValidDateOfBirth, isValidPhone } from '../features/account/validation';
import {
  isLanguage,
  languageLabel,
  SUPPORTED_LANGUAGES,
  type Language,
  type TranslationKey,
} from '../i18n';

type DetailProps = {
  label: string;
  value: string;
};

function Detail({ label, value }: DetailProps) {
  return (
    <div>
      <dt className="text-base font-semibold text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-semibold text-ink">{value}</dd>
    </div>
  );
}

const GENDERS: readonly { value: Gender; labelKey: TranslationKey }[] = [
  { value: 'female', labelKey: 'profile.genderFemale' },
  { value: 'male', labelKey: 'profile.genderMale' },
  { value: 'other', labelKey: 'profile.genderOther' },
  { value: 'prefer_not_to_say', labelKey: 'profile.genderPreferNot' },
];

function formatDate(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function ProfilePage() {
  const { t, language } = useLanguage();
  const { textScale, contrast } = useAccessibility();
  const account = useAccount();
  const navigate = useNavigate();

  const profile = account.profile;
  const isGuest = account.status === 'guest';
  const isLoading = account.status === 'loading';

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(language);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) {
      return;
    }
    setFullName(profile.full_name);
    setPreferredLanguage(
      isLanguage(profile.preferred_language) ? profile.preferred_language : language,
    );
    setDateOfBirth(profile.date_of_birth ?? '');
    setGender(profile.gender ?? '');
    setPhone(profile.phone ?? '');
  }, [profile, language]);

  const textSizeLabel = `${textScale}%`;
  const contrastLabel =
    contrast === 'high' ? t('settings.contrastHigh') : t('settings.contrastStandard');

  const notAdded = t('profile.notAdded');

  // The stored language decides the label once signed in; an unexpected value
  // falls back to whatever the person is currently reading.
  const storedLanguage: Language = isLanguage(profile?.preferred_language ?? '')
    ? (profile?.preferred_language as Language)
    : language;

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (fullName.trim().length < 2) {
      setError(t('profile.errorName'));
      return;
    }
    if (!isValidDateOfBirth(dateOfBirth)) {
      setError(t('profile.errorDob'));
      return;
    }
    if (!isValidPhone(phone)) {
      setError(t('profile.errorPhone'));
      return;
    }

    setSaving(true);
    try {
      await account.updateProfile({
        full_name: fullName.trim(),
        preferred_language: preferredLanguage,
        date_of_birth: dateOfBirth === '' ? null : dateOfBirth,
        gender: gender === '' ? null : (gender as Gender),
        phone: phone.trim() === '' ? null : phone.trim(),
      });
      setSaved(true);
      setEditing(false);
    } catch (saveError) {
      setError(t(authErrorKey(saveError)));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t('page.profile.title')}
        description={t('page.profile.description')}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-6">
          <section
            aria-labelledby="profile-summary-heading"
            className="rounded-card border-2 border-line bg-surface p-6 sm:p-8"
          >
            {isLoading ? (
              <p className="text-lg text-muted">{t('profile.loading')}</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                  <Avatar size="large" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold uppercase tracking-wide text-brand">
                      {isGuest ? t('profile.guestBadge') : t('profile.signedInBadge')}
                    </p>
                    <h2
                      id="profile-summary-heading"
                      className="mt-1 text-2xl font-bold text-ink"
                    >
                      {isGuest ? t('profile.nameGuest') : profile?.full_name}
                    </h2>
                    <p className="mt-1 break-words text-base text-muted">
                      {isGuest ? t('profile.emailGuest') : profile?.email}
                    </p>
                  </div>
                </div>

                {isGuest ? (
                  <>
                    <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
                      {t('profile.guestText')}
                    </p>
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      <ButtonLink to="/signin">{t('auth.signIn')}</ButtonLink>
                      <ButtonLink to="/register" variant="secondary">
                        {t('auth.createAccount')}
                      </ButtonLink>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
                      {t('profile.accountSavedText')}
                    </p>
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      <Button
                        onClick={() => {
                          setError(null);
                          setSaved(false);
                          setEditing((value) => !value);
                        }}
                      >
                        {editing ? t('profile.cancelEdit') : t('profile.editOpen')}
                      </Button>
                      <ButtonLink to="/settings" variant="secondary">
                        {t('profile.changeInSettings')}
                      </ButtonLink>
                    </div>
                  </>
                )}
              </>
            )}
          </section>

          {saved ? (
            <FormNotice tone="success" title={t('profile.savedTitle')}>
              {t('profile.savedText')}
            </FormNotice>
          ) : null}

          <section
            aria-labelledby="account-info-heading"
            className="rounded-card border-2 border-line bg-surface p-6 sm:p-8"
          >
            <h2 id="account-info-heading" className="text-2xl font-bold text-ink">
              {t('profile.accountInfoTitle')}
            </h2>

            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <Detail
                label={t('profile.accountMode')}
                value={
                  isGuest ? t('profile.accountModeGuest') : t('profile.accountModeSignedIn')
                }
              />
              <Detail
                label={t('profile.preferredLanguage')}
                value={
                  isGuest
                    ? languageLabel(language)
                    : languageLabel(storedLanguage)
                }
              />
              <Detail
                label={t('profile.name')}
                value={isGuest ? t('profile.nameGuest') : profile?.full_name ?? notAdded}
              />
              <Detail
                label={t('profile.email')}
                value={isGuest ? t('profile.emailGuest') : profile?.email ?? notAdded}
              />
              <Detail
                label={t('profile.dateOfBirth')}
                value={
                  isGuest
                    ? t('profile.signInToAdd')
                    : formatDate(profile?.date_of_birth ?? null) ?? notAdded
                }
              />
              <Detail
                label={t('profile.age')}
                value={
                  isGuest
                    ? t('profile.signInToAdd')
                    : profile?.age != null
                      ? t('profile.ageValue', { count: profile.age })
                      : notAdded
                }
              />
              <Detail
                label={t('profile.gender')}
                value={
                  profile?.gender
                    ? t(
                        GENDERS.find((item) => item.value === profile.gender)?.labelKey ??
                          'profile.notAdded',
                      )
                    : isGuest
                      ? t('profile.signInToAdd')
                      : notAdded
                }
              />
              <Detail
                label={t('profile.phone')}
                value={isGuest ? t('profile.signInToAdd') : profile?.phone ?? notAdded}
              />
            </dl>
          </section>

          <section
            aria-labelledby="edit-heading"
            className="rounded-card border-2 border-line bg-surface p-6 sm:p-8"
          >
            <h2 id="edit-heading" className="text-2xl font-bold text-ink">
              {t('profile.editTitle')}
            </h2>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">
              {isGuest ? t('profile.editGuestText') : t('profile.editText')}
            </p>

            {isGuest ? (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <ButtonLink to="/signin" variant="secondary">
                  {t('auth.signIn')}
                </ButtonLink>
              </div>
            ) : editing ? (
              <form noValidate onSubmit={handleSave} className="mt-5 flex flex-col gap-5">
                {error ? (
                  <FormNotice tone="error" title={t('auth.errorTitle')}>
                    {error}
                  </FormNotice>
                ) : null}

                <TextField
                  label={t('profile.name')}
                  name="fullName"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                />
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="profile-language"
                    className="text-lg font-semibold text-ink"
                  >
                    {t('profile.preferredLanguage')}
                  </label>
                  <select
                    id="profile-language"
                    name="preferredLanguage"
                    value={preferredLanguage}
                    onChange={(event) => {
                      if (isLanguage(event.target.value)) {
                        setPreferredLanguage(event.target.value);
                      }
                    }}
                    className="min-h-14 w-full rounded-control border-2 border-line-strong bg-surface px-4 py-3 text-lg text-ink"
                  >
                    {SUPPORTED_LANGUAGES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <TextField
                  label={t('profile.dateOfBirth')}
                  name="dateOfBirth"
                  type="date"
                  min="1900-01-01"
                  max={new Date().toISOString().split('T')[0]}
                  value={dateOfBirth}
                  onChange={(event) => setDateOfBirth(event.target.value)}
                  helpText={t('profile.dateOfBirthHelp')}
                />
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="profile-gender"
                    className="text-lg font-semibold text-ink"
                  >
                    {t('profile.gender')}
                  </label>
                  <select
                    id="profile-gender"
                    name="gender"
                    value={gender}
                    onChange={(event) => setGender(event.target.value)}
                    className="min-h-14 w-full rounded-control border-2 border-line-strong bg-surface px-4 py-3 text-lg text-ink"
                  >
                    <option value="">{t('profile.genderNotChosen')}</option>
                    {GENDERS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {t(item.labelKey)}
                      </option>
                    ))}
                  </select>
                </div>
                <TextField
                  label={t('profile.phone')}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  helpText={t('profile.phoneHelp')}
                />

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button type="submit" disabled={saving}>
                    {saving ? t('profile.saving') : t('profile.save')}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditing(false);
                      setError(null);
                      if (profile) {
                        setFullName(profile.full_name);
                        setPreferredLanguage(
                          isLanguage(profile.preferred_language)
                            ? profile.preferred_language
                            : language,
                        );
                        setDateOfBirth(profile.date_of_birth ?? '');
                        setGender(profile.gender ?? '');
                        setPhone(profile.phone ?? '');
                      }
                    }}
                  >
                    {t('profile.cancelEdit')}
                  </Button>
                </div>
              </form>
            ) : (
              <p className="mt-4 text-base leading-relaxed text-muted">
                {t('profile.editHint')}
              </p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section
            aria-labelledby="accessibility-heading"
            className="rounded-card border-2 border-line bg-surface p-6"
          >
            <h2 id="accessibility-heading" className="text-xl font-bold text-ink">
              {t('profile.accessibilityTitle')}
            </h2>

            <dl className="mt-4 flex flex-col gap-4">
              <Detail label={t('profile.textSize')} value={textSizeLabel} />
              <Detail label={t('profile.contrast')} value={contrastLabel} />
            </dl>

            <Link
              to="/settings"
              className="mt-5 inline-flex min-h-12 items-center text-base font-semibold text-brand underline"
            >
              {t('profile.changeInSettings')}
            </Link>
          </section>

          <section
            aria-labelledby="emergency-heading"
            className="rounded-card border-2 border-line bg-surface p-6"
          >
            <h2 id="emergency-heading" className="text-xl font-bold text-ink">
              {t('profile.emergencyTitle')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              {t('profile.emergencyText')}
            </p>
            <ButtonLink to="/care" variant="secondary" fullWidth className="mt-5">
              {t('profile.emergencyLink')}
            </ButtonLink>
          </section>

          <section
            aria-labelledby="signout-heading"
            className="rounded-card border-2 border-line bg-surface p-6"
          >
            <h2 id="signout-heading" className="text-xl font-bold text-ink">
              {t('settings.accountTitle')}
            </h2>
            {isGuest ? (
              <>
                <p className="mt-3 text-base leading-relaxed text-muted">
                  {t('profile.signInPrompt')}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  disabled
                  aria-describedby="signout-note"
                  className="mt-5"
                >
                  {t('profile.signOut')}
                </Button>
                <p id="signout-note" className="mt-2 text-base text-muted">
                  {t('profile.signOutDisabled')}
                </p>
              </>
            ) : (
              <>
                <p className="mt-3 text-base leading-relaxed text-muted">
                  {t('profile.signOutText')}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  className="mt-5"
                  onClick={() => {
                    account.signOut();
                    navigate('/');
                  }}
                >
                  {t('profile.signOut')}
                </Button>
              </>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}

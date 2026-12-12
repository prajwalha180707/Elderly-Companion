import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { CheckboxField } from '../components/ui/CheckboxField';
import { FormNotice } from '../components/ui/FormNotice';
import { OptionGroup } from '../components/ui/OptionGroup';
import { PasswordField } from '../components/ui/PasswordField';
import { TextField } from '../components/ui/TextField';
import { useLanguage } from '../context/LanguageContext';
import { AuthPageLayout } from '../features/account/AuthPageLayout';
import { authErrorKey } from '../features/account/accountApi';
import { useAccount } from '../features/account/useAccount';
import {
  isStrongPassword,
  isValidEmail,
  isValidPassword,
} from '../features/account/validation';
import { SUPPORTED_LANGUAGES } from '../i18n';

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  consent?: string;
};

export function RegisterPage() {
  const { t, language, setLanguage } = useLanguage();
  const { register } = useAccount();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasErrors = Object.keys(errors).length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: RegisterErrors = {};
    const trimmedEmail = email.trim();

    if (!fullName.trim()) {
      nextErrors.fullName = t('auth.errorRequired');
    }

    if (!trimmedEmail) {
      nextErrors.email = t('auth.errorRequired');
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = t('auth.errorEmail');
    }

    if (!password) {
      nextErrors.password = t('auth.errorRequired');
    } else if (!isValidPassword(password)) {
      nextErrors.password = t('auth.errorPasswordShort');
    } else if (!isStrongPassword(password)) {
      nextErrors.password = t('auth.errorPasswordStrength');
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = t('auth.errorRequired');
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = t('auth.errorPasswordMatch');
    }

    if (!consent) {
      nextErrors.consent = t('auth.errorConsent');
    }

    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: trimmedEmail,
        password,
        language,
      });
      setPassword('');
      setConfirmPassword('');
      navigate('/profile');
    } catch (error) {
      setFormError(t(authErrorKey(error)));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageLayout
      title={t('page.register.title')}
      description={t('page.register.description')}
      footerPrompt={t('auth.haveAccount')}
      footerActionLabel={t('auth.signIn')}
      footerActionTo="/signin"
    >
      {formError ? (
        <FormNotice tone="error" title={t('auth.errorTitle')} className="mb-6">
          {formError}
        </FormNotice>
      ) : null}

      {hasErrors ? (
        <FormNotice tone="error" title={t('auth.errorSummary')} className="mb-6" />
      ) : null}

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
        <p className="text-base text-muted">{t('auth.requiredNote')}</p>

        <TextField
          label={t('auth.fullName')}
          name="fullName"
          autoComplete="name"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={errors.fullName}
        />

        <TextField
          label={t('auth.email')}
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          helpText={t('auth.emailHelp')}
          error={errors.email}
        />

        <PasswordField
          label={t('auth.password')}
          name="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          helpText={t('auth.passwordHelp')}
          error={errors.password}
        />

        <PasswordField
          label={t('auth.confirmPassword')}
          name="confirmPassword"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={errors.confirmPassword}
        />

        <OptionGroup
          legend={t('auth.preferredLanguage')}
          helpText={t('auth.preferredLanguageHelp')}
          value={language}
          options={SUPPORTED_LANGUAGES.map((item) => ({
            value: item.code,
            label: item.label,
          }))}
          onChange={setLanguage}
        />

        <section
          aria-labelledby="consent-heading"
          className="rounded-2xl border-2 border-line bg-canvas p-4 sm:p-5"
        >
          <h2 id="consent-heading" className="text-lg font-bold text-ink">
            {t('auth.consentTitle')}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-muted">
            {t('auth.consentText')}
          </p>

          <details className="mt-3">
            <summary className="cursor-pointer text-base font-semibold text-brand underline">
              {t('auth.consentSummary')}
            </summary>
            <p className="mt-2 text-base leading-relaxed text-muted">
              {t('auth.consentDetailsBody')}
            </p>
          </details>

          <CheckboxField
            className="mt-4"
            label={t('auth.consentCheckbox')}
            name="consent"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            error={errors.consent}
          />
        </section>

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? t('auth.creatingAccount') : t('auth.createAccount')}
        </Button>
      </form>
    </AuthPageLayout>
  );
}

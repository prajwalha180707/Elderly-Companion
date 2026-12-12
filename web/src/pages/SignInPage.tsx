import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { CheckboxField } from '../components/ui/CheckboxField';
import { FormNotice } from '../components/ui/FormNotice';
import { PasswordField } from '../components/ui/PasswordField';
import { TextField } from '../components/ui/TextField';
import { AuthPageLayout } from '../features/account/AuthPageLayout';
import { authErrorKey } from '../features/account/accountApi';
import { useAccount } from '../features/account/useAccount';
import { isValidEmail, isValidPassword } from '../features/account/validation';
import { useTranslation } from '../hooks/useTranslation';

type SignInErrors = {
  email?: string;
  password?: string;
};

export function SignInPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signIn } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<SignInErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasErrors = Object.keys(errors).length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: SignInErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = t('auth.errorRequired');
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = t('auth.errorEmail');
    }

    if (!password) {
      nextErrors.password = t('auth.errorRequired');
    } else if (!isValidPassword(password)) {
      nextErrors.password = t('auth.errorPasswordShort');
    }

    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email: trimmedEmail, password, remember });
      setPassword('');
      navigate('/profile');
    } catch (error) {
      setFormError(t(authErrorKey(error)));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageLayout
      title={t('page.signIn.title')}
      description={t('page.signIn.description')}
      footerPrompt={t('auth.newHere')}
      footerActionLabel={t('auth.createAccount')}
      footerActionTo="/register"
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
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <CheckboxField
            label={t('auth.rememberMe')}
            name="remember"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            helpText={t('auth.rememberHelp')}
            className="max-w-sm"
          />

          <Link
            to="/forgot-password"
            className="inline-flex min-h-12 items-center text-lg font-semibold text-brand underline"
          >
            {t('auth.forgotPassword')}
          </Link>
        </div>

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? t('auth.signingIn') : t('auth.signIn')}
        </Button>
      </form>
    </AuthPageLayout>
  );
}

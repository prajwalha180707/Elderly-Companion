import { useState, type FormEvent } from 'react';
import { Button } from '../components/ui/Button';
import { FormNotice } from '../components/ui/FormNotice';
import { TextField } from '../components/ui/TextField';
import { AuthPageLayout } from '../features/account/AuthPageLayout';
import { isValidEmail } from '../features/account/validation';
import { useTranslation } from '../hooks/useTranslation';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedEmail = email.trim();
    let nextError: string | undefined;

    if (!trimmedEmail) {
      nextError = t('auth.errorRequired');
    } else if (!isValidEmail(trimmedEmail)) {
      nextError = t('auth.errorEmail');
    }

    setError(nextError);
    setSubmitted(nextError === undefined);
  }

  return (
    <AuthPageLayout
      title={t('page.forgotPassword.title')}
      description={t('page.forgotPassword.description')}
      footerPrompt={t('auth.haveAccount')}
      footerActionLabel={t('auth.signIn')}
      footerActionTo="/signin"
    >
      {submitted ? (
        <FormNotice tone="success" title={t('auth.resetSentTitle')} className="mb-6">
          {t('auth.resetSentText')}
        </FormNotice>
      ) : null}

      {error ? (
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
          onChange={(event) => {
            setEmail(event.target.value);
            setError(undefined);
            setSubmitted(false);
          }}
          helpText={t('auth.emailHelp')}
          error={error}
        />

        <Button type="submit" fullWidth>
          {t('auth.sendResetLink')}
        </Button>
      </form>
    </AuthPageLayout>
  );
}

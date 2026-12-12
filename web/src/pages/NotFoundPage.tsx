import { ButtonLink } from '../components/ui/Button';
import { useTranslation } from '../hooks/useTranslation';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="not-found-heading">
      <h1 id="not-found-heading" className="text-3xl font-bold text-ink">
        {t('notFound.title')}
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{t('notFound.text')}</p>
      <div className="mt-6">
        <ButtonLink to="/">{t('common.backHome')}</ButtonLink>
      </div>
    </section>
  );
}

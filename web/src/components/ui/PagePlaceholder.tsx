import { useTranslation } from '../../hooks/useTranslation';
import { ButtonLink } from './Button';

/** Shared body for pages whose working features are not built yet. */
export function PagePlaceholder() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="placeholder-heading"
      className="rounded-2xl border-2 border-line bg-surface p-6 sm:p-8"
    >
      <h2 id="placeholder-heading" className="text-xl font-bold text-ink">
        {t('common.placeholderTitle')}
      </h2>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">
        {t('common.placeholderText')}
      </p>
      <div className="mt-6">
        <ButtonLink to="/" variant="secondary">
          {t('common.backHome')}
        </ButtonLink>
      </div>
    </section>
  );
}

import { useTranslation } from '../../hooks/useTranslation';

/** First focusable element on every page, so keyboard users can skip the header. */
export function SkipLink() {
  const { t } = useTranslation();

  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border-2 focus:border-brand focus:bg-surface focus:px-5 focus:py-3 focus:text-lg focus:font-semibold focus:text-ink"
    >
      {t('common.skipToContent')}
    </a>
  );
}

import { Link } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import type { TranslationKey } from '../../i18n';
import { ShieldIcon } from '../ui/icons';
import { Logo } from '../ui/Logo';
import { Container } from './Container';

const FOOTER_LINKS: readonly { to: string; labelKey: TranslationKey }[] = [
  { to: '/settings', labelKey: 'nav.settings' },
  { to: '/profile', labelKey: 'nav.profile' },
  { to: '/signin', labelKey: 'auth.signIn' },
];

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <Container className="py-10 sm:py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft">
                <Logo />
              </span>
              <div className="min-w-0">
                <p className="text-xl font-bold leading-tight text-ink">
                  {t('app.name')}
                </p>
                <p className="text-sm font-medium text-muted">{t('app.tagline')}</p>
              </div>
            </div>
            <p className="flex items-start gap-2 text-base leading-relaxed text-muted">
              <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <span>{t('footer.safety')}</span>
            </p>
            <p className="max-w-xl text-base leading-relaxed text-muted">
              {t('footer.note')}
            </p>
          </div>

          <nav
            aria-label={t('footer.linksLabel')}
            className="sm:justify-self-end lg:justify-self-start"
          >
            <p className="text-sm font-bold uppercase tracking-wide text-muted">
              {t('footer.linksLabel')}
            </p>
            <ul className="mt-3 flex list-none flex-col gap-2 p-0">
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="-mx-2 inline-flex min-h-14 items-center rounded-control px-2 py-2 text-lg font-semibold text-brand underline decoration-2 underline-offset-4 hover:bg-brand-soft hover:text-brand-strong"
                  >
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 border-t border-line pt-6">
          <p className="text-sm text-muted">{t('footer.copyright')}</p>
        </div>
      </Container>
    </footer>
  );
}

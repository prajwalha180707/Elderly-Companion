import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import { cn } from '../../styles/cn';
import { Logo } from '../ui/Logo';
import { AccountEntry } from './AccountEntry';
import { Container } from './Container';
import { LanguageSelect } from './LanguageSelect';
import { NAV_ITEMS } from './navigation';
import { useAccount } from '../../features/account/useAccount';

export function Header() {
  const { t } = useTranslation();
  const account = useAccount();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Escape closes the mobile menu and returns focus to the button that opened it.
  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 shadow-card backdrop-blur">
      <Container className="py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-3 rounded-control text-ink no-underline"
          >
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft">
              <Logo />
            </span>
            <span className="min-w-0">
              <span className="block text-xl font-bold leading-tight">
                {t('app.name')}
              </span>
              <span className="hidden text-sm font-medium text-muted sm:block">
                {t('app.tagline')}
              </span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden lg:block">
              <LanguageSelect />
            </div>
            <div className="hidden lg:block">
              <AccountEntry />
            </div>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-expanded={isMenuOpen}
              aria-controls="primary-navigation"
              className="min-h-14 shrink-0 rounded-control border-2 border-brand bg-surface px-4 py-3 text-lg font-semibold text-brand hover:bg-brand-soft sm:px-5 lg:hidden"
            >
              {isMenuOpen ? t('nav.closeMenu') : t('nav.menu')}
            </button>
          </div>
        </div>

        <nav
          id="primary-navigation"
          aria-label={t('nav.primaryLabel')}
          className={cn(
            'mt-3 border-line lg:block lg:border-t-0 lg:pt-1',
            isMenuOpen ? 'block border-t pt-3' : 'hidden',
          )}
        >
          <ul className="flex flex-col gap-1 lg:flex-row lg:flex-wrap lg:items-center">
            {NAV_ITEMS.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-12 items-center rounded-control px-4 py-2 text-base font-semibold no-underline transition-colors',
                      isActive
                        ? 'bg-brand text-brand-ink shadow-card'
                        : 'text-ink hover:bg-brand-soft hover:text-brand-soft-ink',
                    )
                  }
                >
                  {t(item.labelKey)}
                </NavLink>
              </li>
            ))}
            {account.profile?.is_admin ? <li><NavLink to="/admin" className={({ isActive }) => cn('flex min-h-12 items-center rounded-control px-4 py-2 text-base font-semibold no-underline', isActive ? 'bg-brand text-brand-ink shadow-card' : 'text-ink hover:bg-brand-soft')}>{t('admin.nav')}</NavLink></li> : null}
          </ul>

          <div className="mt-4 flex flex-col gap-4 border-t border-line pt-4 lg:hidden">
            <LanguageSelect showLabel />
            <AccountEntry variant="menu" />
            <Link
              to="/signin"
              className="inline-flex min-h-12 items-center rounded-control px-4 py-3 text-base font-semibold text-brand underline hover:bg-brand-soft"
            >
              {t('auth.signIn')}
            </Link>
          </div>
        </nav>
      </Container>
    </header>
  );
}

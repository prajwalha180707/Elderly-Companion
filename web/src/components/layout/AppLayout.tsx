import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useTranslation } from '../../hooks/useTranslation';
import { SkipLink } from '../common/SkipLink';
import { Container } from './Container';
import { Footer } from './Footer';
import { Header } from './Header';
import { PAGE_TITLES } from './navigation';

export function AppLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const mainRef = useRef<HTMLElement | null>(null);
  const initialPath = useRef(location.pathname);

  const titleKey = PAGE_TITLES[location.pathname];
  const pageName = titleKey ? t(titleKey) : t('notFound.title');
  usePageTitle(`${pageName} | ${t('app.name')}`);

  // Move focus to the content after client-side navigation so keyboard and
  // screen-reader users are not dropped back at the top of the header.
  useEffect(() => {
    if (initialPath.current !== location.pathname) {
      mainRef.current?.focus();
    }
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <Header />
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 py-8 sm:py-12"
      >
        <Container>
          <Outlet />
        </Container>
      </main>
      <Footer />
    </div>
  );
}

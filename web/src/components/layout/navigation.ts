import type { TranslationKey } from '../../i18n';
import type { NavItem } from '../../types';

/** All primary routes. Order here controls the header navigation order. */
export const NAV_ITEMS: readonly NavItem[] = [
  { path: '/', labelKey: 'nav.home' },
  { path: '/ai-companion', labelKey: 'nav.aiCompanion' },
  { path: '/learning', labelKey: 'nav.learning' },
  { path: '/care', labelKey: 'nav.care' },
  { path: '/services', labelKey: 'nav.services' },
  { path: '/family', labelKey: 'nav.family' },
  { path: '/settings', labelKey: 'nav.settings' },
];

/** Browser tab name for every route, including screens outside the main nav. */
export const PAGE_TITLES: Readonly<Record<string, TranslationKey>> = {
  '/': 'nav.home',
  '/ai-companion': 'nav.aiCompanion',
  '/learning': 'nav.learning',
  '/care': 'nav.care',
  '/services': 'nav.services',
  '/family': 'nav.family',
  '/settings': 'nav.settings',
  '/profile': 'page.profile.title',
  '/signin': 'page.signIn.title',
  '/register': 'page.register.title',
  '/forgot-password': 'page.forgotPassword.title',
};

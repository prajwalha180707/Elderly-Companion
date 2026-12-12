import type { TranslationKey } from '../i18n';

/** Shared application types that are not tied to a single feature. */
export type NavItem = {
  path: string;
  labelKey: TranslationKey;
};

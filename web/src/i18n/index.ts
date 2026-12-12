import { en } from './locales/en';
import { hi } from './locales/hi';
import { kn } from './locales/kn';
import type { Language, TranslationDictionary, TranslationKey } from './types';

export type { Language, TranslationDictionary, TranslationKey };

export const DEFAULT_LANGUAGE: Language = 'en';

export const SUPPORTED_LANGUAGES: readonly { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
];

export const translations: Record<Language, TranslationDictionary> = { en, hi, kn };

/** Narrow an arbitrary string to a supported language code. */
export function isLanguage(value: string): value is Language {
  return SUPPORTED_LANGUAGES.some((item) => item.code === value);
}

/** Human-readable name of a language, always shown in its own script. */
export function languageLabel(code: Language): string {
  return SUPPORTED_LANGUAGES.find((item) => item.code === code)?.label ?? code;
}

/**
 * Resolve a translation key and replace `{placeholder}` tokens.
 * Unknown placeholders are left untouched so missing data stays visible.
 */
export function translate(
  language: Language,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = translations[language][key];

  if (!vars) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

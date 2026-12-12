import type { TranslationKey } from './locales/en';

export type { TranslationKey };

export type Language = 'en' | 'hi' | 'kn';

/** Every locale must provide exactly the same set of keys as English. */
export type TranslationDictionary = Record<TranslationKey, string>;

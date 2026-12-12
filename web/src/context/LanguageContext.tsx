import { createContext, useContext } from 'react';
import type { Language, TranslationKey } from '../i18n';

export type Translate = (
  key: TranslationKey,
  vars?: Record<string, string | number>,
) => string;

export type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
};

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

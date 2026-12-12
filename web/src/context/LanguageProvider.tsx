import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import {
  DEFAULT_LANGUAGE,
  translate,
  type Language,
  type TranslationKey,
} from '../i18n';
import { usePersistentState } from '../hooks/usePersistentState';
import { LanguageContext, type LanguageContextValue } from './LanguageContext';

const STORAGE_KEY = 'ec.web.language';
const ALLOWED_LANGUAGES: readonly Language[] = ['en', 'hi', 'kn'];

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = usePersistentState<Language>(
    STORAGE_KEY,
    DEFAULT_LANGUAGE,
    ALLOWED_LANGUAGES,
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(language, key, vars),
    [language],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

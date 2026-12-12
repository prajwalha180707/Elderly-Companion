import { useLanguage } from '../context/LanguageContext';

/** Convenience hook for components that only need translation. */
export function useTranslation() {
  return useLanguage();
}

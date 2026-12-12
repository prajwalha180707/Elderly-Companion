import { useId } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { isLanguage, SUPPORTED_LANGUAGES } from '../../i18n';
import { cn } from '../../styles/cn';

type LanguageSelectProps = {
  /** Show a visible label above the select (used inside the mobile menu). */
  showLabel?: boolean;
  className?: string;
};

/**
 * Language switcher available from the header. A native select keeps keyboard
 * and screen-reader behaviour reliable and familiar.
 */
export function LanguageSelect({ showLabel = false, className }: LanguageSelectProps) {
  const { t, language, setLanguage } = useLanguage();
  const id = useId();

  return (
    <div className={cn(showLabel && 'flex flex-col gap-2', className)}>
      <label
        htmlFor={id}
        className={showLabel ? 'text-lg font-semibold text-ink' : 'sr-only'}
      >
        {t('settings.language')}
      </label>
      <select
        id={id}
        value={language}
        onChange={(event) => {
          if (isLanguage(event.target.value)) {
            setLanguage(event.target.value);
          }
        }}
        className="min-h-14 rounded-control border-2 border-line-strong bg-surface px-3 py-2 text-base font-semibold text-ink"
      >
        {SUPPORTED_LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}

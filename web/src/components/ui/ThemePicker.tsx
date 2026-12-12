import { useId } from 'react';
import { cn } from '../../styles/cn';
import type { Theme } from '../../context/AccessibilityContext';

export type ThemeChoice = {
  value: Theme;
  label: string;
  isDefault?: boolean;
};

type ThemePickerProps = {
  /** Accessible name of the group. Usually the card heading. */
  label: string;
  value: Theme;
  options: readonly ThemeChoice[];
  onChange: (value: Theme) => void;
  /** Visible text next to the chosen theme, e.g. "Selected". */
  selectedLabel: string;
  /** Visible hint under the official theme, e.g. "Official default theme". */
  defaultLabel: string;
  className?: string;
};

/**
 * Colour preview picker for the four interface themes.
 *
 * Every option carries its own `data-theme` attribute, so the swatch renders
 * that theme's real palette through the shared CSS variables instead of a
 * duplicated colour list in TypeScript.
 */
export function ThemePicker({
  label,
  value,
  options,
  onChange,
  selectedLabel,
  defaultLabel,
  className,
}: ThemePickerProps) {
  const name = useId();

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('grid gap-3 sm:grid-cols-2', className)}
    >
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            data-theme={option.value}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-control border-2 p-3',
              'has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
              checked
                ? 'border-brand bg-brand-soft'
                : 'border-line-strong bg-surface hover:border-brand',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className="theme-swatch h-9 w-9 shrink-0 rounded-full border-2 border-line"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold text-ink">{option.label}</span>
              {option.isDefault ? (
                <span className="block text-sm text-muted">{defaultLabel}</span>
              ) : null}
              {checked ? (
                <span className="mt-0.5 block text-sm font-bold text-brand-soft-ink">
                  <span aria-hidden="true">✓ </span>
                  {selectedLabel}
                </span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

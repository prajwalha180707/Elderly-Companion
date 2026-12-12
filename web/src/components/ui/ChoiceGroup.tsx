import { useId } from 'react';
import { cn } from '../../styles/cn';

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

type ChoiceGroupProps<T extends string> = {
  /** Accessible name of the group. Usually the card heading. */
  label: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  className?: string;
};

/**
 * Single-choice group built on native radio inputs.
 *
 * Radios keep arrow-key navigation and screen-reader announcements for free,
 * and the selected option is marked with a border and a background *and* a
 * checked radio, so colour is never the only signal.
 */
export function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: ChoiceGroupProps<T>) {
  const name = useId();

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('flex flex-wrap gap-3', className)}
    >
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.value}
            className={cn(
              'flex min-h-14 min-w-40 flex-1 cursor-pointer items-center gap-3 rounded-control border-2 px-5 py-3 text-lg font-semibold',
              'has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
              checked
                ? 'border-brand bg-brand-soft text-brand-soft-ink'
                : 'border-line-strong bg-surface text-ink hover:bg-canvas',
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="h-6 w-6 shrink-0 accent-brand"
            />
            <span className="min-w-0">
              <span className="block">{option.label}</span>
              {option.description ? (
                <span className="mt-1 block text-base font-normal text-muted">
                  {option.description}
                </span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

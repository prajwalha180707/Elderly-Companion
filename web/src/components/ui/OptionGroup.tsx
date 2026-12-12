import { useId } from 'react';
import { cn } from '../../styles/cn';

export type OptionGroupOption<T extends string> = {
  value: T;
  label: string;
};

type OptionGroupProps<T extends string> = {
  legend: string;
  helpText?: string;
  value: T;
  options: readonly OptionGroupOption<T>[];
  onChange: (value: T) => void;
  className?: string;
};

/**
 * Accessible single-choice group built on native radio inputs, so arrow-key
 * navigation and screen-reader announcements work without extra JavaScript.
 */
export function OptionGroup<T extends string>({
  legend,
  helpText,
  value,
  options,
  onChange,
  className,
}: OptionGroupProps<T>) {
  const name = useId();
  const helpId = `${name}-help`;

  return (
    <fieldset
      className={cn(
        'rounded-card border-2 border-line bg-surface p-6 shadow-card',
        className,
      )}
      aria-describedby={helpText ? helpId : undefined}
    >
      <legend className="px-2 text-lg font-bold text-ink">{legend}</legend>
      {helpText ? (
        <p id={helpId} className="mt-1 text-base text-muted">
          {helpText}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                'flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 px-5 py-3 text-lg font-semibold',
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
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

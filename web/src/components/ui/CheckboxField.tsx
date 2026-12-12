import { useId, type InputHTMLAttributes } from 'react';
import { cn } from '../../styles/cn';

export type CheckboxFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> & {
  label: string;
  helpText?: string;
  error?: string;
  className?: string;
};

/** Checkbox with a large click target and accessible label. */
export function CheckboxField({
  label,
  helpText,
  error,
  className,
  ...rest
}: CheckboxFieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [helpText ? helpId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-start gap-3">
        <input
          {...rest}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy === '' ? undefined : describedBy}
          className="mt-1 h-6 w-6 shrink-0 accent-brand"
        />
        <label htmlFor={id} className="text-lg font-semibold text-ink">
          {label}
        </label>
      </div>

      {helpText ? (
        <p id={helpId} className="text-base text-muted">
          {helpText}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="text-base font-semibold text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

import { useId, type InputHTMLAttributes } from 'react';
import { cn } from '../../styles/cn';

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  label: string;
  helpText?: string;
  error?: string;
  className?: string;
};

/**
 * Labelled text input with optional help text and an error message. The error
 * is wired through `aria-describedby` and `aria-invalid` so screen readers
 * announce it when the field receives focus.
 */
export function TextField({
  label,
  helpText,
  error,
  className,
  required,
  ...rest
}: TextFieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [helpText ? helpId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="text-lg font-semibold text-ink">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger">
            {' '}
            *
          </span>
        ) : null}
      </label>

      <input
        {...rest}
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy === '' ? undefined : describedBy}
        className={cn(
          'min-h-14 w-full rounded-control border-2 bg-surface px-4 py-3 text-lg text-ink',
          'placeholder:text-muted',
          error ? 'border-danger' : 'border-line-strong',
        )}
      />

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

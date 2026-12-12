import { useId } from 'react';
import { cn } from '../../styles/cn';
import { Button } from './Button';

type RangeControlProps = {
  /** Accessible name for the slider, usually the card title. */
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue?: number;
  suffix?: string;
  onChange: (value: number) => void;
  onReset?: () => void;
  resetLabel?: string;
  className?: string;
};

/**
 * Percentage slider with a large thumb, a prominent value readout and the
 * minimum/maximum marked below the track. The visible readout is hidden from
 * assistive technology because the slider exposes the same value itself.
 */
export function RangeControl({
  label,
  value,
  min,
  max,
  step,
  defaultValue,
  suffix = '%',
  onChange,
  onReset,
  resetLabel,
  className,
}: RangeControlProps) {
  const id = useId();
  const canReset = onReset !== undefined && (defaultValue === undefined || value !== defaultValue);

  return (
    <div className={cn('flex flex-col', className)}>
      <p className="text-3xl font-bold tabular-nums text-ink" aria-hidden="true">
        {value}
        {suffix}
      </p>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="range"
        className="range-input mt-3"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value}${suffix}`}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="mt-1 flex justify-between text-sm font-semibold text-muted">
        <span>
          {min}
          {suffix}
        </span>
        <span>
          {max}
          {suffix}
        </span>
      </div>
      {canReset ? (
        <div className="mt-4">
          <Button variant="quiet" onClick={onReset}>
            {resetLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

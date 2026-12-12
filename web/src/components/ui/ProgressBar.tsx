import { cn } from '../../styles/cn';

type ProgressBarProps = {
  label: string;
  value: number;
  className?: string;
};

/** Accessible progress bar; the numeric value is always shown in text. */
export function ProgressBar({ label, value, className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-muted">{label}</span>
        <span className="text-sm font-bold text-ink">{clamped}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3 w-full overflow-hidden rounded-full bg-line/60"
      >
        <div
          className="h-full rounded-full bg-accent"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

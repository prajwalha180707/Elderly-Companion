import type { ReactNode } from 'react';
import { cn } from '../../styles/cn';

export type BadgeTone = 'brand' | 'accent' | 'neutral' | 'warning' | 'success';

const TONES: Record<BadgeTone, string> = {
  brand: 'bg-brand-soft text-brand-soft-ink border-brand/30',
  accent: 'bg-accent-soft text-accent-soft-ink border-accent/30',
  neutral: 'bg-surface-muted text-muted border-line',
  warning: 'bg-warning-soft text-warning border-warning/30',
  success: 'bg-success-soft text-success border-success/30',
};

type BadgeProps = {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
};

/** Small status label. Always includes text, never colour alone. */
export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-semibold',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

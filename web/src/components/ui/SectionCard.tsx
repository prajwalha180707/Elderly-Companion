import { useId, type ReactNode } from 'react';
import { cn } from '../../styles/cn';

type SectionCardTone = 'plain' | 'brand' | 'accent';

const TONES: Record<SectionCardTone, string> = {
  plain: 'border-line bg-surface',
  brand: 'border-brand/25 bg-brand-soft/60',
  accent: 'border-accent/25 bg-accent-soft/70',
};

type SectionCardProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  eyebrow?: string;
  tone?: SectionCardTone;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/**
 * Large surface used for module panels. The section is wired to its heading
 * with `aria-labelledby`, so screen-reader users can jump between panels.
 */
export function SectionCard({
  title,
  description,
  icon,
  eyebrow,
  tone = 'plain',
  footer,
  children,
  className,
}: SectionCardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'flex h-full flex-col rounded-card border-2 p-5 shadow-card sm:p-6',
        TONES[tone],
        className,
      )}
    >
      <div className="flex items-start gap-4">
        {icon ? (
          <span
            className={cn(
              'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
              tone === 'accent'
                ? 'bg-accent text-accent-ink'
                : 'bg-brand text-brand-ink',
            )}
          >
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-sm font-bold uppercase tracking-wide text-muted">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className="text-2xl font-bold leading-tight text-ink">
            {title}
          </h2>
          {description ? (
            <p className="mt-2 text-base leading-relaxed text-muted">{description}</p>
          ) : null}
        </div>
      </div>

      {children ? <div className="mt-5 flex-1 text-base text-ink">{children}</div> : null}
      {footer ? <div className="mt-6">{footer}</div> : null}
    </section>
  );
}

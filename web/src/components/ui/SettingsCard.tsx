import { useId, type ReactNode } from 'react';
import { cn } from '../../styles/cn';

type SettingsCardProps = {
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/**
 * One card in the accessibility control centre.
 *
 * The heading sits fully inside the card (no fieldset/legend border overlap)
 * and the card is exposed as a named group so screen-reader users can jump
 * between settings. Every settings section uses the same padding and spacing.
 */
export function SettingsCard({
  title,
  description,
  children,
  footer,
  className,
}: SettingsCardProps) {
  const headingId = useId();

  return (
    <section
      role="group"
      aria-labelledby={headingId}
      className={cn(
        'flex h-full flex-col rounded-card border-2 border-line bg-surface p-6 shadow-card',
        className,
      )}
    >
      <h2 id={headingId} className="text-xl font-bold leading-tight text-ink">
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-base leading-relaxed text-muted">{description}</p>
      ) : null}
      {children ? <div className="mt-4 flex-1">{children}</div> : null}
      {footer ? <div className="mt-5">{footer}</div> : null}
    </section>
  );
}

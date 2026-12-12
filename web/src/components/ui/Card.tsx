import type { ReactNode } from 'react';
import { cn } from '../../styles/cn';

type CardProps = {
  title: string;
  children?: ReactNode;
  footer?: ReactNode;
  icon?: ReactNode;
  headingLevel?: 2 | 3;
  accent?: boolean;
  className?: string;
};

export function Card({
  title,
  children,
  footer,
  icon,
  headingLevel = 3,
  accent = false,
  className,
}: CardProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <div
      className={cn(
        'flex h-full flex-col rounded-card border-2 border-line bg-surface p-6 shadow-card',
        className,
      )}
    >
      {icon ? (
        <span
          className={cn(
            'mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl',
            accent ? 'bg-accent-soft text-accent' : 'bg-brand-soft text-brand',
          )}
        >
          {icon}
        </span>
      ) : null}
      <Heading className="text-xl font-bold text-ink">{title}</Heading>
      {children ? (
        <div className="mt-3 flex-1 text-base leading-relaxed text-muted">{children}</div>
      ) : null}
      {footer ? <div className="mt-6">{footer}</div> : null}
    </div>
  );
}

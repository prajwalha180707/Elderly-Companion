import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '../../styles/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'quiet';

const BASE =
  'inline-flex min-h-14 items-center justify-center gap-2 rounded-control border-2 px-6 py-3 text-center text-lg font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-brand bg-brand text-brand-ink shadow-card hover:border-brand-strong hover:bg-brand-strong',
  secondary: 'border-brand bg-surface text-brand hover:bg-brand-soft',
  accent:
    'border-accent bg-accent text-accent-ink shadow-card hover:border-accent-strong hover:bg-accent-strong',
  quiet: 'border-transparent bg-transparent text-brand hover:bg-brand-soft',
};

function buttonClasses(
  variant: ButtonVariant = 'primary',
  fullWidth = false,
): string {
  return cn(BASE, VARIANTS[variant], fullWidth && 'w-full');
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses(variant, fullWidth), className)}
      {...rest}
    >
      {children}
    </button>
  );
}

type ButtonLinkProps = Omit<LinkProps, 'className'> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

export function ButtonLink({
  variant = 'primary',
  fullWidth = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses(variant, fullWidth), className)} {...rest}>
      {children}
    </Link>
  );
}

import type { ReactNode } from 'react';
import { cn } from '../../styles/cn';

type ContainerProps = {
  children: ReactNode;
  className?: string;
};

/** Shared page width and horizontal padding for header, main and footer. */
export function Container({ children, className }: ContainerProps) {
  return (
    <div className={cn('mx-auto w-full max-w-6xl px-4 sm:px-6', className)}>{children}</div>
  );
}

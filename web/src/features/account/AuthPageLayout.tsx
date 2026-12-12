import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';

type AuthPageLayoutProps = {
  title: string;
  description: string;
  children: ReactNode;
  footerPrompt: string;
  footerActionLabel: string;
  footerActionTo: string;
};

/**
 * Shared shell for the sign-in, registration and password-reset screens.
 */
export function AuthPageLayout({
  title,
  description,
  children,
  footerPrompt,
  footerActionLabel,
  footerActionTo,
}: AuthPageLayoutProps) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader title={title} description={description} />

      <div className="rounded-card border-2 border-line bg-surface p-5 shadow-card sm:p-7">
        {children}
      </div>

      <p className="mt-6 text-center text-lg text-muted">
        {footerPrompt}{' '}
        <Link to={footerActionTo} className="font-semibold text-brand underline">
          {footerActionLabel}
        </Link>
      </p>
    </div>
  );
}

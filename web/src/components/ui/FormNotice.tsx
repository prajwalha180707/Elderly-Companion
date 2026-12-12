import type { ReactNode } from 'react';
import { cn } from '../../styles/cn';
import { AlertIcon, CheckIcon, InfoIcon } from './icons';

export type NoticeTone = 'info' | 'success' | 'error';

const TONE_STYLES: Record<NoticeTone, string> = {
  info: 'border-brand bg-brand-soft text-brand-soft-ink',
  success: 'border-success bg-success-soft text-success',
  error: 'border-danger bg-danger-soft text-danger',
};

const TONE_ICONS: Record<NoticeTone, ReactNode> = {
  info: <InfoIcon className="h-7 w-7" />,
  success: <CheckIcon className="h-7 w-7" />,
  error: <AlertIcon className="h-7 w-7" />,
};

type FormNoticeProps = {
  tone: NoticeTone;
  title: string;
  children?: ReactNode;
  className?: string;
};

/**
 * Status panel used for form feedback. Colour is never the only signal: each
 * tone also has its own icon and wording, and errors are announced politely.
 */
export function FormNotice({ tone, title, children, className }: FormNoticeProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : tone === 'success' ? 'status' : undefined}
      className={cn(
        'flex items-start gap-3 rounded-card border-2 p-4 sm:p-5',
        TONE_STYLES[tone],
        className,
      )}
    >
      <span className="mt-0.5 shrink-0">{TONE_ICONS[tone]}</span>
      <div>
        <p className="text-lg font-bold">{title}</p>
        {children ? (
          <div className="mt-1 text-base leading-relaxed">{children}</div>
        ) : null}
      </div>
    </div>
  );
}

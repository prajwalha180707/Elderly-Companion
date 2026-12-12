import { Link } from 'react-router-dom';
import { useTranslation } from '../../hooks/useTranslation';
import { cn } from '../../styles/cn';
import { Avatar } from '../ui/Avatar';

type AccountEntryProps = {
  /** `menu` renders a full-width row inside the mobile navigation panel. */
  variant?: 'compact' | 'menu';
  className?: string;
};

/** Header entry point for the profile and account screen. */
export function AccountEntry({ variant = 'compact', className }: AccountEntryProps) {
  const { t } = useTranslation();

  return (
    <Link
      to="/profile"
      className={cn(
        'inline-flex min-h-14 items-center gap-2 rounded-control border-2 border-line bg-surface px-3 py-2 text-ink no-underline hover:border-brand hover:bg-brand-soft',
        variant === 'menu' && 'w-full px-4 py-3',
        className,
      )}
    >
      <Avatar />
      <span className="text-base font-semibold">{t('nav.profile')}</span>
    </Link>
  );
}

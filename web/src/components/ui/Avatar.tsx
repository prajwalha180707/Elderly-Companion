import { cn } from '../../styles/cn';
import { UserIcon } from './icons';

export type AvatarSize = 'small' | 'large';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  small: 'h-11 w-11',
  large: 'h-24 w-24',
};

const ICON_CLASSES: Record<AvatarSize, string> = {
  small: 'h-6 w-6',
  large: 'h-12 w-12',
};

type AvatarProps = {
  size?: AvatarSize;
  className?: string;
};

/**
 * Placeholder avatar for guest mode. It is decorative: the person icon is
 * hidden from assistive technology and the surrounding text names the account.
 */
export function Avatar({ size = 'small', className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border-2 border-brand bg-brand-soft text-brand',
        SIZE_CLASSES[size],
        className,
      )}
    >
      <UserIcon className={ICON_CLASSES[size]} />
    </span>
  );
}

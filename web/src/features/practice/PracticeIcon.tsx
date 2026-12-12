import {
  ChatIcon,
  ClipboardIcon,
  DocumentIcon,
  MailIcon,
  TrainIcon,
  WalletIcon,
} from '../../components/ui/icons';
import type { PracticeTask } from './types';

/** Decorative icon for a practice task; the title is always shown in text. */
export function PracticeIcon({
  icon,
  className,
}: {
  icon: PracticeTask['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'train':
      return <TrainIcon className={className} />;
    case 'upi':
      return <WalletIcon className={className} />;
    case 'document':
      return <DocumentIcon className={className} />;
    case 'whatsapp':
      return <ChatIcon className={className} />;
    case 'email':
      return <MailIcon className={className} />;
    case 'form':
      return <ClipboardIcon className={className} />;
  }
}

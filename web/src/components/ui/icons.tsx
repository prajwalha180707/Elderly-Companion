import type { ReactNode } from 'react';
import { cn } from '../../styles/cn';

type IconProps = {
  className?: string;
};

type IconShellProps = IconProps & {
  children: ReactNode;
};

/**
 * Shared wrapper for the decorative line icons. Icons never carry meaning on
 * their own, so they are hidden from assistive technology; every icon in the
 * interface is paired with a visible text label.
 */
function IconShell({ children, className }: IconShellProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn('h-6 w-6', className)}
    >
      {children}
    </svg>
  );
}

export function ChatIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z" />
      <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />
    </IconShell>
  );
}

export function BookIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </IconShell>
  );
}

export function CareIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      <path d="M3.2 12H9l.8-2 2 5 2-7 1.4 4h5.6" />
    </IconShell>
  );
}

export function ServicesIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </IconShell>
  );
}

export function FamilyIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </IconShell>
  );
}

export function ShieldIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </IconShell>
  );
}

export function UserIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </IconShell>
  );
}

export function InfoIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-5" />
      <path d="M12 8h.01" />
    </IconShell>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </IconShell>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 9v5" />
      <path d="M12 17.5h.01" />
    </IconShell>
  );
}

export function MicIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21" />
      <path d="M8.5 21h7" />
    </IconShell>
  );
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M3 10h18" />
      <path d="M8 3v4M16 3v4" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" />
    </IconShell>
  );
}

export function PillIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)" />
      <path d="M9 9l6 6" />
    </IconShell>
  );
}

export function PhoneIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M6.5 3h3l1.5 5-2.2 1.6a12 12 0 0 0 5.6 5.6L16 13l5 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 4.2 2 2 0 0 1 6 3Z" />
    </IconShell>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </IconShell>
  );
}

export function GlobeIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18Z" />
    </IconShell>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
      <path d="M12 14.5v2.5" />
    </IconShell>
  );
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M4 12h15" />
      <path d="m13.5 6.5 5.5 5.5-5.5 5.5" />
    </IconShell>
  );
}

export function BuildingIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21" />
      <path d="M15 9h3.5A1.5 1.5 0 0 1 20 10.5V21" />
      <path d="M2.5 21h19" />
      <path d="M7.5 8h3M7.5 12h3M7.5 16h3" />
    </IconShell>
  );
}

export function WalletIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <path d="M16.5 14.5h1.5" />
    </IconShell>
  );
}

export function TrainIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="5" y="3" width="14" height="14" rx="3" />
      <path d="M5 11h14" />
      <path d="M9 6.5h.01M15 6.5h.01" />
      <path d="m8 21 2-4M16 21l-2-4" />
      <path d="M8 17h8" />
    </IconShell>
  );
}

export function DocumentIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M6 2.5h7l5 5V21a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 21V2.5Z" />
      <path d="M13 2.5v5h5" />
      <path d="M9 12h6M9 15.5h6" />
    </IconShell>
  );
}

export function MailIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="m3 7 9 6 9-6" />
    </IconShell>
  );
}

export function ClipboardIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="4.5" y="4" width="15" height="17" rx="2.5" />
      <path d="M9 4V2.5h6V4" />
      <path d="M8.5 9.5h7M8.5 13h7M8.5 16.5h4" />
    </IconShell>
  );
}

/** Two overlapping sheets: the conventional "copy" symbol. */
export function CopyIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <rect x="8.5" y="8.5" width="11" height="12" rx="2" />
      <path d="M15.5 5.5V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8.5a2 2 0 0 0 2 2h.5" />
    </IconShell>
  );
}

/** A speaker with sound waves, used for "Read aloud". */
export function SpeakerIcon({ className }: IconProps) {
  return (
    <IconShell className={className}>
      <path d="M4 9.5h3L12 5v14l-5-4.5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
      <path d="M16 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </IconShell>
  );
}

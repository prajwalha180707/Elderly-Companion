/**
 * Official Elderly Companion brand mark.
 *
 * An open book (learning and knowledge) with a heart nestled in its pages
 * (companionship and trust). Drawn inline with `currentColor` so it inherits
 * the Teal & Sage theme wherever it is placed. It is decorative: the brand name
 * beside it already conveys the meaning to assistive technology.
 */
export function Logo() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className="h-11 w-11 shrink-0 text-brand"
    >
      <circle cx="24" cy="24" r="22" fill="currentColor" opacity="0.12" />
      <path
        d="M24 14C20 11.5 13 10.5 6.5 11.5V33.5C13 32.5 20 33.5 24 36C28 33.5 35 32.5 41.5 33.5V11.5C35 10.5 28 11.5 24 14Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M24 29C24 29 16.9 24.6 16.9 19.8C16.9 17.3 18.9 15.4 21.2 15.4C22.5 15.4 23.5 16.1 24 17.1C24.5 16.1 25.5 15.4 26.8 15.4C29.1 15.4 31.1 17.3 31.1 19.8C31.1 24.6 24 29 24 29Z"
        fill="currentColor"
      />
    </svg>
  );
}

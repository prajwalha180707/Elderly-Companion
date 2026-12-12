/**
 * Account state for the current browser session.
 *
 * The authenticated variant is filled from the backend profile response; no
 * credentials or profile details are stored in this type's placeholders.
 */
export type AccountStatus =
  | { mode: 'guest' }
  | {
      mode: 'authenticated';
      displayName: string;
      email: string;
      dateOfBirth: string | null;
      age: number | null;
      gender: string | null;
      phone: string | null;
    };

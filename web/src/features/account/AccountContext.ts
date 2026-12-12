import { createContext, useContext } from 'react';
import type {
  Language,
  Profile,
  ProfileUpdateInput,
  RegisterInput,
  SignInInput,
} from './accountApi';

export type AccountContextValue = {
  status: 'loading' | 'guest' | 'authenticated';
  profile: Profile | null;
  signIn: (input: SignInInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => void;
  refreshProfile: () => Promise<void>;
  updateProfile: (input: ProfileUpdateInput) => Promise<Profile>;
};

export const AccountContext = createContext<AccountContextValue | null>(null);

export function useAccountContext(): AccountContextValue {
  const context = useContext(AccountContext);
  if (!context) {
    throw new Error('useAccount must be used inside AccountProvider');
  }
  return context;
}

export type { Language, Profile };

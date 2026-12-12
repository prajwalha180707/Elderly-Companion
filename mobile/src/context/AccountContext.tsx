import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  clearTokens,
  fetchPreferences,
  fetchProfile,
  loadTokens,
  login as loginRequest,
  register as registerRequest,
  revokeServerSession,
  updateProfile as updateProfileRequest,
  type Preferences,
  type Profile,
  type ProfileUpdateInput,
  type RegisterInput,
  type SignInInput,
} from '../services/account';
import { useSettings, type Lang } from './SettingsContext';
import { isTheme } from '../theme/theme';

export type AccountStatus = 'loading' | 'guest' | 'authenticated';

export interface AccountContextValue {
  status: AccountStatus;
  profile: Profile | null;
  signIn: (input: SignInInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (input: ProfileUpdateInput) => Promise<Profile>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

function isLang(value: string): value is Lang {
  return value === 'en' || value === 'hi' || value === 'kn';
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const { update: updateSettings } = useSettings();
  const [status, setStatus] = useState<AccountStatus>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const mounted = useRef(true);
  const sessionVersion = useRef(0);
  const authRequest = useRef<Promise<void> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const adoptProfile = useCallback(
    (next: Profile) => {
      if (!mounted.current) return;
      setProfile(next);
      setStatus('authenticated');
      if (isLang(next.preferred_language)) {
        updateSettings({ language: next.preferred_language });
      }
    },
    [updateSettings],
  );

  const syncPreferencesFromServer = useCallback(async (version = sessionVersion.current) => {
    try {
      const prefs: Preferences = await fetchPreferences();
      if (!mounted.current || version !== sessionVersion.current) return;
      // Only adopt fields the server actually sent, so an older response can
      // never overwrite a saved local choice with a default value.
      updateSettings({
        ...(typeof prefs.text_scale === 'number' ? { textScale: prefs.text_scale } : {}),
        ...(isTheme(prefs.theme) ? { theme: prefs.theme } : {}),
        ...(typeof prefs.brightness === 'number' ? { brightness: prefs.brightness } : {}),
        ...(typeof prefs.high_contrast === 'boolean'
          ? { highContrast: prefs.high_contrast }
          : {}),
      });
    } catch {
      // Keep local accessibility choices if preferences cannot be fetched.
    }
  }, [updateSettings]);

  const refreshProfile = useCallback(async () => {
    const version = sessionVersion.current;
    const next = await fetchProfile();
    if (version !== sessionVersion.current) return;
    adoptProfile(next);
    void syncPreferencesFromServer(version);
  }, [adoptProfile, syncPreferencesFromServer]);

  useEffect(() => {
    let active = true;
    (async () => {
      const tokens = await loadTokens();
      if (!tokens) {
        if (active && mounted.current) {
          setStatus('guest');
        }
        return;
      }

      try {
        const next = await fetchProfile();
        if (active && mounted.current) {
          adoptProfile(next);
          void syncPreferencesFromServer();
        }
      } catch {
        await clearTokens();
        if (active && mounted.current) {
          setProfile(null);
          setStatus('guest');
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [adoptProfile, syncPreferencesFromServer]);

  const signIn = useCallback(
    async (input: SignInInput) => {
      if (authRequest.current) return authRequest.current;
      const version = ++sessionVersion.current;
      const request = (async () => {
        await loginRequest(input);
        if (version !== sessionVersion.current) {
          await clearTokens();
          return;
        }
        void syncPreferencesFromServer(version);
        const next = await fetchProfile();
        if (version === sessionVersion.current) adoptProfile(next);
      })();
      authRequest.current = request;
      try {
        await request;
      } finally {
        if (authRequest.current === request) authRequest.current = null;
      }
    },
    [adoptProfile, syncPreferencesFromServer],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      if (authRequest.current) return authRequest.current;
      const version = ++sessionVersion.current;
      const request = (async () => {
        await registerRequest(input);
        await loginRequest({ email: input.email, password: input.password });
        if (version !== sessionVersion.current) {
          await clearTokens();
          return;
        }
        void syncPreferencesFromServer(version);
        const next = await fetchProfile();
        if (version === sessionVersion.current) adoptProfile(next);
      })();
      authRequest.current = request;
      try {
        await request;
      } finally {
        if (authRequest.current === request) authRequest.current = null;
      }
    },
    [adoptProfile, syncPreferencesFromServer],
  );

  const signOut = useCallback(async () => {
    sessionVersion.current += 1;
    const tokens = await loadTokens();
    await clearTokens();
    if (tokens) void revokeServerSession(tokens);
    if (mounted.current) {
      setProfile(null);
      setStatus('guest');
    }
  }, []);

  const updateProfile = useCallback(
    async (input: ProfileUpdateInput) => {
      const next = await updateProfileRequest(input);
      adoptProfile(next);
      return next;
    },
    [adoptProfile],
  );

  const value = useMemo<AccountContextValue>(
    () => ({
      status,
      profile,
      signIn,
      register,
      signOut,
      refreshProfile,
      updateProfile,
    }),
    [status, profile, signIn, register, signOut, refreshProfile, updateProfile],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider');
  return ctx;
}

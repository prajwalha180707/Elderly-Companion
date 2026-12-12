import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAccessibility, isTheme } from '../../context/AccessibilityContext';
import { useLanguage } from '../../context/LanguageContext';
import { isLanguage } from '../../i18n';
import {
  AccountContext,
  type AccountContextValue,
} from './AccountContext';
import {
  fetchPreferences,
  fetchProfile,
  forgetSession,
  revokeServerSession,
  login as loginRequest,
  register as registerRequest,
  updateProfile as updateProfileRequest,
  type Preferences,
  type Profile,
  type ProfileUpdateInput,
  type RegisterInput,
  type SignInInput,
} from './accountApi';
import { loadTokens } from './tokens';

export function AccountProvider({ children }: { children: ReactNode }) {
  const { setLanguage } = useLanguage();
  const {
    setTextScale,
    setTheme,
    setBrightness,
    setContrast,
    setReadAloud,
    setVoiceSpeed,
    setSimpleNav,
  } = useAccessibility();
  const [status, setStatus] = useState<'loading' | 'guest' | 'authenticated'>(
    loadTokens() ? 'loading' : 'guest',
  );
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

  const applyProfileLanguage = useCallback(
    (next: Profile) => {
      const code = next.preferred_language;
      if (isLanguage(code)) {
        setLanguage(code);
      }
    },
    [setLanguage],
  );

  // Only adopt preference fields the backend actually sends, so an older
  // response can never overwrite a saved local choice with a default.
  const applyBackendPreferences = useCallback(
    (prefs: Preferences) => {
      if (typeof prefs.text_scale === 'number') {
        setTextScale(prefs.text_scale);
      }
      if (isTheme(prefs.theme)) {
        setTheme(prefs.theme);
      }
      if (typeof prefs.brightness === 'number') {
        setBrightness(prefs.brightness);
      }
      setContrast(prefs.high_contrast ? 'high' : 'standard');
      setReadAloud(prefs.read_aloud);
      setVoiceSpeed(prefs.speech_speed < 0.9 ? 'slow' : 'normal');
      setSimpleNav(prefs.simplified_navigation);
    },
    [
      setBrightness,
      setContrast,
      setReadAloud,
      setSimpleNav,
      setTextScale,
      setTheme,
      setVoiceSpeed,
    ],
  );

  const syncPreferencesFromServer = useCallback(async (version = sessionVersion.current) => {
    try {
      const prefs = await fetchPreferences();
      if (mounted.current && version === sessionVersion.current) {
        applyBackendPreferences(prefs);
      }
    } catch {
      // Older or mocked backends without /profile/preferences keep local choices.
    }
  }, [applyBackendPreferences]);

  const adoptProfile = useCallback(
    (next: Profile) => {
      setProfile(next);
      setStatus('authenticated');
      applyProfileLanguage(next);
    },
    [applyProfileLanguage],
  );

  const refreshProfile = useCallback(async () => {
    const version = sessionVersion.current;
    const next = await fetchProfile();
    if (mounted.current && version === sessionVersion.current) {
      adoptProfile(next);
      void syncPreferencesFromServer();
    }
  }, [adoptProfile, syncPreferencesFromServer]);

  useEffect(() => {
    if (!loadTokens()) {
      setStatus('guest');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const next = await fetchProfile();
        if (!cancelled && mounted.current) {
          adoptProfile(next);
          void syncPreferencesFromServer();
        }
      } catch {
        if (!cancelled) {
          forgetSession();
          setProfile(null);
          setStatus('guest');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [adoptProfile, syncPreferencesFromServer]);

  const signIn = useCallback(
    async (input: SignInInput) => {
      if (authRequest.current) return authRequest.current;
      const version = ++sessionVersion.current;
      const request = (async () => {
        await loginRequest(input);
        if (version !== sessionVersion.current) {
          forgetSession();
          return;
        }
        const preferences = syncPreferencesFromServer(version);
        const next = await fetchProfile();
        if (!mounted.current || version !== sessionVersion.current) return;
        adoptProfile(next);
        void preferences;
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
        // Registration does not return tokens, so sign in with the new account.
        await loginRequest({ email: input.email, password: input.password, remember: false });
        if (version !== sessionVersion.current) {
          forgetSession();
          return;
        }
        const preferences = syncPreferencesFromServer(version);
        const next = await fetchProfile();
        if (!mounted.current || version !== sessionVersion.current) return;
        adoptProfile(next);
        void preferences;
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

  const signOut = useCallback(() => {
    sessionVersion.current += 1;
    revokeServerSession();
    forgetSession();
    setProfile(null);
    setStatus('guest');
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

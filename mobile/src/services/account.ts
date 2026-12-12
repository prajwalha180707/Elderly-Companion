import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Lang, Theme } from '../context/SettingsContext';
import { API_V1_PREFIX, ApiError, apiFetch } from './api';

const TOKENS_KEY = 'ec.mobile.tokens.v1';

export type Gender = 'female' | 'male' | 'other' | 'prefer_not_to_say';

export type StoredTokens = {
  accessToken: string;
  refreshToken: string;
};

export type TokenPair = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
};

export type Profile = {
  user_id: string;
  full_name: string;
  email: string;
  preferred_language: string;
  date_of_birth: string | null;
  age: number | null;
  gender: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
};

export type Preferences = {
  text_scale: number;
  theme: Theme;
  brightness: number;
  high_contrast: boolean;
  read_aloud: boolean;
  speech_speed: number;
  simplified_navigation: boolean;
  notification_reminders: boolean;
  notification_family: boolean;
  updated_at: string;
};

export type SignInInput = {
  email: string;
  password: string;
};

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  language: Lang;
};

export type ProfileUpdateInput = {
  full_name?: string;
  preferred_language?: Lang;
  date_of_birth?: string | null;
  gender?: Gender | null;
  phone?: string | null;
};

export type PreferenceUpdateInput = Partial<Omit<Preferences, 'updated_at'>>;

export const MIN_PASSWORD_LENGTH = 8;
export const MIN_BIRTH_YEAR = 1900;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{6,20}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidPassword(value: string): boolean {
  return value.length >= MIN_PASSWORD_LENGTH;
}

export function isStrongPassword(value: string): boolean {
  return (
    value.length >= MIN_PASSWORD_LENGTH &&
    /[A-Za-z]/.test(value) &&
    /[0-9]/.test(value)
  );
}

export function isValidDateOfBirth(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return false;
  }
  const [yText, mText, dText] = trimmed.split('-');
  const year = Number(yText);
  const month = Number(mText);
  const day = Number(dText);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return false;
  }
  if (year < MIN_BIRTH_YEAR) {
    return false;
  }
  const today = new Date();
  const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return parsed <= todayLocal;
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }
  return PHONE_PATTERN.test(trimmed);
}

export async function loadTokens(): Promise<StoredTokens | null> {
  try {
    let raw: string | null;
    if (Platform.OS === 'web') {
      raw = await AsyncStorage.getItem(TOKENS_KEY);
    } else {
      raw = await SecureStore.getItemAsync(TOKENS_KEY);
      if (raw === null) {
        const legacy = await AsyncStorage.getItem(TOKENS_KEY);
        if (legacy !== null) {
          await SecureStore.setItemAsync(TOKENS_KEY, legacy);
          await AsyncStorage.removeItem(TOKENS_KEY);
          raw = legacy;
        }
      }
    }
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'accessToken' in parsed &&
      typeof parsed.accessToken === 'string' &&
      'refreshToken' in parsed &&
      typeof parsed.refreshToken === 'string'
    ) {
      return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveTokens(tokens: StoredTokens): Promise<void> {
  const raw = JSON.stringify(tokens);
  if (Platform.OS === 'web') await AsyncStorage.setItem(TOKENS_KEY, raw);
  else await SecureStore.setItemAsync(TOKENS_KEY, raw);
}

export async function clearTokens(): Promise<void> {
  try {
    await AsyncStorage.removeItem(TOKENS_KEY);
    await SecureStore.deleteItemAsync(TOKENS_KEY);
  } catch {
    // Best-effort clear.
  }
}

export async function revokeServerSession(tokens?: StoredTokens): Promise<void> {
  const session = tokens ?? await loadTokens();
  if (!session) return;
  try {
    await apiFetch<void>(v1('/auth/logout'), {
      method: 'POST',
      body: JSON.stringify({ refresh_token: session.refreshToken }),
    });
  } catch {
    // Local sign-out remains available when the API cannot be reached.
  }
}

function v1(path: string): string {
  return `${API_V1_PREFIX}${path}`;
}

async function refreshTokenPair(refreshToken: string): Promise<TokenPair> {
  return apiFetch<TokenPair>(v1('/auth/refresh'), {
    method: 'POST',
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
}

let refreshInFlight: { refreshToken: string; promise: Promise<TokenPair> } | null = null;

function refreshOnce(refreshToken: string): Promise<TokenPair> {
  if (refreshInFlight?.refreshToken === refreshToken) return refreshInFlight.promise;
  const promise = refreshTokenPair(refreshToken).finally(() => {
    if (refreshInFlight?.promise === promise) refreshInFlight = null;
  });
  refreshInFlight = { refreshToken, promise };
  return promise;
}

export async function authorizedRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const tokens = await loadTokens();
  const headersWithToken = (token?: string): Record<string, string> => ({
    ...(init.headers as Record<string, string> | undefined),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  try {
    return await apiFetch<T>(v1(path), {
      ...init,
      headers: headersWithToken(tokens?.accessToken),
    });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !tokens) {
      throw error;
    }
    let nextAccessToken: string;
    try {
      const current = await loadTokens();
      if (!current) throw error;
      if (current.refreshToken !== tokens.refreshToken) {
        nextAccessToken = current.accessToken;
      } else {
        const refreshed = await refreshOnce(tokens.refreshToken);
        const stillCurrent = await loadTokens();
        if (stillCurrent?.refreshToken === tokens.refreshToken) {
          nextAccessToken = refreshed.access_token;
          await saveTokens({
            accessToken: refreshed.access_token,
            refreshToken: refreshed.refresh_token,
          });
        } else if (stillCurrent) {
          nextAccessToken = stillCurrent.accessToken;
        } else {
          throw error;
        }
      }
    } catch {
      if ((await loadTokens())?.refreshToken === tokens.refreshToken) await clearTokens();
      throw error;
    }
    return apiFetch<T>(v1(path), {
      ...init,
      headers: headersWithToken(nextAccessToken),
    });
  }
}

export async function login({ email, password }: SignInInput): Promise<void> {
  const tokens = await apiFetch<TokenPair>(v1('/auth/login'), {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });
  await saveTokens({
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
  });
}

export async function register({
  fullName,
  email,
  password,
  language,
}: RegisterInput): Promise<void> {
  await apiFetch(v1('/auth/register'), {
    method: 'POST',
    body: JSON.stringify({
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      preferred_language: language,
    }),
  });
}

export async function fetchProfile(): Promise<Profile> {
  return authorizedRequest<Profile>('/profile');
}

export async function updateProfile(input: ProfileUpdateInput): Promise<Profile> {
  return authorizedRequest<Profile>('/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function fetchPreferences(): Promise<Preferences> {
  return authorizedRequest<Preferences>('/profile/preferences');
}

export async function updatePreferences(
  input: PreferenceUpdateInput,
): Promise<Preferences> {
  return authorizedRequest<Preferences>('/profile/preferences', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function authErrorKey(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'auth.errorGeneric';
  }
  switch (error.code) {
    case 'invalid_credentials':
      return 'auth.errorCredentials';
    case 'auth_rate_limited':
      return 'auth.errorRateLimited';
    case 'inactive_account':
      return 'auth.errorInactive';
    case 'email_already_registered':
      return 'auth.errorEmailTaken';
    case 'network_error':
      return 'auth.errorNetwork';
    case 'validation_error':
      return 'auth.errorValidation';
    default:
      return 'auth.errorGeneric';
  }
}

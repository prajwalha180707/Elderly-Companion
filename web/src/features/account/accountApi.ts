import { apiConfig, apiFetch, ApiError } from '../../services/api';
import type { Theme } from '../../context/AccessibilityContext';
import type { TranslationKey } from '../../i18n';
import {
  clearTokens,
  currentTokenPersistence,
  loadTokens,
  saveTokens,
} from './tokens';

/**
 * Typed client for the authentication and profile endpoints.
 *
 * Every request that needs an account sends the bearer access token. An
 * expired access token is exchanged once for a fresh pair; if that also fails
 * the stored tokens are discarded and the caller sees the original error.
 */

export type Language = 'en' | 'hi' | 'kn';
export type Gender = 'female' | 'male' | 'other' | 'prefer_not_to_say';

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
  is_admin?: boolean;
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

export type PreferenceUpdateInput = Partial<Omit<Preferences, 'updated_at'>>;

export type SignInInput = {
  email: string;
  password: string;
  remember: boolean;
};

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  language: Language;
};

export type ProfileUpdateInput = {
  full_name?: string;
  preferred_language?: Language;
  date_of_birth?: string | null;
  gender?: Gender | null;
  phone?: string | null;
};

function v1(path: string): string {
  return `${apiConfig.apiV1Prefix}${path}`;
}

function withJsonHeaders(init: RequestInit, token?: string): Headers {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return headers;
}

async function refreshTokenPair(refreshToken: string): Promise<TokenPair> {
  const body = JSON.stringify({ refresh_token: refreshToken });
  return apiFetch<TokenPair>(v1('/auth/refresh'), {
    method: 'POST',
    headers: withJsonHeaders({ body }),
    body,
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
  const tokens = loadTokens();
  const request = { ...init, headers: withJsonHeaders(init, tokens?.accessToken) };

  try {
    return await apiFetch<T>(v1(path), request);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !tokens) {
      throw error;
    }
    try {
      const current = loadTokens();
      if (!current) throw error;
      const refreshed = current.refreshToken === tokens.refreshToken
        ? await refreshOnce(tokens.refreshToken)
        : null;
      if (refreshed) {
        const stillCurrent = loadTokens();
        if (stillCurrent?.refreshToken === tokens.refreshToken) {
          saveTokens(
            { accessToken: refreshed.access_token, refreshToken: refreshed.refresh_token },
            currentTokenPersistence(),
          );
        }
      }
    } catch {
      if (loadTokens()?.refreshToken === tokens.refreshToken) clearTokens();
      throw error;
    }
    return apiFetch<T>(v1(path), {
      ...init,
      headers: withJsonHeaders(init, loadTokens()?.accessToken),
    });
  }
}

export async function login({ email, password, remember }: SignInInput): Promise<void> {
  const body = JSON.stringify({ email: email.trim().toLowerCase(), password });
  const tokens = await apiFetch<TokenPair>(v1('/auth/login'), {
    method: 'POST',
    headers: withJsonHeaders({ body }),
    body,
  });
  saveTokens(
    { accessToken: tokens.access_token, refreshToken: tokens.refresh_token },
    remember,
  );
}

export async function register({
  fullName,
  email,
  password,
  language,
}: RegisterInput): Promise<void> {
  const body = JSON.stringify({
    full_name: fullName.trim(),
    email: email.trim().toLowerCase(),
    password,
    preferred_language: language,
  });
  await apiFetch(v1('/auth/register'), {
    method: 'POST',
    headers: withJsonHeaders({ body }),
    body,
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

/** Revoke the server session, while allowing the UI to clear locally immediately. */
export function revokeServerSession(): void {
  const tokens = loadTokens();
  if (!tokens) return;
  void apiFetch<void>(v1('/auth/logout'), {
    method: 'POST',
    body: JSON.stringify({ refresh_token: tokens.refreshToken }),
  }).catch(() => undefined);
}

export function forgetSession(): void {
  clearTokens();
}

/** Map a backend error code to a translation key for the sign-in form. */
export function authErrorKey(error: unknown): TranslationKey {
  if (!(error instanceof ApiError)) {
    return 'auth.errorGeneric';
  }
  if (typeof error.status === 'number' && error.status >= 500) {
    return 'auth.errorServer';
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

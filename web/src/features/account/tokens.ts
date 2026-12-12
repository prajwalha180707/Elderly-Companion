/**
 * Browser storage for authentication tokens.
 *
 * Tokens are never written to localStorage unless the person asks to stay
 * signed in; the default is sessionStorage, which is cleared when the tab
 * closes. Both are readable by JavaScript, so the backend keeps access tokens
 * short-lived and only the refresh token hash is stored server-side. A
 * production deployment should move to secure, HTTP-only cookies.
 */

const ACCESS_KEY = 'ec.web.access-token';
const REFRESH_KEY = 'ec.web.refresh-token';
const REMEMBER_KEY = 'ec.web.remember';

export type StoredTokens = {
  accessToken: string;
  refreshToken: string;
};

/** Read the current token pair, from session storage first, then local. */
export function loadTokens(): StoredTokens | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const stores: Storage[] = [window.sessionStorage, window.localStorage];
  for (const store of stores) {
    try {
      const accessToken = store.getItem(ACCESS_KEY);
      const refreshToken = store.getItem(REFRESH_KEY);
      if (accessToken && refreshToken) {
        return { accessToken, refreshToken };
      }
    } catch {
      // Storage can be unavailable in private browsing; treat it as signed out.
    }
  }
  return null;
}

export function remembersSignIn(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(REMEMBER_KEY) === 'on';
  } catch {
    return false;
  }
}

/** Persist a token pair. `remember` moves it to localStorage. */
export function saveTokens(tokens: StoredTokens, remember: boolean): void {
  if (typeof window === 'undefined') {
    return;
  }
  const target = remember ? window.localStorage : window.sessionStorage;
  const other = remember ? window.sessionStorage : window.localStorage;
  try {
    target.setItem(ACCESS_KEY, tokens.accessToken);
    target.setItem(REFRESH_KEY, tokens.refreshToken);
    if (remember) {
      target.setItem(REMEMBER_KEY, 'on');
    }
    other.removeItem(ACCESS_KEY);
    other.removeItem(REFRESH_KEY);
    if (!remember) {
      other.removeItem(REMEMBER_KEY);
    }
  } catch {
    // If storage is blocked the in-memory session still works until refresh.
  }
}

export function clearTokens(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(ACCESS_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);
    window.localStorage.removeItem(ACCESS_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
    window.localStorage.removeItem(REMEMBER_KEY);
  } catch {
    // Nothing useful to do when storage access is denied.
  }
}

/** True when the current token pair lives in localStorage. */
export function currentTokenPersistence(): boolean {
  const tokens = loadTokens();
  if (!tokens) {
    return false;
  }
  try {
    return window.localStorage.getItem(REFRESH_KEY) === tokens.refreshToken;
  } catch {
    return false;
  }
}

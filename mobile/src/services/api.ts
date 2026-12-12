import Constants from 'expo-constants';

/**
 * Shared HTTP client and LAN-aware backend URL resolution for Expo.
 *
 * The mobile app never talks to LLM or database providers directly: all
 * requests go through the FastAPI backend. In development on a physical
 * Android device, `EXPO_PUBLIC_API_BASE_URL` or the Expo dev host LAN IP is
 * used so the phone never calls its own localhost.
 */

export const API_V1_PREFIX = '/api/v1';
const DEFAULT_DEV_PORT = 8010;
const DEFAULT_TIMEOUT_MS = 25_000;

export class ApiError extends Error {
  readonly code: string;

  readonly status: number | undefined;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = options.code ?? 'api_error';
    this.status = options.status;
  }
}

function normaliseBaseUrl(raw: string | undefined): string | null {
  const candidate = (raw ?? '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^/\s]+/i.test(candidate)) {
    return null;
  }
  return candidate;
}

/** Host part of the Expo dev server, e.g. `192.168.1.7:8081`. */
function expoDevHost(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig
      ?.debuggerHost;

  if (!hostUri) {
    return null;
  }

  const host = hostUri.split('/')[0]?.split(':')[0];
  return host && /^[A-Za-z0-9.:-]+$/.test(host) ? host : null;
}

function resolveBaseUrl(): string {
  const fromEnv = normaliseBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL);
  if (fromEnv) {
    return fromEnv;
  }

  const host = expoDevHost();
  if (host) {
    return `http://${host}:${DEFAULT_DEV_PORT}`;
  }

  // Last resort for a simulator on the same machine as the backend.
  return `http://localhost:${DEFAULT_DEV_PORT}`;
}

/** Backend origin in use. */
export const apiBaseUrl = resolveBaseUrl();

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const url = `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
      signal: init.signal ?? controller.signal,
    });
  } catch {
    throw new ApiError('Could not reach the server.', { code: 'network_error' });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    let code = 'http_error';
    let detail = 'The request could not be completed.';
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      code = body.error?.code ?? code;
      detail = body.error?.message ?? detail;
    } catch {
      // Keep the generic message when the body is not JSON.
    }
    throw new ApiError(detail, { code, status: response.status });
  }

  if (response.status === 204 || response.headers?.get('content-length') === '0') {
    return undefined as T;
  }

  return (await response.json()) as T;
}

import { apiConfig } from './config';

/**
 * Minimal typed fetch wrapper.
 *
 * No feature uses it yet: this exists so later milestones can call the backend
 * through one place that applies the base URL, timeout and error shape.
 */
export class ApiError extends Error {
  readonly status: number | undefined;

  readonly code: string;

  constructor(message: string, options: { status?: number; code?: string } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code ?? 'api_error';
  }
}

type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
  };
};

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const url = `${apiConfig.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), apiConfig.timeoutMs);

  let response: Response;
  try {
    const headers = new Headers(init.headers);
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    response = await fetch(url, {
      ...init,
      signal: init.signal ?? controller.signal,
      headers,
    });
  } catch {
    throw new ApiError('Could not reach the server. Please try again.', {
      code: 'network_error',
    });
  } finally {
    window.clearTimeout(timeout);
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(body?.error?.message ?? 'The request could not be completed.', {
      status: response.status,
      code: body?.error?.code ?? 'http_error',
    });
  }

  if (response.status === 204 || response.headers?.get('content-length') === '0') {
    return undefined as T;
  }

  return (await response.json()) as T;
}

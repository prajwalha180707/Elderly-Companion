/**
 * Central API configuration.
 *
 * The browser only ever holds public configuration. AI, speech and database
 * credentials stay on the FastAPI backend.
 */

// Local Vite server and preview proxy /api to FastAPI. A deployed web host can
// provide VITE_API_BASE_URL when its API lives on a different origin.
const DEFAULT_API_BASE_URL = '';
const API_V1_PREFIX = '/api/v1';

function normaliseBaseUrl(rawValue: string | undefined): string {
  const candidate = (rawValue ?? DEFAULT_API_BASE_URL).trim().replace(/\/+$/, '');

  if (!candidate) return '';

  try {
    const url = new URL(candidate);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return candidate;
    }
  } catch {
    // Fall through to the default below.
  }

  return '';
}

export const apiConfig = {
  baseUrl: normaliseBaseUrl(import.meta.env.VITE_API_BASE_URL),
  apiV1Prefix: API_V1_PREFIX,
  timeoutMs: 15_000,
} as const;

export const apiV1BaseUrl = `${apiConfig.baseUrl}${apiConfig.apiV1Prefix}`;

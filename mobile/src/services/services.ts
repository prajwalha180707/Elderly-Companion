import { API_V1_PREFIX, ApiError, apiFetch } from './api';

export type ServiceCategory = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  sort_order: number;
  requested_locale: 'en' | 'hi' | 'kn';
  resolved_locale: 'en' | 'hi' | 'kn' | null;
  is_fallback: boolean;
};

export type DirectoryService = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  description: string | null;
  provider: string | null;
  official_url: string;
  is_verified: boolean;
  verified_at: string | null;
  is_active: boolean;
  requested_locale: 'en' | 'hi' | 'kn';
  resolved_locale: 'en' | 'hi' | 'kn' | null;
  is_fallback: boolean;
};

export type ServiceLocale = 'en' | 'hi' | 'kn';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function nullableString(value: unknown): boolean {
  return value === null || typeof value === 'string';
}

function isCategory(value: unknown): value is ServiceCategory {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.slug === 'string'
    && typeof value.title === 'string'
    && nullableString(value.description)
    && typeof value.sort_order === 'number'
    && (value.requested_locale === 'en' || value.requested_locale === 'hi' || value.requested_locale === 'kn')
    && (value.resolved_locale === null || value.resolved_locale === 'en' || value.resolved_locale === 'hi' || value.resolved_locale === 'kn')
    && typeof value.is_fallback === 'boolean';
}

function isDirectoryService(value: unknown): value is DirectoryService {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.category_id === 'string'
    && typeof value.slug === 'string'
    && typeof value.name === 'string'
    && nullableString(value.description)
    && nullableString(value.provider)
    && typeof value.official_url === 'string'
    && (value.verified_at === null || typeof value.verified_at === 'string')
    && typeof value.is_verified === 'boolean'
    && typeof value.is_active === 'boolean'
    && (value.requested_locale === 'en' || value.requested_locale === 'hi' || value.requested_locale === 'kn')
    && (value.resolved_locale === null || value.resolved_locale === 'en' || value.resolved_locale === 'hi' || value.resolved_locale === 'kn')
    && typeof value.is_fallback === 'boolean';
}

async function list<T>(path: string, isItem: (value: unknown) => value is T): Promise<T[]> {
  const response = await apiFetch<unknown>(`${API_V1_PREFIX}${path}`);
  if (!Array.isArray(response) || !response.every(isItem)) {
    throw new ApiError('The service directory response was invalid.', { code: 'invalid_response' });
  }
  return response;
}

export function listServiceCategories(locale: ServiceLocale = 'en'): Promise<ServiceCategory[]> {
  return list(`/services/categories?locale=${locale}`, isCategory);
}

export function listDirectoryServices(locale: ServiceLocale = 'en'): Promise<DirectoryService[]> {
  return list(`/services/directory?locale=${locale}`, isDirectoryService);
}

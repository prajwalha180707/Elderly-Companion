import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { listDirectoryServices, listServiceCategories } from '../features/services/api';
import { getHeaderLanguageSelect, renderApp } from './utils';

afterEach(() => vi.unstubAllGlobals());

function response(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: async () => body,
  } as Response;
}

const category = {
  id: 'category-1',
  slug: 'government',
  title: 'Government',
  description: 'Public information and services.',
  sort_order: 1,
  requested_locale: 'en' as const,
  resolved_locale: 'en' as const,
  is_fallback: false,
};

const service = {
  id: 'service-1',
  category_id: 'category-1',
  slug: 'official-service',
  name: 'Official Service',
  description: 'A real directory entry.',
  provider: 'Public agency',
  official_url: 'https://example.gov.in/',
  is_verified: true,
  verified_at: '2026-01-10T00:00:00Z',
  is_active: true,
  requested_locale: 'en' as const,
  resolved_locale: 'en' as const,
  is_fallback: false,
};

describe('Digital Services API', () => {
  it('loads service categories and directory from the existing public endpoints', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes('/services/categories') ? response([category]) : response([service]));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listServiceCategories()).resolves.toEqual([category]);
    await expect(listDirectoryServices()).resolves.toEqual([service]);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/v1/services/categories?locale=en');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/v1/services/directory?locale=en');
  });

  it('rejects malformed directory responses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => response([{ ...service, is_verified: 'yes' }])));
    await expect(listDirectoryServices()).rejects.toMatchObject({ code: 'invalid_response' });
  });
});

describe('Digital Services page', () => {
  it('announces loading, then presents an honest empty directory', async () => {
    let releaseCategories: ((value: Response) => void) | undefined;
    let releaseServices: ((value: Response) => void) | undefined;
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) =>
      new Promise<Response>((resolve) => {
        if (String(input).includes('/services/categories')) releaseCategories = resolve;
        else releaseServices = resolve;
      })));

    renderApp('/services');
    expect(screen.getByRole('status')).toHaveTextContent('Loading available services');
    releaseCategories?.(response([]));
    releaseServices?.(response([]));
    expect(await screen.findByText('No services are listed yet.')).toBeInTheDocument();
  });

  it('shows an error and retries the service directory', async () => {
    const user = userEvent.setup();
    let failing = true;
    vi.stubGlobal('fetch', vi.fn(async () => {
      if (failing) throw new Error('offline');
      return response([]);
    }));

    renderApp('/services');
    expect(await screen.findByRole('alert')).toHaveTextContent('service directory could not be loaded');
    failing = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No services are listed yet.')).toBeInTheDocument();
  });

  it('renders backend data and distinguishes verified from unverified links', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes('/services/categories')
        ? response([category])
        : response([
          service,
          { ...service, id: 'service-2', name: 'Unreviewed listing', official_url: 'https://not-verified.example.org', is_verified: false },
        ])));

    renderApp('/services');
    expect(await screen.findByRole('heading', { name: 'Official Service' })).toBeInTheDocument();
    expect(screen.getAllByText('A real directory entry.')).toHaveLength(2);
    expect(screen.getByText(/Verified on/)).toBeInTheDocument();
    const renderedLinks = screen.getAllByRole('link');
    expect(renderedLinks.find((link) => link.getAttribute('href') === 'https://example.gov.in/'))
      .toBeInTheDocument();
    expect(screen.getByText('Unreviewed listing')).toBeInTheDocument();
    expect(screen.getByText(/has not been verified/)).toBeInTheDocument();
    expect(renderedLinks.some((link) => link.getAttribute('href') === service.official_url)).toBe(true);
    expect(renderedLinks.some((link) => link.getAttribute('href') === 'https://not-verified.example.org'))
      .toBe(false);
  });

  it('requests and displays directory translations for the selected language', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const hindi = url.includes('locale=hi');
      if (url.includes('/services/categories')) {
        return response([hindi
          ? { ...category, title: 'सरकारी सेवाएँ', requested_locale: 'hi', resolved_locale: 'hi' }
          : category]);
      }
      return response([hindi
        ? {
          ...service,
          name: 'सार्वजनिक सेवा',
          description: 'आधिकारिक सेवा विवरण।',
          requested_locale: 'hi',
          resolved_locale: 'hi',
        }
        : service]);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/services');
    expect(await screen.findByRole('heading', { name: 'Official Service' })).toBeInTheDocument();
    await user.selectOptions(getHeaderLanguageSelect(), 'hi');
    await waitFor(() => expect(screen.getByText('सेवा निर्देशिका')).toBeInTheDocument());
    expect(await screen.findByRole('heading', { name: 'सार्वजनिक सेवा' })).toBeInTheDocument();
    expect(screen.getByText('आधिकारिक सेवा विवरण।')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'सरकारी सेवाएँ' })).toBeInTheDocument();
    expect(screen.getByText(/निर्देशिका की जानकारी/)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('locale=hi'))).toBe(true);
  });
});

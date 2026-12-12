import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveTokens } from '../features/account/tokens';
import {
  createAssistanceRequest,
  getSharedCare,
  getSharedRequests,
  listSharedLinks,
  updateSharedRequest,
} from '../features/family/api';

function response(body: unknown): Response {
  return { ok: true, status: 200, headers: new Headers(), json: async () => body } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('Family shared data API', () => {
  it('uses authenticated endpoints for accepted shared links and permission-scoped sections', async () => {
    saveTokens({ accessToken: 'access', refreshToken: 'refresh' }, false);
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => { void input; void init; return response([]); });
    vi.stubGlobal('fetch', fetchMock);

    await listSharedLinks();
    await getSharedCare('owner-1');
    await getSharedRequests('owner-1');

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls).toEqual([
      expect.stringContaining('/api/v1/family/shared-links'),
      expect.stringContaining('/api/v1/family/shared/owner-1/care'),
      expect.stringContaining('/api/v1/family/shared/owner-1/requests'),
    ]);
    expect(fetchMock.mock.calls.every(([, init]) => new Headers(init?.headers).get('Authorization') === 'Bearer access')).toBe(true);
  });

  it('creates a user-owned assistance request and lets the linked family update its state', async () => {
    saveTokens({ accessToken: 'access', refreshToken: 'refresh' }, false);
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => { void input; void init; return response({ id: 'req-1' }); });
    vi.stubGlobal('fetch', fetchMock);

    await createAssistanceRequest({ title: 'Help with a call' });
    await updateSharedRequest('owner-1', 'req-1', 'accepted');

    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ title: 'Help with a call' }));
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/family/shared/owner-1/requests/req-1');
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('PATCH');
  });
});

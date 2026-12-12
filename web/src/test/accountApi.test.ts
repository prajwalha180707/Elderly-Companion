import { afterEach, describe, expect, it, vi } from 'vitest';
import { authorizedRequest, revokeServerSession } from '../features/account/accountApi';
import { saveTokens } from '../features/account/tokens';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: async () => body,
  } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('authorized requests', () => {
  it('revokes the current server session using the stored refresh token', async () => {
    saveTokens({ accessToken: 'access', refreshToken: 'refresh' }, false);
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      void _input;
      void init;
      return { ok: true, status: 204, headers: new Headers() } as Response;
    });
    vi.stubGlobal('fetch', fetchMock);

    revokeServerSession();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/v1/auth/logout');
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ refresh_token: 'refresh' });
  });

  it('shares one token refresh across concurrent unauthorized requests', async () => {
    saveTokens({ accessToken: 'expired', refreshToken: 'refresh-old' }, false);
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/refresh')) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        return jsonResponse({
          access_token: 'access-new', refresh_token: 'refresh-new',
          token_type: 'bearer', expires_in: 1800,
        });
      }
      if (new Headers(init?.headers).get('Authorization') === 'Bearer expired') {
        return jsonResponse({ error: { code: 'invalid_token' } }, 401);
      }
      return jsonResponse({ ok: true });
    });
    vi.stubGlobal('fetch', fetchMock);

    const [first, second] = await Promise.all([
      authorizedRequest<{ ok: boolean }>('/protected/one'),
      authorizedRequest<{ ok: boolean }>('/protected/two'),
    ]);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/api/v1/auth/refresh')))
      .toHaveLength(1);
    expect(window.sessionStorage.getItem('ec.web.access-token')).toBe('access-new');
  });
});

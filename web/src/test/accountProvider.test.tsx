import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccessibilityProvider } from '../context/AccessibilityProvider';
import { LanguageProvider } from '../context/LanguageProvider';
import { AccountProvider } from '../features/account/AccountProvider';
import { useAccount } from '../features/account/useAccount';

function jsonResponse(body: unknown): Response {
  return {
    ok: true,
    status: 200,
    headers: new Headers(),
    json: async () => body,
  } as Response;
}

function ProviderControls() {
  const account = useAccount();
  return (
    <>
      <output>{account.status}:{account.profile?.full_name ?? 'no profile'}</output>
      <button onClick={() => {
        void account.signIn({ email: 'person@example.com', password: 'password123', remember: false });
        void account.signIn({ email: 'person@example.com', password: 'password123', remember: false });
      }}>Start sign in twice</button>
      <button onClick={account.signOut}>Sign out</button>
    </>
  );
}

function renderProviderControls() {
  return render(
    <LanguageProvider>
      <AccessibilityProvider>
        <AccountProvider><ProviderControls /></AccountProvider>
      </AccessibilityProvider>
    </LanguageProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('account provider session safety', () => {
  it('deduplicates sign in and ignores profile and preference responses after logout', async () => {
    let resolveProfile!: (response: Response) => void;
    let resolvePreferences!: (response: Response) => void;
    const profileResponse = new Promise<Response>((resolve) => { resolveProfile = resolve; });
    const preferencesResponse = new Promise<Response>((resolve) => { resolvePreferences = resolve; });
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/login')) return Promise.resolve(jsonResponse({
        access_token: 'access-pending', refresh_token: 'refresh-pending',
        token_type: 'bearer', expires_in: 1800,
      }));
      if (url.endsWith('/api/v1/profile/preferences')) return preferencesResponse;
      if (url.endsWith('/api/v1/profile')) return profileResponse;
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal('fetch', fetchMock);
    renderProviderControls();

    fireEvent.click(screen.getByRole('button', { name: 'Start sign in twice' }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) =>
      String(url).endsWith('/api/v1/profile'))).toBe(true));
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/api/v1/auth/login')))
      .toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    resolveProfile(jsonResponse({
      user_id: 'user-1', full_name: 'Meera Rao', email: 'person@example.com',
      preferred_language: 'en', date_of_birth: null, age: null, gender: null, phone: null,
      created_at: '2026-12-12T00:00:00Z', updated_at: '2026-12-12T00:00:00Z',
    }));
    resolvePreferences(jsonResponse({ text_scale: 100, theme: 'teal_sage', brightness: 100,
      high_contrast: false, read_aloud: true, speech_speed: 1, simplified_navigation: false,
      notification_reminders: true, notification_family: false,
      updated_at: '2026-12-12T00:00:00Z' }));

    await waitFor(() => expect(screen.getByText('guest:no profile')).toBeInTheDocument());
  });
});

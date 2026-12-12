import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { translate } from '../i18n';
import { renderApp } from './utils';

const EMAIL = 'meera@example.com';
const PASSWORD = 'password123';

function emailBox() {
  return screen.getByRole('textbox', { name: 'Email address' });
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: async () => body,
  } as Response;
}

function sampleProfile(overrides: Record<string, unknown> = {}): {
  user_id: string;
  full_name: string;
  email: string;
  preferred_language: string;
  date_of_birth: string | null;
  age: number | null;
  gender: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
} {
  return {
    user_id: 'user-1',
    full_name: 'Meera Rao',
    email: EMAIL,
    preferred_language: 'en',
    date_of_birth: '1956-05-10',
    age: 70,
    gender: 'female',
    phone: '+91 98765 43210',
    created_at: '2026-12-12T00:00:00Z',
    updated_at: '2026-12-12T00:00:00Z',
    ...overrides,
  };
}

function defaultPreferences() {
  return {
    text_scale: 100,
    theme: 'teal_sage',
    brightness: 100,
    high_contrast: false,
    read_aloud: true,
    speech_speed: 1.0,
    simplified_navigation: false,
    notification_reminders: true,
    notification_family: false,
    updated_at: '2026-12-12T00:00:00Z',
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sign in', () => {
  it('signs in against the backend, persists tokens and opens the profile', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/login')) {
        return jsonResponse({
          access_token: 'access-123',
          refresh_token: 'refresh-123',
          token_type: 'bearer',
          expires_in: 1800,
        });
      }
      if (url.endsWith('/api/v1/profile')) {
        return jsonResponse(sampleProfile());
      }
      if (url.endsWith('/api/v1/profile/preferences')) {
        return jsonResponse(defaultPreferences());
      }
      return jsonResponse({}, 404);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/signin');

    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), PASSWORD);
    await user.click(screen.getByRole('checkbox', { name: /Remember me/ }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Profile and account' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Meera Rao' })).toBeInTheDocument();
    expect(screen.getByText('70 years')).toBeInTheDocument();
    expect(window.localStorage.getItem('ec.web.access-token')).toBe('access-123');
    expect(window.localStorage.getItem('ec.web.refresh-token')).toBe('refresh-123');
    expect(screen.queryByText('This is a preview screen')).not.toBeInTheDocument();
  });

  it('loads profile and preferences concurrently and does not wait for preferences to navigate', async () => {
    const user = userEvent.setup();
    let resolveProfile!: (response: Response) => void;
    let resolvePreferences!: (response: Response) => void;
    const profileResponse = new Promise<Response>((resolve) => { resolveProfile = resolve; });
    const preferencesResponse = new Promise<Response>((resolve) => { resolvePreferences = resolve; });
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/login')) {
        return Promise.resolve(jsonResponse({
          access_token: 'access-concurrent',
          refresh_token: 'refresh-concurrent',
          token_type: 'bearer',
          expires_in: 1800,
        }));
      }
      if (url.endsWith('/api/v1/profile/preferences')) return preferencesResponse;
      if (url.endsWith('/api/v1/profile')) return profileResponse;
      return Promise.resolve(jsonResponse({}, 404));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/signin');
    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/v1\/profile$/), expect.anything(),
      );
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/v1\/profile\/preferences$/), expect.anything(),
      );
    });
    resolveProfile(jsonResponse(sampleProfile()));
    expect(await screen.findByRole('heading', { level: 1, name: 'Profile and account' }))
      .toBeInTheDocument();
    resolvePreferences(jsonResponse(defaultPreferences()));
  });

  it('allows sign in to complete when preference loading fails', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/login')) return jsonResponse({
        access_token: 'access-pref-error', refresh_token: 'refresh-pref-error',
        token_type: 'bearer', expires_in: 1800,
      });
      if (url.endsWith('/api/v1/profile')) return jsonResponse(sampleProfile());
      if (url.endsWith('/api/v1/profile/preferences')) throw new Error('preferences unavailable');
      return jsonResponse({}, 404);
    }));

    renderApp('/signin');
    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Profile and account' }))
      .toBeInTheDocument();
    expect(window.sessionStorage.getItem('ec.web.access-token')).toBe('access-pref-error');
  });

  it('shows an error message when credentials are rejected', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          { error: { code: 'invalid_credentials', message: 'Incorrect email or password.' } },
          401,
        ),
      ),
    );

    renderApp('/signin');

    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('The email address or password is incorrect.'),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('ec.web.access-token')).toBeNull();
    expect(window.sessionStorage.getItem('ec.web.access-token')).toBeNull();
  });

  it('requires an email address and a password', async () => {
    const user = userEvent.setup();
    renderApp('/signin');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please check the highlighted fields.',
    );
    expect(screen.getAllByText('Please fill in this field.')).toHaveLength(2);

    const email = emailBox();
    expect(email).toHaveAttribute('aria-invalid', 'true');

    const describedBy = email.getAttribute('aria-describedby')?.split(' ') ?? [];
    const errorId = describedBy[describedBy.length - 1];
    expect(errorId).toBeTruthy();
    expect(document.getElementById(errorId ?? '')).toHaveTextContent(
      'Please fill in this field.',
    );
  });

  it('reports an invalid email address and a short password', async () => {
    const user = userEvent.setup();
    renderApp('/signin');

    await user.type(emailBox(), 'not-an-email');
    await user.type(screen.getByLabelText(/^Password/), 'short');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument();
  });

  it('lets the person show and hide the password with a labelled button', async () => {
    const user = userEvent.setup();
    renderApp('/signin');

    const password = screen.getByLabelText(/^Password/);
    expect(password).toHaveAttribute('type', 'password');

    const showButton = screen.getByRole('button', { name: 'Show password' });
    expect(showButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(showButton);

    expect(password).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('links to registration and to the forgot-password screen', () => {
    renderApp('/signin');
    const main = screen.getByRole('main');

    expect(
      within(main).getByRole('link', { name: 'Create account' }),
    ).toHaveAttribute('href', '/register');
    expect(
      within(main).getByRole('link', { name: 'Forgot password?' }),
    ).toHaveAttribute('href', '/forgot-password');
  });
});

describe('registration', () => {
  it('requires every field, the password match and the privacy checkbox', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please check the highlighted fields.',
    );
    expect(screen.getAllByText('Please fill in this field.')).toHaveLength(4);
    expect(
      screen.getByText('Please agree to the privacy information to continue.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /I agree to the privacy information/ }))
      .not.toBeChecked();
  });

  it('requires at least one letter and one digit in password', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Meera Rao');
    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), 'onlyletters');
    await user.type(screen.getByLabelText(/^Confirm password/), 'onlyletters');
    await user.click(screen.getByRole('checkbox', { name: /I agree to the privacy information/ }));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      screen.getByText('Include at least one letter and one number.'),
    ).toBeInTheDocument();
  });

  it('reports mismatched passwords', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Meera Rao');
    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), PASSWORD);
    await user.type(screen.getByLabelText(/^Confirm password/), `${PASSWORD}4`);
    await user.click(screen.getByRole('checkbox', { name: /I agree to the privacy information/ }));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('The two passwords do not match.')).toBeInTheDocument();
    expect(
      screen.queryByText('Please agree to the privacy information to continue.'),
    ).not.toBeInTheDocument();
  });

  it('creates an account, signs in and opens the profile', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/register')) {
        return jsonResponse(
          {
            id: 'user-1',
            full_name: 'Meera Rao',
            email: EMAIL,
            preferred_language: 'en',
            is_active: true,
            created_at: '2026-12-12T00:00:00Z',
            updated_at: '2026-12-12T00:00:00Z',
          },
          201,
        );
      }
      if (url.endsWith('/api/v1/auth/login')) {
        return jsonResponse({
          access_token: 'access-new',
          refresh_token: 'refresh-new',
          token_type: 'bearer',
          expires_in: 1800,
        });
      }
      if (url.endsWith('/api/v1/profile')) {
        return jsonResponse(
          sampleProfile({ date_of_birth: null, age: null, gender: null, phone: null }),
        );
      }
      if (url.endsWith('/api/v1/profile/preferences')) {
        return jsonResponse(defaultPreferences());
      }
      return jsonResponse({}, 404);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/register');

    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Meera Rao');
    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), PASSWORD);
    await user.type(screen.getByLabelText(/^Confirm password/), PASSWORD);
    await user.click(screen.getByRole('checkbox', { name: /I agree to the privacy information/ }));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Profile and account' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Meera Rao' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('ec.web.access-token')).toBe('access-new');
    expect(window.localStorage.getItem('ec.web.access-token')).toBeNull();
  });

  it('shows a server error and does not proceed to login when registration is rejected', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      if (!String(input).endsWith('/api/v1/auth/register')) {
        return jsonResponse({}, 400);
      }
      return jsonResponse(
        { error: { code: 'internal_error', message: 'An unexpected error occurred.' } },
        500,
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/register');
    await user.type(screen.getByRole('textbox', { name: 'Full name' }), 'Meera Rao');
    await user.type(emailBox(), EMAIL);
    await user.type(screen.getByLabelText(/^Password/), PASSWORD);
    await user.type(screen.getByLabelText(/^Confirm password/), PASSWORD);
    await user.click(screen.getByRole('checkbox', { name: /I agree to the privacy information/ }));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('The server could not complete your request. Please try again shortly.'))
      .toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/\/api\/v1\/auth\/register$/);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(window.sessionStorage.getItem('ec.web.access-token')).toBeNull();
  });

  it('changes the whole application language from the preferred-language choices', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    expect(document.documentElement.lang).toBe('en');

    await user.click(screen.getByRole('radio', { name: 'हिन्दी' }));
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      translate('hi', 'page.register.title'),
    );

    await user.click(screen.getByRole('radio', { name: 'ಕನ್ನಡ' }));
    expect(document.documentElement.lang).toBe('kn');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      translate('kn', 'page.register.title'),
    );
  });
});

describe('forgot password', () => {
  it('requires an email address', async () => {
    const user = userEvent.setup();
    renderApp('/forgot-password');

    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please check the highlighted fields.',
    );
    expect(screen.getByText('Please fill in this field.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('rejects an invalid email address', async () => {
    const user = userEvent.setup();
    renderApp('/forgot-password');

    await user.type(emailBox(), 'still-wrong');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows an honest confirmation for a valid email address', async () => {
    const user = userEvent.setup();
    renderApp('/forgot-password');

    await user.type(emailBox(), EMAIL);
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Preview only - no email was sent');
    expect(status).toHaveTextContent('we will send a reset link if this email is registered');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(Object.keys(window.localStorage)).toEqual([]);
  });

  it('clears the error as soon as the person edits the email address', async () => {
    const user = userEvent.setup();
    renderApp('/forgot-password');

    await user.type(emailBox(), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await user.type(emailBox(), '@example.com');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('profile', () => {
  it('describes guest mode and never invents account details', () => {
    renderApp('/profile');

    expect(screen.getByText('Guest mode')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Not signed in' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('No email saved').length).toBeGreaterThan(0);

    const terms = screen.getAllByRole('term').map((node) => node.textContent);
    const values = screen.getAllByRole('definition').map((node) => node.textContent);

    expect(terms).toEqual(
      expect.arrayContaining([
        'Account type',
        'Preferred language',
        'Full name',
        'Email address',
        'Date of birth',
        'Age',
        'Text size',
        'Screen contrast',
      ]),
    );
    expect(values).toEqual(
      expect.arrayContaining(['Guest', 'English', 'Not signed in', 'No email saved']),
    );
  });

  it('keeps signing out disabled and edit form hidden in guest mode', () => {
    renderApp('/profile');

    const signOut = screen.getByRole('button', { name: 'Sign out' });
    expect(signOut).toBeDisabled();
    expect(signOut).toHaveAccessibleDescription(
      'Sign out becomes available after you sign in.',
    );
    expect(screen.getByText('Sign in to view and edit your profile.')).toBeInTheDocument();
  });

  it('links to sign in, registration, settings and the care screen', () => {
    renderApp('/profile');
    const main = screen.getByRole('main');

    expect(within(main).getAllByRole('link', { name: 'Sign in' }).length).toBeGreaterThan(0);
    expect(within(main).getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(within(main).getByRole('link', { name: 'Change in Settings' })).toHaveAttribute(
      'href',
      '/settings',
    );
    expect(within(main).getByRole('link', { name: 'Open Elderly Care' })).toHaveAttribute(
      'href',
      '/care',
    );
  });

  it('loads, edits and saves profile details with computed age, then signs out', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('ec.web.access-token', 'access-1');
    window.localStorage.setItem('ec.web.refresh-token', 'refresh-1');

    let currentProfile = sampleProfile({
      date_of_birth: null,
      age: null,
      gender: null,
      phone: null,
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.endsWith('/api/v1/profile') && method === 'GET') {
        return jsonResponse(currentProfile);
      }
      if (url.endsWith('/api/v1/profile') && method === 'PATCH') {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        currentProfile = {
          ...currentProfile,
          ...body,
          age: body.date_of_birth === '1954-03-15' ? 72 : null,
        };
        return jsonResponse(currentProfile);
      }
      if (url.endsWith('/api/v1/profile/preferences')) {
        return jsonResponse(defaultPreferences());
      }
      return jsonResponse({}, 404);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/profile');

    expect(await screen.findByRole('heading', { level: 2, name: 'Meera Rao' })).toBeInTheDocument();
    expect(screen.getAllByText('Not added yet').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Edit profile' }));

    const nameField = screen.getByRole('textbox', { name: /Full name/ });
    await user.clear(nameField);
    await user.type(nameField, 'Meera Devi');

    const dobInput = screen.getByLabelText('Date of birth');
    await user.type(dobInput, '1954-03-15');

    await user.selectOptions(screen.getByLabelText('Gender'), 'female');
    await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '+91 98765 11111');

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Profile saved')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Meera Devi' })).toBeInTheDocument();
    expect(screen.getByText('72 years')).toBeInTheDocument();
    expect(screen.getByText('+91 98765 11111')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Welcome to Elderly Companion' }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('ec.web.access-token')).toBeNull();
  });
});

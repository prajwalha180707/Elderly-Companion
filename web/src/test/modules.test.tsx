import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp, withinGroup } from './utils';

afterEach(() => {
  vi.unstubAllGlobals();
});

type FakeResultItem = { transcript: string };
type FakeResult = { 0: FakeResultItem; isFinal: boolean; length: number };

class FakeSpeechRecognition {
  static last: FakeSpeechRecognition | null = null;

  lang = '';
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((event: SpeechRecognitionEvent) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null = null;
  onend: (() => void) | null = null;

  constructor() {
    FakeSpeechRecognition.last = this;
  }

  start() {
    // Recognition only begins when the person presses the microphone.
  }

  stop() {
    this.onend?.();
  }

  abort() {
    this.onend?.();
  }

  emit(transcript: string, isFinal: boolean) {
    const result: FakeResult = { 0: { transcript }, isFinal, length: 1 };
    this.onresult?.({
      resultIndex: 0,
      results: [result],
    } as unknown as SpeechRecognitionEvent);
  }
}

describe('AI Companion', () => {
  it('explains what the assistant can do and warns about its limits', () => {
    renderApp('/ai-companion');

    expect(
      screen.getByRole('heading', { level: 1, name: 'AI Companion' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Ask anything about everyday technology'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/It can make mistakes, so please check important information/),
    ).toBeInTheDocument();
  });

  it('falls back to typing when the browser has no speech recognition', async () => {
    const user = userEvent.setup();
    renderApp('/ai-companion');

    expect(
      screen.getByRole('textbox', { name: 'Type your question' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start voice input' }));

    expect(
      screen.getByText('Voice input is not available in this browser'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('You can still type your question in the box below.'),
    ).toBeInTheDocument();
  });

  it('inserts a recognised phrase into the editable question box', async () => {
    vi.stubGlobal('SpeechRecognition', FakeSpeechRecognition);
    const user = userEvent.setup();
    renderApp('/ai-companion');

    await user.click(screen.getByRole('button', { name: 'Start voice input' }));

    const recogniser = FakeSpeechRecognition.last;
    expect(recogniser).not.toBeNull();
    expect(recogniser?.lang).toBe('en-IN');

    act(() => recogniser?.emit('How do I call my son?', true));

    expect(
      screen.getByRole('textbox', { name: 'Type your question' }),
    ).toHaveValue('How do I call my son?');
  });

  it('lets the person choose the answer language', async () => {
    const user = userEvent.setup();
    renderApp('/ai-companion');

    const select = screen.getByRole('combobox', { name: 'Answer language' });
    await user.selectOptions(select, 'kn');

    expect(document.documentElement.lang).toBe('kn');
  });
});

describe('Digital Learning preview', () => {
  it('shows an honest empty catalogue when the backend has no published content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        ({
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => [],
        }) as Response,
      ),
    );
    renderApp('/learning');

    expect(
      screen.getByRole('heading', { level: 2, name: 'Learning topics' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Popular courses' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('There are no published courses yet.'),
    ).toBeInTheDocument();
  });

  it('marks the safe answer as correct in the practice quiz', async () => {
    const user = userEvent.setup();
    renderApp('/learning?tab=practice');

    await user.click(
      screen.getByRole('radio', {
        name: 'End the call and contact the bank using its official number.',
      }),
    );

    expect(
      screen.getByText(/Pressure and threats are warning signs/),
    ).toBeInTheDocument();
  });

  it('explains why sharing an OTP is unsafe', async () => {
    const user = userEvent.setup();
    renderApp('/learning?tab=practice');

    await user.click(
      screen.getByRole('radio', { name: 'Give the caller the code they request.' }),
    );
    await user.click(screen.getByRole('button', { name: 'Next question' }));
    await user.click(
      screen.getByRole('radio', { name: 'Send it to them in a message instead.' }),
    );

    expect(
      screen.getByText(/An OTP is private. Never tell or forward it/),
    ).toBeInTheDocument();
  });
});

describe('Elderly Care preview', () => {
  it('shows reminders, emergency help and sample contacts', () => {
    renderApp('/care');

    expect(
      screen.getByRole('heading', { level: 2, name: 'Medicine reminders' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Appointments' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Emergency contacts' }),
    ).toBeInTheDocument();

    const emergency = screen.getByRole('link', { name: 'Open phone dialer for 112' });
    expect(emergency).toHaveAttribute('href', 'tel:112');
  });

  it('does not diagnose or prescribe', () => {
    renderApp('/care');

    expect(
      screen.getByText(/It does not diagnose illnesses, prescribe medicines or change a doctor/),
    ).toBeInTheDocument();
  });

  it('records a wellness check-in without sharing it', async () => {
    const user = userEvent.setup();
    renderApp('/care');

    await user.click(screen.getByRole('button', { name: 'I am feeling well today' }));

    expect(
      screen.getByText(
        'Thank you for checking in. Nothing was shared, because family sharing is still off.',
      ),
    ).toBeInTheDocument();
  });
});

describe('Digital Services preview', () => {
  it('lists categories returned by the service directory API', async () => {
    const names = [
      ['government', 'Government'],
      ['banking', 'Banking and payments'],
      ['travel', 'Travel and tickets'],
      ['communication', 'Communication'],
      ['daily', 'Daily needs'],
    ] as const;
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const categories = String(input).includes('/services/categories');
      const body = categories
        ? names.map(([slug, title], index) => ({
          id: `category-${index}`,
          slug,
          title,
          description: null,
          sort_order: index,
          requested_locale: 'en',
          resolved_locale: 'en',
          is_fallback: false,
        }))
        : names.map(([, title], index) => ({
          id: `service-${index}`,
          category_id: `category-${index}`,
          slug: `service-${index}`,
          name: `${title} listing`,
          description: 'Directory test record',
          provider: null,
          official_url: `https://example-${index}.gov.in/`,
          is_verified: true,
          verified_at: null,
          is_active: true,
          requested_locale: 'en',
          resolved_locale: 'en',
          is_fallback: false,
        }));
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => body,
      } as Response;
    }));
    renderApp('/services');

    for (const [, name] of names) {
      expect(await screen.findByRole('heading', { level: 3, name })).toBeInTheDocument();
    }
  });

  it('opens verified links in a new, safe tab', () => {
    renderApp('/services');

    const links = screen.getAllByRole('link', { name: 'Open official website' });
    expect(links).toHaveLength(4);

    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
      expect(link.getAttribute('href')).toMatch(/^https:\/\//);
    }
  });

  it('warns about OTPs, UPI PINs and bank passwords', () => {
    renderApp('/services');

    expect(
      screen.getByText(/Never share an OTP, UPI PIN, bank password or card PIN/),
    ).toBeInTheDocument();
  });
});

describe('Family Companion', () => {
  it('shows empty state and sign-in guidance when signed out', () => {
    renderApp('/family');

    expect(
      screen.getByRole('heading', { level: 2, name: 'Your trusted family' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Sign in to manage family sharing'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'No family contacts yet. Add a trusted person to choose what they can see.',
      ),
    ).toBeInTheDocument();
  });

  it('loads contacts, exposes calling and edit actions, and keeps consent choices separate', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem('ec.web.access-token', 'access-1');
    window.sessionStorage.setItem('ec.web.refresh-token', 'refresh-1');

    let permissionsState = [
      {
        id: 'perm-1',
        contact_id: 'contact-1',
        permission: 'reminders',
        is_granted: true,
        granted_at: '2026-12-12T00:00:00Z',
        revoked_at: null,
        created_at: '2026-12-12T00:00:00Z',
        updated_at: '2026-12-12T00:00:00Z',
      },
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        const makeResp = (body: unknown, status = 200) =>
          ({
            ok: status >= 200 && status < 300,
            status,
            headers: new Headers(),
            json: async () => body,
          }) as Response;

        if (url.endsWith('/api/v1/profile')) {
          return makeResp({
            user_id: 'u1',
            full_name: 'Kamala Devi',
            email: 'kamala@example.com',
            preferred_language: 'en',
            date_of_birth: null,
            age: null,
            gender: null,
            phone: null,
            created_at: '2026-12-12T00:00:00Z',
            updated_at: '2026-12-12T00:00:00Z',
          });
        }
        if (url.endsWith('/api/v1/profile/preferences')) {
          return makeResp({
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
          });
        }
        if (url.endsWith('/api/v1/family/contacts')) {
          return makeResp([
            {
              id: 'contact-1',
              full_name: 'Meera Rao',
              relationship: 'Daughter',
              phone: '+91 98765 00001',
              email: null,
              is_trusted: true,
              notes: null,
              created_at: '2026-12-12T00:00:00Z',
              updated_at: '2026-12-12T00:00:00Z',
            },
          ]);
        }
        if (url.endsWith('/api/v1/family/permissions') && method === 'GET') {
          return makeResp(permissionsState);
        }
        if (url.endsWith('/api/v1/family/permissions') && method === 'POST') {
          const payload = JSON.parse(String(init?.body)) as {
            contact_id: string;
            permission: string;
            is_granted: boolean;
          };
          const created = {
            id: 'perm-2',
            contact_id: payload.contact_id,
            permission: payload.permission,
            is_granted: payload.is_granted,
            granted_at: '2026-12-12T00:00:00Z',
            revoked_at: null,
            created_at: '2026-12-12T00:00:00Z',
            updated_at: '2026-12-12T00:00:00Z',
          };
          permissionsState = [...permissionsState, created];
          return makeResp(created, 201);
        }
        if (url.endsWith('/api/v1/family/invitations')) {
          return makeResp([]);
        }
        return makeResp({}, 404);
      }),
    );

    renderApp('/family');

    expect(await screen.findByRole('heading', { name: 'Meera Rao' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call Meera Rao' })).toHaveAttribute(
      'href',
      'tel:+919876500001',
    );
    const wellness = screen.getByRole('checkbox', {
      name: 'Daily wellness check-in',
    });
    expect(wellness).not.toBeChecked();

    await user.click(wellness);
    expect(await screen.findByRole('checkbox', { name: 'Daily wellness check-in' })).toBeChecked();

    const reminders = screen.getByRole('checkbox', {
      name: 'Medicine and appointment reminders',
    });
    expect(reminders).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Edit family member' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Meera Rao');
    expect(
      screen.getByRole('textbox', {
        name: 'Phone number (include country code; default +91)',
      }),
    ).toHaveValue('+91 98765 00001');
  });

  it('promises that nothing is shared without consent', () => {
    renderApp('/family');

    expect(
      screen.getByText(
        'Private information is never shared without your explicit consent.',
      ),
    ).toBeInTheDocument();
  });
});

describe('accessibility preferences for voice and navigation', () => {
  it('remembers the read-aloud and speaking-speed choices', async () => {
    const user = userEvent.setup();
    renderApp('/settings');

    const readAloud = screen.getByRole('checkbox', { name: /Read answers aloud/ });
    expect(readAloud).toBeChecked();

    await user.click(readAloud);
    expect(window.localStorage.getItem('ec.web.read-aloud')).toBe('off');

    await user.click(withinGroup('Speaking speed').getByRole('radio', { name: 'Slow' }));
    expect(window.localStorage.getItem('ec.web.voice-speed')).toBe('slow');
  });

  it('remembers the simple-navigation preference', async () => {
    const user = userEvent.setup();
    renderApp('/settings');

    const simpleNav = screen.getByRole('checkbox', { name: /Simple navigation/ });
    expect(simpleNav).not.toBeChecked();

    await user.click(simpleNav);
    expect(simpleNav).toBeChecked();
    expect(window.localStorage.getItem('ec.web.simple-nav')).toBe('on');
  });

  it('keeps the existing language and display groups intact', () => {
    renderApp('/settings');

    for (const name of ['Language', 'Text size', 'Screen contrast']) {
      expect(screen.getByRole('group', { name })).toBeInTheDocument();
    }
    expect(withinGroup('Language').getAllByRole('radio')).toHaveLength(3);
  });
});

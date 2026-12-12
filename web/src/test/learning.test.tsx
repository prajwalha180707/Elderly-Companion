import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  listLearningCategories,
  listLearningCourses,
  listLearningLessons,
} from '../features/learning/api';
import { getHeaderLanguageSelect, renderApp } from './utils';

afterEach(() => {
  vi.unstubAllGlobals();
});

function response(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: async () => body,
  } as Response;
}

function category(locale: 'en' | 'hi' | 'kn' = 'en') {
  return {
    id: 'category-1',
    slug: 'phone-basics',
    title: { en: 'Phone basics', hi: 'फ़ोन की मूल बातें', kn: 'ಫೋನ್ ಮೂಲಗಳು' }[locale],
    description: 'Learn to use a phone.',
    sort_order: 1,
    course_count: 2,
    lesson_count: 5,
    requested_locale: locale,
    resolved_locale: locale,
    is_fallback: false,
  };
}

function course(
  title = 'Messaging safely',
  options: { requested?: 'en' | 'hi' | 'kn'; resolved?: 'en' | 'hi' | 'kn' | null; fallback?: boolean } = {},
) {
  const requested = options.requested ?? 'en';
  return {
    id: 'course-1',
    category_id: 'category-1',
    slug: 'messaging-safely',
    title,
    description: 'Learn to send a message safely.',
    level: 'beginner',
    is_published: true,
    sort_order: 1,
    requested_locale: requested,
    resolved_locale: options.resolved === undefined ? requested : options.resolved,
    is_fallback: options.fallback ?? false,
  };
}

function lesson(
  id: string,
  title: string,
  content: string,
  options: { requested?: 'en' | 'hi' | 'kn'; resolved?: 'en' | 'hi' | 'kn' | null; fallback?: boolean } = {},
) {
  const requested = options.requested ?? 'en';
  return {
    id,
    course_id: 'course-1',
    slug: id,
    title,
    summary: 'A short lesson summary.',
    content,
    estimated_minutes: 5,
    sort_order: id === 'lesson-1' ? 1 : 2,
    is_published: true,
    requested_locale: requested,
    resolved_locale: options.resolved === undefined ? requested : options.resolved,
    is_fallback: options.fallback ?? false,
  };
}

describe('Learning catalogue API service', () => {
  it('requests categories, courses and lessons with the selected locale', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      void input;
      return response([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    await listLearningCategories('hi');
    await listLearningCourses('kn');
    await listLearningLessons('course / 1', 'en');

    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls[0]).toContain('/api/v1/learning/categories?locale=hi');
    expect(urls[1]).toContain('/api/v1/learning/courses?locale=kn');
    expect(urls[2]).toContain('/api/v1/learning/courses/course%20%2F%201/lessons?locale=en');
  });

  it('rejects malformed catalogue responses instead of treating them as content', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => response({ items: [] })));
    await expect(listLearningCategories('en')).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });
});

describe('Learning catalogue interface', () => {
  it('announces loading and then shows an honest empty catalogue', async () => {
    let resolveCategories: ((value: Response) => void) | undefined;
    let resolveCourses: ((value: Response) => void) | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).includes('/learning/categories')) {
          return new Promise<Response>((resolve) => {
            resolveCategories = resolve;
          });
        }
        return new Promise<Response>((resolve) => {
          resolveCourses = resolve;
        });
      }),
    );

    renderApp('/learning');
    expect(screen.getByRole('status')).toHaveTextContent('Loading learning topics and courses');
    resolveCategories?.(response([]));
    resolveCourses?.(response([]));

    expect(await screen.findByText('There are no published courses yet.')).toBeInTheDocument();
    expect(screen.getByText('Learning topics will appear here when content is available.')).toBeInTheDocument();
  });

  it('shows errors and retries the catalogue request', async () => {
    const user = userEvent.setup();
    let fail = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        if (fail) {
          throw new Error('offline');
        }
        return response([]);
      }),
    );

    renderApp('/learning');
    expect(await screen.findByRole('alert')).toHaveTextContent('Learning catalogue unavailable');
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('There are no published courses yet.')).toBeInTheDocument();
  });

  it('renders backend courses and lessons, and labels English and canonical fallbacks', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) {
          return response([category('hi')]);
        }
        if (url.includes('/learning/courses/course-1/lessons')) {
          return response([
            lesson('lesson-1', 'Open WhatsApp', 'Open the messaging app.', {
              requested: 'hi', resolved: 'en', fallback: true,
            }),
            lesson('lesson-2', 'Send a message', 'Use the canonical lesson text.', {
              requested: 'hi', resolved: null, fallback: true,
            }),
          ]);
        }
        return response([
          course('सुरक्षित संदेश', { requested: 'hi', resolved: null, fallback: true }),
          { ...course('Maps', { requested: 'hi', resolved: 'en', fallback: true }), id: 'course-2' },
        ]);
      }),
    );

    window.localStorage.setItem('ec.web.language', 'hi');
    renderApp('/learning');

    expect(await screen.findByRole('heading', { level: 3, name: 'सुरक्षित संदेश' })).toBeInTheDocument();
    expect(screen.getAllByText(/इस सामग्री का अनुवाद नहीं है/).length).toBeGreaterThan(0);
    expect(await screen.findByRole('button', { name: 'Open WhatsApp' })).toBeInTheDocument();
    expect(screen.getAllByText(/सामग्री अंग्रेज़ी में दिखाई जा रही है/).length).toBeGreaterThan(0);
    expect(screen.getByText('Open the messaging app.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Send a message' }));
    expect(screen.getByText('Use the canonical lesson text.')).toBeInTheDocument();
    expect(screen.getAllByText(/इस सामग्री का अनुवाद नहीं है/).length).toBeGreaterThan(0);
  });

  it('refetches and renders content when the selected language changes', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/learning/categories')) {
        return response([category(url.includes('locale=kn') ? 'kn' : 'en')]);
      }
      return response([]);
    });
    vi.stubGlobal('fetch', fetchMock);
    renderApp('/learning');

    expect(await screen.findByRole('heading', { level: 3, name: 'Phone basics' })).toBeInTheDocument();
    await user.selectOptions(getHeaderLanguageSelect(), 'kn');

    expect(await screen.findByRole('heading', { level: 3, name: 'ಫೋನ್ ಮೂಲಗಳು' })).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([input]) => String(input).includes('locale=kn'))).toBe(true);
    });
  });

  it('completes the safety quiz and saves a guest score locally', async () => {
    const user = userEvent.setup();
    window.localStorage.removeItem('ec.learning.progress.v1');
    vi.stubGlobal('fetch', vi.fn(async () => response([])));
    renderApp('/learning?tab=practice');

    const answers = [
      'End the call and contact the bank using its official number.',
      'Keep it private and end the call.',
      'You do not need a UPI PIN to receive money.',
      'Do not use the link; open the official app or contact the service independently.',
      'Review Privacy settings and choose contacts where available.',
      'The full website address and whether you reached it from a trusted source.',
      'Do not share it; end the call and contact the bank through an official channel.',
    ];

    for (let index = 0; index < answers.length; index += 1) {
      await user.click(await screen.findByRole('radio', { name: answers[index] }));
      await user.click(
        screen.getByRole('button', {
          name: index === answers.length - 1 ? 'Finish and save score' : 'Next question',
        }),
      );
    }

    expect(await screen.findByText('7 of 7 correct · Score 100%')).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem('ec.learning.progress.v1') ?? '{}')).toMatchObject({
      practiceScores: [{ score: 100 }],
    });
  });
});

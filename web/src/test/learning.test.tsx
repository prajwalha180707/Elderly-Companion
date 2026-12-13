import { act, screen, waitFor } from '@testing-library/react';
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
  options: { requested?: 'en' | 'hi' | 'kn'; resolved?: 'en' | 'hi' | 'kn' | null; fallback?: boolean; slug?: string } = {},
) {
  const requested = options.requested ?? 'en';
  return {
    id: 'course-1',
    category_id: 'category-1',
    slug: options.slug ?? 'messaging-safely',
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
  options: { requested?: 'en' | 'hi' | 'kn'; resolved?: 'en' | 'hi' | 'kn' | null; fallback?: boolean; steps?: string[] } = {},
) {
  const requested = options.requested ?? 'en';
  return {
    id,
    course_id: 'course-1',
    slug: id,
    title,
    summary: 'A short lesson summary.',
    content,
    steps: options.steps ?? [],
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

  it('saves lesson completion locally and restores it after a reload', async () => {
    const user = userEvent.setup();
    window.localStorage.removeItem('ec.learning.progress.v1');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) return response([category('en')]);
        if (url.includes('/learning/courses/course-1/lessons')) {
          return response([lesson('lesson-1', 'Open WhatsApp', 'Open the messaging app.')]);
        }
        return response([course()]);
      }),
    );

    const first = renderApp('/learning');
    expect(await screen.findByText('Open the messaging app.')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Mark lesson complete' }));

    expect(await screen.findByRole('button', { name: 'Completed' })).toBeInTheDocument();
    const stored = JSON.parse(
      window.localStorage.getItem('ec.learning.progress.v1') ?? '{}',
    ) as { completedLessonIds?: string[]; startedCourseIds?: string[]; lastCourseId?: string };
    expect(stored.completedLessonIds).toContain('lesson-1');
    // Completing the first lesson also records the course as started.
    expect(stored.startedCourseIds).toContain('course-1');
    expect(stored.lastCourseId).toBe('course-1');

    first.unmount();
    renderApp('/learning');
    expect(await screen.findByText('Open the messaging app.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Completed' })).toBeInTheDocument();
  });

  it('offers a course quiz whose questions match the course and saves the score', async () => {
    const user = userEvent.setup();
    window.localStorage.removeItem('ec.learning.progress.v1');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) {
          return response([{ ...category('en'), id: 'category-1', slug: 'digital-payments' }]);
        }
        if (url.includes('/learning/courses/course-upi/lessons')) {
          return response([lesson('lesson-upi', 'Send and receive payments safely', 'Check the name before paying.')]);
        }
        if (url.includes('/learning/courses')) {
          return response([
            {
              ...course('Digital Payments and UPI'),
              id: 'course-upi',
              slug: 'digital-payments-upi',
              category_id: 'category-1',
            },
          ]);
        }
        return response([]);
      }),
    );
    renderApp('/learning');

    await screen.findByRole('heading', { level: 3, name: 'Digital Payments and UPI' });
    await user.click(
      await screen.findByText('Practise this course — 3 quick questions'),
    );

    const answers = [
      'You do not need a UPI PIN to receive money.',
      'Do not share it; end the call and contact the bank through an official channel.',
      'Keep it private and end the call.',
    ];

    for (let index = 0; index < answers.length; index += 1) {
      await user.click(await screen.findByRole('radio', { name: answers[index] }));
      await user.click(
        screen.getByRole('button', {
          name: index === answers.length - 1 ? 'Finish and save score' : 'Next question',
        }),
      );
    }

    expect(await screen.findByText('3 of 3 correct · Score 100%')).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem('ec.learning.progress.v1') ?? '{}')).toMatchObject({
      practiceScores: [{ score: 100 }],
    });
  });

  it('opens a topic from anywhere on its card and shows only that topic', async () => {
    const user = userEvent.setup();
    const phoneCategory = { ...category('en'), id: 'category-1', slug: 'smartphone-basics' };
    const chatCategory = {
      ...category('en'),
      id: 'category-2',
      slug: 'whatsapp-communication',
      title: 'WhatsApp and Communication',
      course_count: 1,
      lesson_count: 1,
    };
    const phoneCourse = { ...course('Smartphone Basics'), slug: 'smartphone-basics' };
    const chatCourse = {
      ...course('WhatsApp Mastery'),
      id: 'course-2',
      category_id: 'category-2',
      slug: 'whatsapp-mastery',
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) {
          return response([phoneCategory, chatCategory]);
        }
        if (url.includes('/learning/courses/course-1/lessons')) {
          return response([lesson('lesson-1', 'Open WhatsApp', 'Open the messaging app.')]);
        }
        if (url.includes('/learning/courses/course-2/lessons')) {
          return response([lesson('lesson-2', 'Send a message', 'Tap the send button.')]);
        }
        return response([phoneCourse, chatCourse]);
      }),
    );

    renderApp('/learning');
    expect(await screen.findByRole('heading', { level: 3, name: 'Phone basics' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Smartphone Basics' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'WhatsApp Mastery' })).toBeInTheDocument();

    // Clicking the card body (not just its button) opens the topic.
    await user.click(screen.getByRole('heading', { level: 3, name: 'Phone basics' }));

    expect(await screen.findByRole('button', { name: 'Show all courses' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Smartphone Basics' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'WhatsApp Mastery' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show all courses' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'WhatsApp Mastery' })).toBeInTheDocument();
  });

  it('opens a course, steps through lessons and restores the lesson from the URL', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) return response([category('en')]);
        if (url.includes('/learning/courses/course-1/lessons')) {
          return response([
            lesson('lesson-1', 'Open WhatsApp', 'Open the messaging app.'),
            lesson('lesson-2', 'Send a message', 'Use the canonical lesson text.'),
          ]);
        }
        return response([course()]);
      }),
    );

    const first = renderApp('/learning?course=course-1');
    expect(await screen.findByText('Open the messaging app.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next lesson' }));
    expect(await screen.findByText('Use the canonical lesson text.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send a message' })).toHaveAttribute('aria-pressed', 'true');

    // A browser refresh keeps the same URL, so the same lesson reopens.
    first.unmount();
    renderApp('/learning?course=course-1&lesson=lesson-2');
    expect(await screen.findByText('Use the canonical lesson text.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send a message' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Previous lesson' }));
    expect(await screen.findByText('Open the messaging app.')).toBeInTheDocument();
  });

  it('renders localized step illustrations, read-aloud controls, and curated official app links', async () => {
    const user = userEvent.setup();
    const instructions = [
      'Open WhatsApp and choose a trusted chat.',
      'Tap Send after checking the recipient.',
    ];
    const app = {
      name: 'WhatsApp',
      kind: 'application',
      icon: '✉',
      description: 'Official messaging and calls.',
      app_url: 'https://www.whatsapp.com/',
      website_url: 'https://www.whatsapp.com/',
      play_store_url: 'https://play.google.com/store/apps/details?id=com.whatsapp',
      android_package: 'com.whatsapp',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) return response([category('en')]);
        if (url.includes('/learning/courses/course-1/lessons')) {
          return response([
            lesson(
              'lesson-1',
              'Send a message',
              `A short introduction.\n\nSteps:\n1. ${instructions[0]}\n2. ${instructions[1]}\n\nExample: Check the result.`,
              { steps: instructions },
            ),
          ]);
        }
        if (url.includes('/learning/resources')) return response([app]);
        return response([course('WhatsApp Mastery', { slug: 'whatsapp-mastery' })]);
      }),
    );

    renderApp('/learning?course=course-1');

    expect(await screen.findByText('A short introduction.')).toBeInTheDocument();
    expect(screen.getByText('Step-by-step visual guide')).toBeInTheDocument();
    expect(screen.getByText(/Open WhatsApp and choose a trusted chat\./)).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /Illustration only — not a screenshot/ })).toHaveLength(2);
    expect(await screen.findByRole('heading', { name: 'Try it yourself' })).toBeInTheDocument();
    expect(screen.getByText('WhatsApp')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download App' })).toHaveAttribute(
      'href',
      'https://play.google.com/store/apps/details?id=com.whatsapp',
    );
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A voice for this language is not available on this device.',
    );
  });

  it('uses the lesson language for TTS and supports pause, resume, stop, and lesson changes', async () => {
    const user = userEvent.setup();
    const utterances: Array<{ lang: string; voice: SpeechSynthesisVoice | null }> = [];
    let speaking = false;
    let paused = false;
    class FakeLessonUtterance {
      text: string;
      lang = '';
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor(text: string) {
        this.text = text;
      }
    }
    const hindiVoice = {
      default: false,
      lang: 'hi-IN',
      localService: true,
      name: 'Hindi voice',
      voiceURI: 'hi-IN',
    } satisfies SpeechSynthesisVoice;
    const synthesis = {
      getVoices: () => [hindiVoice],
      speak: vi.fn((utterance: FakeLessonUtterance) => {
        utterances.push(utterance);
        speaking = true;
        utterance.onstart?.();
      }),
      cancel: vi.fn(() => {
        speaking = false;
        paused = false;
      }),
      pause: vi.fn(() => {
        speaking = false;
        paused = true;
      }),
      resume: vi.fn(() => {
        speaking = true;
        paused = false;
      }),
      get speaking() {
        return speaking;
      },
      get paused() {
        return paused;
      },
    };
    vi.stubGlobal('SpeechSynthesisUtterance', FakeLessonUtterance);
    vi.stubGlobal('speechSynthesis', synthesis);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) return response([category('hi')]);
        if (url.includes('/learning/courses/course-1/lessons')) {
          return response([
            lesson('lesson-1', 'पहला पाठ', 'पहला विवरण', {
              requested: 'hi',
              resolved: 'hi',
              steps: ['पहला कदम'],
            }),
            lesson('lesson-2', 'दूसरा पाठ', 'दूसरा विवरण', {
              requested: 'hi',
              resolved: 'hi',
              steps: ['दूसरा कदम'],
            }),
          ]);
        }
        if (url.includes('/learning/resources')) return response([]);
        return response([course('कोर्स')]);
      }),
    );

    renderApp('/learning?course=course-1');
    await screen.findByText('पहला विवरण');
    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(await screen.findByText('Playback: Playing')).toBeInTheDocument();
    expect(utterances[0]?.lang).toBe('hi-IN');
    expect(utterances[0]?.voice).toBe(hindiVoice);

    await user.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText('Playback: Paused')).toBeInTheDocument();
    expect(synthesis.pause).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.getByText('Playback: Playing')).toBeInTheDocument();
    expect(synthesis.resume).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(screen.getByText('Playback: Stopped')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Play' }));
    const cancellationsBeforeNavigation = synthesis.cancel.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Next lesson' }));
    expect(await screen.findByText('दूसरा विवरण')).toBeInTheDocument();
    await act(async () => {});
    expect(synthesis.cancel.mock.calls.length).toBeGreaterThan(cancellationsBeforeNavigation);
  });

  it('resumes at the first unfinished lesson of the last course', async () => {
    window.localStorage.setItem(
      'ec.learning.progress.v1',
      JSON.stringify({
        startedCourseIds: ['course-1'],
        lastCourseId: 'course-1',
        completedLessonIds: ['lesson-1'],
        practiceScores: [],
      }),
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/learning/categories')) return response([category('en')]);
        if (url.includes('/learning/courses/course-1/lessons')) {
          return response([
            lesson('lesson-1', 'Open WhatsApp', 'Open the messaging app.'),
            lesson('lesson-2', 'Send a message', 'Use the canonical lesson text.'),
          ]);
        }
        return response([course()]);
      }),
    );

    renderApp('/learning');
    expect(await screen.findByText('Use the canonical lesson text.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send a message' })).toHaveAttribute('aria-pressed', 'true');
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

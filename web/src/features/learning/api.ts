import type { Language } from '../../i18n';
import { ApiError, apiFetch } from '../../services/api';
import { authorizedRequest } from '../account/accountApi';

export type LearningLocale = Language;

type LocalizedRecord = {
  requested_locale: LearningLocale;
  resolved_locale: LearningLocale | null;
  is_fallback: boolean;
};

export type LearningCategory = LocalizedRecord & {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  sort_order: number;
  course_count: number;
  lesson_count: number;
};

export type LearningCourse = LocalizedRecord & {
  id: string;
  category_id: string;
  slug: string;
  title: string;
  description: string | null;
  level: string | null;
  is_published: boolean;
  sort_order: number;
};

export type LearningLesson = LocalizedRecord & {
  id: string;
  course_id: string;
  slug: string;
  title: string;
  summary: string | null;
  content: string;
  steps: string[];
  estimated_minutes: number;
  sort_order: number;
  is_published: boolean;
};

export type LearningResource = {
  name: string;
  kind: 'application' | 'website';
  icon: string;
  description: string;
  app_url: string | null;
  website_url: string | null;
  play_store_url: string | null;
  android_package: string | null;
};

export type CourseEnrolment = {
  id: string;
  course_id: string;
  status: 'active' | 'completed' | 'paused';
  enrolled_at: string;
  last_accessed_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type LessonProgress = {
  id: string;
  lesson_id: string;
  is_completed: boolean;
  completed_at: string | null;
  last_viewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PracticeSimulation = {
  id: string;
  slug: string;
  category: string;
  title: string;
  description: string | null;
  difficulty: string | null;
  is_published: boolean;
  sort_order: number;
};

export type PracticeAttempt = {
  id: string;
  simulation_id: string;
  mode: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  score: number | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isLocalizedRecord(
  value: unknown,
): value is Record<string, unknown> & LocalizedRecord {
  return (
    isRecord(value) &&
    ['en', 'hi', 'kn'].includes(String(value.requested_locale)) &&
    (value.resolved_locale === null ||
      ['en', 'hi', 'kn'].includes(String(value.resolved_locale))) &&
    typeof value.is_fallback === 'boolean'
  );
}

function hasNullableString(value: unknown): boolean {
  return value === null || typeof value === 'string';
}

function isLearningCategory(value: unknown): value is LearningCategory {
  return (
    isLocalizedRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.slug === 'string' &&
    typeof value.title === 'string' &&
    hasNullableString(value.description) &&
    typeof value.sort_order === 'number' &&
    typeof value.course_count === 'number' &&
    typeof value.lesson_count === 'number'
  );
}

function isLearningCourse(value: unknown): value is LearningCourse {
  return (
    isLocalizedRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.category_id === 'string' &&
    typeof value.slug === 'string' &&
    typeof value.title === 'string' &&
    hasNullableString(value.description) &&
    hasNullableString(value.level) &&
    typeof value.is_published === 'boolean' &&
    typeof value.sort_order === 'number'
  );
}

function isLearningLesson(value: unknown): value is LearningLesson {
  return (
    isLocalizedRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.course_id === 'string' &&
    typeof value.slug === 'string' &&
    typeof value.title === 'string' &&
    hasNullableString(value.summary) &&
    typeof value.content === 'string' &&
    Array.isArray(value.steps) &&
    value.steps.every((step) => typeof step === 'string') &&
    typeof value.estimated_minutes === 'number' &&
    typeof value.sort_order === 'number' &&
    typeof value.is_published === 'boolean'
  );
}

function isLearningResource(value: unknown): value is LearningResource {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    (value.kind === 'application' || value.kind === 'website') &&
    typeof value.icon === 'string' &&
    typeof value.description === 'string' &&
    hasNullableString(value.app_url) &&
    hasNullableString(value.website_url) &&
    hasNullableString(value.play_store_url) &&
    hasNullableString(value.android_package)
  );
}

async function fetchCatalogue<T>(
  path: string,
  locale: LearningLocale,
  isItem: (value: unknown) => value is T,
): Promise<T[]> {
  const result = await authorizedRequest<unknown>(cataloguePath(path, locale));
  if (!Array.isArray(result) || !result.every(isItem)) {
    throw new ApiError('The learning catalogue response was invalid.', {
      code: 'invalid_response',
    });
  }
  return result;
}

function cataloguePath(path: string, locale: LearningLocale): string {
  return `${path}?locale=${encodeURIComponent(locale)}`;
}

export function listLearningCategories(
  locale: LearningLocale,
): Promise<LearningCategory[]> {
  return fetchCatalogue('/learning/categories', locale, isLearningCategory);
}

export function listLearningCourses(
  locale: LearningLocale,
): Promise<LearningCourse[]> {
  return fetchCatalogue('/learning/courses', locale, isLearningCourse);
}

export function listLearningLessons(
  courseId: string,
  locale: LearningLocale,
): Promise<LearningLesson[]> {
  return fetchCatalogue(
    `/learning/courses/${encodeURIComponent(courseId)}/lessons`,
    locale,
    isLearningLesson,
  );
}

export async function listLessonResources(
  courseSlug: string,
  lessonSlug: string,
  locale: LearningLocale,
): Promise<LearningResource[]> {
  const query = new URLSearchParams({
    course_slug: courseSlug,
    lesson_slug: lessonSlug,
    locale,
  });
  const result = await authorizedRequest<unknown>(`/learning/resources?${query}`);
  if (!Array.isArray(result) || !result.every(isLearningResource)) {
    throw new ApiError('The lesson resources response was invalid.', {
      code: 'invalid_response',
    });
  }
  return result;
}

function isCourseEnrolment(value: unknown): value is CourseEnrolment {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.course_id === 'string'
    && ['active', 'completed', 'paused'].includes(String(value.status))
    && typeof value.enrolled_at === 'string'
    && (value.last_accessed_at === null || typeof value.last_accessed_at === 'string')
    && (value.completed_at === null || typeof value.completed_at === 'string')
    && typeof value.created_at === 'string'
    && typeof value.updated_at === 'string';
}

function isLessonProgress(value: unknown): value is LessonProgress {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.lesson_id === 'string'
    && typeof value.is_completed === 'boolean'
    && hasNullableString(value.completed_at)
    && hasNullableString(value.last_viewed_at)
    && typeof value.created_at === 'string'
    && typeof value.updated_at === 'string';
}

function isPracticeSimulation(value: unknown): value is PracticeSimulation {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.slug === 'string'
    && typeof value.category === 'string'
    && typeof value.title === 'string'
    && hasNullableString(value.description)
    && hasNullableString(value.difficulty)
    && typeof value.is_published === 'boolean'
    && typeof value.sort_order === 'number';
}

function isPracticeAttempt(value: unknown): value is PracticeAttempt {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.simulation_id === 'string'
    && typeof value.mode === 'string'
    && ['in_progress', 'completed', 'abandoned'].includes(String(value.status))
    && (value.score === null || typeof value.score === 'number')
    && typeof value.started_at === 'string'
    && (value.completed_at === null || typeof value.completed_at === 'string')
    && typeof value.created_at === 'string'
    && typeof value.updated_at === 'string';
}

async function fetchOwnedPages<T>(
  path: string,
  isItem: (value: unknown) => value is T,
): Promise<T[]> {
  const pageSize = 200;
  const records: T[] = [];
  let offset = 0;
  while (true) {
    const page = await authorizedRequest<unknown>(`${path}?limit=${pageSize}&offset=${offset}`);
    if (!Array.isArray(page) || !page.every(isItem)) {
      throw new ApiError('The saved learning data response was invalid.', {
        code: 'invalid_response',
      });
    }
    records.push(...page);
    if (page.length < pageSize) return records;
    offset += pageSize;
  }
}

export function listCourseEnrolments(): Promise<CourseEnrolment[]> {
  return fetchOwnedPages('/learning/enrolments', isCourseEnrolment);
}

export function listLessonProgress(): Promise<LessonProgress[]> {
  return fetchOwnedPages('/learning/progress', isLessonProgress);
}

export function createLessonProgress(
  lessonId: string,
  lastViewedAt: string,
): Promise<LessonProgress> {
  return authorizedRequest<LessonProgress>('/learning/progress', {
    method: 'POST',
    body: JSON.stringify({
      lesson_id: lessonId,
      is_completed: true,
      last_viewed_at: lastViewedAt,
    }),
  });
}

export function updateLessonProgress(
  progressId: string,
  lastViewedAt: string,
): Promise<LessonProgress> {
  return authorizedRequest<LessonProgress>(`/learning/progress/${encodeURIComponent(progressId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_completed: true, last_viewed_at: lastViewedAt }),
  });
}

export function startCourse(courseId: string): Promise<CourseEnrolment> {
  return authorizedRequest<CourseEnrolment>('/learning/enrolments', {
    method: 'POST',
    body: JSON.stringify({ course_id: courseId }),
  });
}

export function listPracticeSimulations(): Promise<PracticeSimulation[]> {
  return apiFetch<unknown>('/api/v1/practice/simulations').then((result) => {
    if (!Array.isArray(result) || !result.every(isPracticeSimulation)) {
      throw new ApiError('The practice catalogue response was invalid.', {
        code: 'invalid_response',
      });
    }
    return result;
  });
}

export function listPracticeAttempts(): Promise<PracticeAttempt[]> {
  return fetchOwnedPages('/practice/attempts', isPracticeAttempt);
}

export function savePracticeScore(
  simulationId: string,
  score: number,
): Promise<PracticeAttempt> {
  return authorizedRequest<PracticeAttempt>('/practice/attempts', {
    method: 'POST',
    body: JSON.stringify({ simulation_id: simulationId, mode: 'guided' }),
  }).then((attempt) =>
    authorizedRequest<PracticeAttempt>(`/practice/attempts/${attempt.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed', score }),
    }),
  );
}

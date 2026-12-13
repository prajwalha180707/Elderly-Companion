import { authorizedRequest } from './account';
import { API_V1_PREFIX, ApiError, apiFetch } from './api';
import type { Lang } from '../context/SettingsContext';

type LocalizedRecord = {
  requested_locale: Lang;
  resolved_locale: Lang | null;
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

export type LessonProgress = {
  id: string;
  lesson_id: string;
  is_completed: boolean;
  completed_at: string | null;
  last_viewed_at: string | null;
  created_at: string;
  updated_at: string;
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

function isLocalizedRecord(value: unknown): value is Record<string, unknown> & LocalizedRecord {
  return isRecord(value)
    && ['en', 'hi', 'kn'].includes(String(value.requested_locale))
    && (value.resolved_locale === null || ['en', 'hi', 'kn'].includes(String(value.resolved_locale)))
    && typeof value.is_fallback === 'boolean';
}

function nullableString(value: unknown): boolean {
  return value === null || typeof value === 'string';
}

function isCategory(value: unknown): value is LearningCategory {
  return isLocalizedRecord(value)
    && typeof value.id === 'string'
    && typeof value.slug === 'string'
    && typeof value.title === 'string'
    && nullableString(value.description)
    && typeof value.sort_order === 'number'
    && typeof value.course_count === 'number'
    && typeof value.lesson_count === 'number';
}

function isCourse(value: unknown): value is LearningCourse {
  return isLocalizedRecord(value)
    && typeof value.id === 'string'
    && typeof value.category_id === 'string'
    && typeof value.slug === 'string'
    && typeof value.title === 'string'
    && nullableString(value.description)
    && nullableString(value.level)
    && typeof value.is_published === 'boolean'
    && typeof value.sort_order === 'number';
}

function isLesson(value: unknown): value is LearningLesson {
  return isLocalizedRecord(value)
    && typeof value.id === 'string'
    && typeof value.course_id === 'string'
    && typeof value.slug === 'string'
    && typeof value.title === 'string'
    && nullableString(value.summary)
    && typeof value.content === 'string'
    && Array.isArray(value.steps)
    && value.steps.every((step) => typeof step === 'string')
    && typeof value.estimated_minutes === 'number'
    && typeof value.sort_order === 'number'
    && typeof value.is_published === 'boolean';
}

function isLearningResource(value: unknown): value is LearningResource {
  return isRecord(value)
    && typeof value.name === 'string'
    && (value.kind === 'application' || value.kind === 'website')
    && typeof value.icon === 'string'
    && typeof value.description === 'string'
    && nullableString(value.app_url)
    && nullableString(value.website_url)
    && nullableString(value.play_store_url)
    && nullableString(value.android_package);
}

async function fetchCatalogue<T>(
  path: string,
  locale: Lang,
  isItem: (value: unknown) => value is T,
): Promise<T[]> {
  const response = await apiFetch<unknown>(`${API_V1_PREFIX}${path}?locale=${locale}`);
  if (!Array.isArray(response) || !response.every(isItem)) {
    throw new ApiError('The learning catalogue response was invalid.', { code: 'invalid_response' });
  }
  return response;
}

export function listLearningCategories(locale: Lang): Promise<LearningCategory[]> {
  return fetchCatalogue('/learning/categories', locale, isCategory);
}

export function listLearningCourses(locale: Lang): Promise<LearningCourse[]> {
  return fetchCatalogue('/learning/courses', locale, isCourse);
}

export function listLearningLessons(courseId: string, locale: Lang): Promise<LearningLesson[]> {
  return fetchCatalogue(
    `/learning/courses/${encodeURIComponent(courseId)}/lessons`,
    locale,
    isLesson,
  );
}

export async function listLessonResources(
  courseSlug: string,
  lessonSlug: string,
  locale: Lang,
): Promise<LearningResource[]> {
  const query = new URLSearchParams({
    course_slug: courseSlug,
    lesson_slug: lessonSlug,
    locale,
  });
  const response = await apiFetch<unknown>(`${API_V1_PREFIX}/learning/resources?${query}`);
  if (!Array.isArray(response) || !response.every(isLearningResource)) {
    throw new ApiError('The lesson resources response was invalid.', { code: 'invalid_response' });
  }
  return response;
}

export function listLessonProgress(): Promise<LessonProgress[]> {
  return fetchAllProgress();
}

async function fetchAllProgress(): Promise<LessonProgress[]> {
  const pageSize = 200;
  const records: LessonProgress[] = [];
  let offset = 0;
  while (true) {
    const page = await authorizedRequest<unknown>(`/learning/progress?limit=${pageSize}&offset=${offset}`);
    if (!Array.isArray(page) || !page.every(isLessonProgress)) {
      throw new ApiError('The saved learning progress response was invalid.', { code: 'invalid_response' });
    }
    records.push(...page);
    if (page.length < pageSize) return records;
    offset += pageSize;
  }
}

function isLessonProgress(value: unknown): value is LessonProgress {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.lesson_id === 'string'
    && typeof value.is_completed === 'boolean'
    && nullableString(value.completed_at)
    && nullableString(value.last_viewed_at)
    && typeof value.created_at === 'string'
    && typeof value.updated_at === 'string';
}

function isCourseEnrolment(value: unknown): value is CourseEnrolment {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.course_id === 'string'
    && ['active', 'completed', 'paused'].includes(String(value.status))
    && typeof value.enrolled_at === 'string'
    && nullableString(value.last_accessed_at)
    && nullableString(value.completed_at)
    && typeof value.created_at === 'string'
    && typeof value.updated_at === 'string';
}

function isPracticeSimulation(value: unknown): value is PracticeSimulation {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.slug === 'string'
    && typeof value.category === 'string'
    && typeof value.title === 'string'
    && nullableString(value.description)
    && nullableString(value.difficulty)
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
    && nullableString(value.completed_at)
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

export function createLessonProgress(
  lessonId: string,
  isCompleted: boolean,
  lastViewedAt: string,
): Promise<LessonProgress> {
  return authorizedRequest<LessonProgress>('/learning/progress', {
    method: 'POST',
    body: JSON.stringify({
      lesson_id: lessonId,
      is_completed: isCompleted,
      last_viewed_at: lastViewedAt,
    }),
  });
}

export function updateLessonProgress(
  progressId: string,
  input: { is_completed?: boolean; last_viewed_at?: string },
): Promise<LessonProgress> {
  return authorizedRequest<LessonProgress>(`/learning/progress/${encodeURIComponent(progressId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

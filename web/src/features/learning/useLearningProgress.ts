import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from '../account/useAccount';
import {
  createLessonProgress,
  listCourseEnrolments,
  listLessonProgress,
  listPracticeAttempts,
  listPracticeSimulations,
  savePracticeScore,
  startCourse,
  updateLessonProgress,
  type CourseEnrolment,
  type LessonProgress,
  type PracticeAttempt,
} from './api';

const STORAGE_KEY = 'ec.learning.progress.v1';

export type LearningPracticeScore = {
  id: string;
  score: number;
  completedAt: string;
};

type GuestProgress = {
  startedCourseIds: string[];
  lastCourseId: string | null;
  completedLessonIds: string[];
  practiceScores: LearningPracticeScore[];
};

const EMPTY_GUEST_PROGRESS: GuestProgress = {
  startedCourseIds: [],
  lastCourseId: null,
  completedLessonIds: [],
  practiceScores: [],
};

type GuestProgressRead = {
  progress: GuestProgress;
  error: boolean;
};

function readGuestProgress(): GuestProgressRead {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { progress: EMPTY_GUEST_PROGRESS, error: false };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { progress: EMPTY_GUEST_PROGRESS, error: true };
    }
    const value = parsed as Record<string, unknown>;
    const scores = Array.isArray(value.practiceScores)
      ? value.practiceScores.filter((item): item is LearningPracticeScore => {
          if (!item || typeof item !== 'object') return false;
          const score = item as Partial<LearningPracticeScore>;
          return typeof score.id === 'string'
            && typeof score.score === 'number'
            && score.score >= 0
            && score.score <= 100
            && typeof score.completedAt === 'string';
        })
      : [];
    return {
      progress: {
        startedCourseIds: Array.isArray(value.startedCourseIds)
          ? value.startedCourseIds.filter((id): id is string => typeof id === 'string')
          : [],
        lastCourseId: typeof value.lastCourseId === 'string' ? value.lastCourseId : null,
        completedLessonIds: Array.isArray(value.completedLessonIds)
          ? value.completedLessonIds.filter((id): id is string => typeof id === 'string')
          : [],
        practiceScores: scores,
      },
      error: false,
    };
  } catch {
    return { progress: EMPTY_GUEST_PROGRESS, error: true };
  }
}

function writeGuestProgress(progress: GuestProgress): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function useLearningProgress() {
  const { status, profile } = useAccount();
  const authenticated = status === 'authenticated';
  const [guestState, setGuestState] = useState(readGuestProgress);
  const guestProgress = guestState.progress;
  const [enrolments, setEnrolments] = useState<CourseEnrolment[]>([]);
  const [lessonRecords, setLessonRecords] = useState<LessonProgress[]>([]);
  const [attempts, setAttempts] = useState<PracticeAttempt[]>([]);
  const [quizSimulationId, setQuizSimulationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(status === 'loading');
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    if (!authenticated || !profile?.user_id) {
      setEnrolments([]);
      setLessonRecords([]);
      setAttempts([]);
      setQuizSimulationId(null);
      setLoadError(false);
      setLoading(status === 'loading');
      if (status === 'guest') {
        const savedGuestState = readGuestProgress();
        setGuestState(savedGuestState);
        if (savedGuestState.error) setLoadError(true);
      }
      return () => {
        requestId.current += 1;
      };
    }

    setLoading(true);
    setLoadError(false);
    void Promise.all([
      listCourseEnrolments(),
      listLessonProgress(),
      listPracticeAttempts(),
      listPracticeSimulations(),
    ])
      .then(([nextEnrolments, nextLessons, nextAttempts, simulations]) => {
        if (requestId.current !== currentRequest) return;
        setEnrolments(nextEnrolments);
        setLessonRecords(nextLessons);
        setAttempts(nextAttempts);
        setQuizSimulationId(
          simulations.find((simulation) => simulation.slug === 'digital-literacy-safety-quiz')?.id
            ?? null,
        );
      })
      .catch(() => {
        if (requestId.current === currentRequest) setLoadError(true);
      })
      .finally(() => {
        if (requestId.current === currentRequest) setLoading(false);
      });

    return () => {
      requestId.current += 1;
    };
  }, [authenticated, profile?.user_id, reloadCount, status]);

  const startedCourseIds = authenticated
    ? enrolments.map((item) => item.course_id)
    : guestProgress.startedCourseIds;
  const completedLessonIds = authenticated
    ? lessonRecords.filter((item) => item.is_completed).map((item) => item.lesson_id)
    : guestProgress.completedLessonIds;
  const practiceScores = useMemo(() => {
    if (!authenticated) return guestProgress.practiceScores;
    if (!quizSimulationId) return [];
    return attempts
      .filter((attempt) => attempt.simulation_id === quizSimulationId && attempt.score !== null)
      .map((attempt) => ({
        id: attempt.id,
        score: attempt.score ?? 0,
        completedAt: attempt.completed_at ?? attempt.created_at,
      }))
      .sort((left, right) => Date.parse(right.completedAt) - Date.parse(left.completedAt));
  }, [attempts, authenticated, guestProgress.practiceScores, quizSimulationId]);
  const lastCourseId = authenticated
    ? [...enrolments].sort(
        (left, right) => Date.parse(right.enrolled_at) - Date.parse(left.enrolled_at),
      )[0]?.course_id ?? null
    : guestProgress.lastCourseId;

  const reload = useCallback(() => {
    setReloadCount((current) => current + 1);
  }, []);

  const markCourseStarted = useCallback(async (courseId: string): Promise<boolean> => {
    setActionError(false);
    setSavingKey(`course:${courseId}`);
    try {
      if (authenticated) {
        if (!enrolments.some((item) => item.course_id === courseId)) {
          const saved = await startCourse(courseId);
          setEnrolments((current) =>
            current.some((item) => item.course_id === courseId) ? current : [...current, saved],
          );
        }
      } else {
        setGuestState((current) => {
          const next = {
            ...current.progress,
            startedCourseIds: current.progress.startedCourseIds.includes(courseId)
              ? current.progress.startedCourseIds
              : [...current.progress.startedCourseIds, courseId],
            lastCourseId: courseId,
          };
          const persisted = writeGuestProgress(next);
          if (!persisted) setActionError(true);
          return { progress: next, error: !persisted && current.error };
        });
      }
      return true;
    } catch {
      setActionError(true);
      return false;
    } finally {
      setSavingKey(null);
    }
  }, [authenticated, enrolments]);

  const markLessonCompleted = useCallback(async (lessonId: string): Promise<boolean> => {
    setActionError(false);
    setSavingKey(`lesson:${lessonId}`);
    try {
      if (authenticated) {
        const existing = lessonRecords.find((item) => item.lesson_id === lessonId);
        if (existing?.is_completed) return true;
        const saved = existing
          ? await updateLessonProgress(existing.id, new Date().toISOString())
          : await createLessonProgress(lessonId, new Date().toISOString());
        setLessonRecords((current) => [
          ...current.filter((item) => item.lesson_id !== saved.lesson_id),
          saved,
        ]);
      } else {
        setGuestState((current) => {
          const next = {
            ...current.progress,
            completedLessonIds: current.progress.completedLessonIds.includes(lessonId)
              ? current.progress.completedLessonIds
              : [...current.progress.completedLessonIds, lessonId],
          };
          const persisted = writeGuestProgress(next);
          if (!persisted) setActionError(true);
          return { progress: next, error: !persisted && current.error };
        });
      }
      return true;
    } catch {
      setActionError(true);
      return false;
    } finally {
      setSavingKey(null);
    }
  }, [authenticated, lessonRecords]);

  const saveScore = useCallback(async (score: number): Promise<boolean> => {
    setActionError(false);
    setSavingKey('quiz');
    try {
      const completedAt = new Date().toISOString();
      if (authenticated) {
        if (!quizSimulationId) throw new Error('The learning quiz is not available.');
        const saved = await savePracticeScore(quizSimulationId, score);
        setAttempts((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      } else {
        setGuestState((current) => {
          const next = {
            ...current.progress,
            practiceScores: [
              { id: `${Date.now()}-${Math.random()}`, score, completedAt },
              ...current.progress.practiceScores,
            ].slice(0, 50),
          };
          const persisted = writeGuestProgress(next);
          if (!persisted) setActionError(true);
          return { progress: next, error: !persisted && current.error };
        });
      }
      return true;
    } catch {
      setActionError(true);
      return false;
    } finally {
      setSavingKey(null);
    }
  }, [authenticated, quizSimulationId]);

  return {
    startedCourseIds,
    completedLessonIds,
    practiceScores,
    lastCourseId,
    loading,
    loadError: loadError || (!authenticated && status === 'guest' && guestState.error),
    actionError,
    savingKey,
    reload,
    markCourseStarted,
    markLessonCompleted,
    saveScore,
  };
}

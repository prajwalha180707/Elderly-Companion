import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAccount } from '../context/AccountContext';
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
} from '../services/learning';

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

const EMPTY_PROGRESS: GuestProgress = {
  startedCourseIds: [],
  lastCourseId: null,
  completedLessonIds: [],
  practiceScores: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseGuestProgress(raw: string | null): GuestProgress {
  if (!raw) return EMPTY_PROGRESS;
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed)) throw new Error('Saved learning progress has an invalid format.');

  const stringArray = (value: unknown) =>
    Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : null;
  const startedCourseIds = stringArray(parsed.startedCourseIds);
  const completedLessonIds = stringArray(parsed.completedLessonIds);
  const scores = Array.isArray(parsed.practiceScores)
    ? parsed.practiceScores.filter((item): item is LearningPracticeScore => (
        isRecord(item)
        && typeof item.id === 'string'
        && typeof item.score === 'number'
        && Number.isFinite(item.score)
        && item.score >= 0
        && item.score <= 100
        && typeof item.completedAt === 'string'
      ))
    : null;
  if (
    !startedCourseIds
    || !completedLessonIds
    || !scores
    || (parsed.lastCourseId !== null && typeof parsed.lastCourseId !== 'string')
  ) {
    throw new Error('Saved learning progress has an invalid format.');
  }
  return {
    startedCourseIds,
    lastCourseId: parsed.lastCourseId,
    completedLessonIds,
    practiceScores: scores,
  };
}

export function useLearningProgress() {
  const { status, profile } = useAccount();
  const authenticated = status === 'authenticated';
  const [guestProgress, setGuestProgress] = useState(EMPTY_PROGRESS);
  const guestProgressRef = useRef(EMPTY_PROGRESS);
  const [enrolments, setEnrolments] = useState<CourseEnrolment[]>([]);
  const [lessonRecords, setLessonRecords] = useState<LessonProgress[]>([]);
  const [attempts, setAttempts] = useState<PracticeAttempt[]>([]);
  const [quizSimulationId, setQuizSimulationId] = useState<string | null>(null);
  const [guestLoaded, setGuestLoaded] = useState(false);
  const [loading, setLoading] = useState(status === 'loading');
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    if (status !== 'guest') {
      setGuestLoaded(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError(false);
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        const next = parseGuestProgress(raw);
        if (!active) return;
        guestProgressRef.current = next;
        setGuestProgress(next);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) {
          setGuestLoaded(true);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [status, reloadCount]);

  useEffect(() => {
    const request = ++requestId.current;
    if (!authenticated || !profile?.user_id) {
      setEnrolments([]);
      setLessonRecords([]);
      setAttempts([]);
      setQuizSimulationId(null);
      if (status === 'loading') setLoading(true);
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
        if (requestId.current !== request) return;
        setEnrolments(nextEnrolments);
        setLessonRecords(nextLessons);
        setAttempts(nextAttempts);
        setQuizSimulationId(
          simulations.find((simulation) => simulation.slug === 'digital-literacy-safety-quiz')?.id
            ?? null,
        );
      })
      .catch(() => {
        if (requestId.current === request) setLoadError(true);
      })
      .finally(() => {
        if (requestId.current === request) setLoading(false);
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
        (left, right) => Date.parse(right.last_accessed_at ?? right.enrolled_at)
          - Date.parse(left.last_accessed_at ?? left.enrolled_at),
      )[0]?.course_id ?? null
    : guestProgress.lastCourseId;

  const reload = useCallback(() => {
    setReloadCount((current) => current + 1);
  }, []);

  const saveGuestProgress = useCallback(async (next: GuestProgress): Promise<boolean> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      guestProgressRef.current = next;
      setGuestProgress(next);
      return true;
    } catch {
      setActionError(true);
      return false;
    }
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
        return true;
      }
      const current = guestProgressRef.current;
      return await saveGuestProgress({
        ...current,
        startedCourseIds: current.startedCourseIds.includes(courseId)
          ? current.startedCourseIds
          : [...current.startedCourseIds, courseId],
        lastCourseId: courseId,
      });
    } catch {
      setActionError(true);
      return false;
    } finally {
      setSavingKey(null);
    }
  }, [authenticated, enrolments, saveGuestProgress]);

  const markLessonCompleted = useCallback(async (lessonId: string): Promise<boolean> => {
    setActionError(false);
    setSavingKey(`lesson:${lessonId}`);
    try {
      if (authenticated) {
        const existing = lessonRecords.find((item) => item.lesson_id === lessonId);
        if (existing?.is_completed) return true;
        const saved = existing
          ? await updateLessonProgress(existing.id, { is_completed: true })
          : await createLessonProgress(lessonId, true, new Date().toISOString());
        setLessonRecords((current) => [
          ...current.filter((item) => item.lesson_id !== saved.lesson_id),
          saved,
        ]);
        return true;
      }
      const current = guestProgressRef.current;
      return await saveGuestProgress({
        ...current,
        completedLessonIds: current.completedLessonIds.includes(lessonId)
          ? current.completedLessonIds
          : [...current.completedLessonIds, lessonId],
      });
    } catch {
      setActionError(true);
      return false;
    } finally {
      setSavingKey(null);
    }
  }, [authenticated, lessonRecords, saveGuestProgress]);

  const saveScore = useCallback(async (score: number): Promise<boolean> => {
    setActionError(false);
    setSavingKey('quiz');
    try {
      const completedAt = new Date().toISOString();
      if (authenticated) {
        if (!quizSimulationId) throw new Error('The learning quiz is not available.');
        const saved = await savePracticeScore(quizSimulationId, score);
        setAttempts((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
        return true;
      }
      const current = guestProgressRef.current;
      return await saveGuestProgress({
        ...current,
        practiceScores: [
          { id: `${Date.now()}-${Math.random()}`, score, completedAt },
          ...current.practiceScores,
        ].slice(0, 50),
      });
    } catch {
      setActionError(true);
      return false;
    } finally {
      setSavingKey(null);
    }
  }, [authenticated, quizSimulationId, saveGuestProgress]);

  return {
    startedCourseIds,
    completedLessonIds,
    practiceScores,
    lastCourseId,
    loading: loading || (status === 'guest' && !guestLoaded),
    loadError,
    actionError,
    savingKey,
    reload,
    markCourseStarted,
    markLessonCompleted,
    saveScore,
  };
}

import { useCallback, useState } from 'react';
import type { PracticeProgress, PracticeStatus } from './types';

/** Only task ids, status and a timestamp are stored — never entered data. */
const STORAGE_KEY = 'ec.practice.progress';

export function readPracticeProgress(): PracticeProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return {};
    }
    const result: PracticeProgress = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (typeof value !== 'object' || value === null) {
        continue;
      }
      const entry = value as { status?: unknown; updatedAt?: unknown };
      if (
        (entry.status === 'in-progress' || entry.status === 'completed') &&
        typeof entry.updatedAt === 'string'
      ) {
        result[id] = { status: entry.status, updatedAt: entry.updatedAt };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function usePracticeProgress() {
  const [progress, setProgress] = useState<PracticeProgress>(readPracticeProgress);

  const update = useCallback((id: string, status: PracticeStatus) => {
    setProgress((current) => {
      const next: PracticeProgress = {
        ...current,
        [id]: { status, updatedAt: new Date().toISOString() },
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Progress is a convenience only; the current session still works.
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setProgress({});
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Best effort only.
    }
  }, []);

  return {
    progress,
    markStarted: (id: string) => update(id, 'in-progress'),
    markCompleted: (id: string) => update(id, 'completed'),
    reset,
  };
}

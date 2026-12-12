import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Only task ids, status and a timestamp are stored — never entered values. */
const STORAGE_KEY = 'ec.practice.progress.v1';

export type PracticeStatus = 'in-progress' | 'completed';
export type PracticeProgress = Record<string, { status: PracticeStatus; updatedAt: string }>;

function parseProgress(raw: string | null): PracticeProgress {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const result: PracticeProgress = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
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
  const [progress, setProgress] = useState<PracticeProgress>({});

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (active) setProgress(parseProgress(raw));
      })
      .catch((error: unknown) => {
        console.warn('Could not load practice progress', error);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = useCallback((id: string, status: PracticeStatus) => {
    setProgress((current) => {
      const next: PracticeProgress = {
        ...current,
        [id]: { status, updatedAt: new Date().toISOString() },
      };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch((error: unknown) => {
        console.warn('Could not save practice progress', error);
      });
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setProgress({});
    AsyncStorage.removeItem(STORAGE_KEY).catch((error: unknown) => {
      console.warn('Could not clear practice progress', error);
    });
  }, []);

  return {
    progress,
    markStarted: (id: string) => update(id, 'in-progress'),
    markCompleted: (id: string) => update(id, 'completed'),
    reset,
  };
}

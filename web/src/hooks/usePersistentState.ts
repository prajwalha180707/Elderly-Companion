import { useCallback, useState } from 'react';

function readStoredValue<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored !== null && (allowed as readonly string[]).includes(stored)) {
      return stored as T;
    }
  } catch {
    // Storage can be unavailable (private mode, blocked cookies). The in-memory
    // value still works, so this is not worth surfacing to the user.
  }
  return fallback;
}

/**
 * Store a small string preference in localStorage.
 * Invalid or outdated stored values fall back to the default.
 */
export function usePersistentState<T extends string>(
  key: string,
  defaultValue: T,
  allowed: readonly T[],
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => readStoredValue(key, allowed, defaultValue));

  const update = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, next);
      } catch {
        // Persisting is best effort; the current session still reflects the choice.
      }
    },
    [key],
  );

  return [value, update];
}

/** Clamp a number into range and snap it onto the nearest step from the minimum. */
function coerceNumber(
  raw: string | null,
  fallback: number,
  min: number,
  max: number,
  step: number,
): number {
  if (raw === null) {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  const clamped = Math.min(max, Math.max(min, Math.round(parsed)));
  return min + Math.round((clamped - min) / step) * step;
}

/**
 * Store a small numeric preference (a slider value) in localStorage.
 * Stored values outside the range or step snap back to a valid value, so an
 * outdated or tampered entry can never break the interface.
 */
export function usePersistentNumber(
  key: string,
  defaultValue: number,
  { min, max, step }: { min: number; max: number; step: number },
): [number, (value: number) => void] {
  const [value, setValue] = useState<number>(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      // Ignore storage failures; the default is used.
    }
    return coerceNumber(raw, defaultValue, min, max, step);
  });

  const update = useCallback(
    (next: number) => {
      const safe = coerceNumber(String(next), defaultValue, min, max, step);
      setValue(safe);
      try {
        window.localStorage.setItem(key, String(safe));
      } catch {
        // Persisting is best effort; the current session still reflects the choice.
      }
    },
    [defaultValue, key, max, min, step],
  );

  return [value, update];
}

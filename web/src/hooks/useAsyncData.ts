import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncState<T> = {
  data: T | null;
  loading: boolean;
  error: boolean;
  reload: () => Promise<void>;
};

/**
 * Run one authenticated request when its loader changes.
 *
 * Loaders are expected to be memoised by the caller. Errors are reduced to a
 * boolean so a page can show one honest retry message instead of a raw server
 * error, and no error details are logged in the browser.
 */
export function useAsyncData<T>(load: (() => Promise<T>) | null): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(load !== null);
  const [error, setError] = useState(false);
  const mounted = useRef(true);
  const current = useRef(load);
  current.current = load;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    const loader = current.current;
    if (!loader) {
      setData(null);
      setLoading(false);
      setError(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const result = await loader();
      if (mounted.current) {
        setData(result);
      }
    } catch {
      if (mounted.current) {
        setError(true);
      }
    } finally {
      if (mounted.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    setData(null);
    void run();
  }, [load, run]);

  return { data, loading, error, reload: run };
}

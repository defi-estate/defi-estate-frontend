'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Result } from '@/services/api';

export type AsyncResult<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

type Settled<T> = { key: string; version: number; result: Result<T> };

/**
 * Runs `load` whenever `key` changes (pass null to skip, e.g. no wallet) and
 * exposes the outcome as a small state machine with a `reload` action.
 *
 * Loading is derived (the stored result belongs to an older key or version)
 * rather than set inside the effect, so a key change never shows stale data
 * and results from a superseded request are ignored.
 */
export function useAsyncResult<T>(
  key: string | null,
  load: () => Promise<Result<T>>,
): AsyncResult<T> & { reload: () => void } {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    load().then(
      (result) => {
        if (!cancelled) setSettled({ key, version, result });
      },
      (err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          setSettled({ key, version, result: { ok: false, message } });
        }
      },
    );
    return () => {
      cancelled = true;
    };
    // `load` is expected to change with `key`; re-running on every new closure
    // would refetch on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  if (key === null) return { status: 'idle', reload };
  if (!settled || settled.key !== key || settled.version !== version) {
    return { status: 'loading', reload };
  }
  return settled.result.ok
    ? { status: 'ready', data: settled.result.data, reload }
    : { status: 'error', message: settled.result.message, reload };
}

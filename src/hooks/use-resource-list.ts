'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/lib/api';

export function useResourceList<T>(fetcher: () => Promise<T[]>, deps: unknown[]) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    // Fetching from an external API in response to prop/dep changes, with no
    // cache layer (React Query/SWR) in this project — the canonical
    // fetch-in-effect shape, which this rule otherwise flags categorically.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    fetcher()
      .then(setData)
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : 'Something went wrong');
      })
      .finally(() => setLoading(false));
    // deps is intentionally dynamic — this hook mirrors useEffect's own
    // contract for its caller, so exhaustive-deps can't verify it here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadToken]);

  const refetch = useCallback(() => setReloadToken((token) => token + 1), []);

  return { data, loading, error, refetch };
}

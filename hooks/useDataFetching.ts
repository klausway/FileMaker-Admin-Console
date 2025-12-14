import { useState, useEffect, useCallback, useRef } from 'react';
import { getErrorMessage } from '@/lib/utils';

interface UseDataFetchingOptions<T> {
  fetchFn: () => Promise<T>;
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
  autoFetch?: boolean;
}

export function useDataFetching<T>({
  fetchFn,
  onSuccess,
  onError,
  autoFetch = true,
}: UseDataFetchingOptions<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Use refs to store the latest functions without causing re-renders
  const fetchFnRef = useRef(fetchFn);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  // Update refs when props change
  useEffect(() => {
    fetchFnRef.current = fetchFn;
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [fetchFn, onSuccess, onError]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchFnRef.current();
      setData(result);
      onSuccessRef.current?.(result);
      return result;
    } catch (err: any) {
      const errorMessage = getErrorMessage(err.response?.data?.messages || []);
      setError(errorMessage);
      onErrorRef.current?.(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []); // Empty deps - we use refs for the functions

  useEffect(() => {
    if (autoFetch) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFetch]); // Only depend on autoFetch, not fetchData

  return { data, loading, error, refetch: fetchData };
}

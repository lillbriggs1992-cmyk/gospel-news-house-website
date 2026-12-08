import { useCallback, useEffect, useState } from 'react';
import {
  CategoriesConnectionResult,
  SupabaseCategoryRecord,
  SupabaseConnectionStatus,
  testSupabaseCategoriesRead,
} from '../services/supabaseCategoriesService';

export interface UseSupabaseCategoriesState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  error: string | null;
  categories: SupabaseCategoryRecord[];
  testedAt: string | null;
  retest: () => Promise<CategoriesConnectionResult>;
}

export function useSupabaseCategories(): UseSupabaseCategoriesState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<SupabaseCategoryRecord[]>([]);
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const runReadTest = useCallback(async (): Promise<CategoriesConnectionResult> => {
    setLoading(true);
    setStatus('loading');
    setError(null);

    const result = await testSupabaseCategoriesRead();

    setStatus(result.status);
    setCategories(result.categories);
    setError(result.error);
    setTestedAt(result.testedAt);
    setLoading(false);

    return result;
  }, []);

  useEffect(() => {
    let active = true;

    const execute = async () => {
      const result = await testSupabaseCategoriesRead();
      if (!active) return;

      setStatus(result.status);
      setCategories(result.categories);
      setError(result.error);
      setTestedAt(result.testedAt);
      setLoading(false);
    };

    void execute();

    return () => {
      active = false;
    };
  }, []);

  return {
    status,
    loading,
    error,
    categories,
    testedAt,
    retest: runReadTest,
  };
}

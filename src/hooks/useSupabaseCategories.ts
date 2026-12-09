import { useCallback, useEffect, useState } from 'react';
import {
  CategoriesConnectionResult,
  CategoriesSchemaHints,
  CategoryMutationInput,
  createCategoryInSupabase,
  deleteCategoryInSupabase,
  SupabaseConnectionStatus,
  testSupabaseCategoriesRead,
  toggleCategoryActiveInSupabase,
  updateCategoryInSupabase,
} from '../services/supabaseCategoriesService';
import { CategoryItem } from '../types';

export interface UseSupabaseCategoriesState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  categories: CategoryItem[];
  schemaHints: CategoriesSchemaHints;
  testedAt: string | null;
  retest: () => Promise<CategoriesConnectionResult>;
  createCategory: (input: CategoryMutationInput) => Promise<{ ok: boolean; error: string | null }>;
  updateCategory: (
    id: string,
    input: CategoryMutationInput,
  ) => Promise<{ ok: boolean; error: string | null }>;
  toggleCategoryActive: (
    id: string,
    nextActive: boolean,
  ) => Promise<{ ok: boolean; error: string | null }>;
  deleteCategory: (id: string) => Promise<{ ok: boolean; error: string | null }>;
}

export function useSupabaseCategories(): UseSupabaseCategoriesState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [schemaHints, setSchemaHints] = useState<CategoriesSchemaHints>({
    activeColumn: 'is_active',
    hasShowInHeader: false,
    imageColumn: null,
  });
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const runReadTest = useCallback(async (): Promise<CategoriesConnectionResult> => {
    setLoading(true);
    setStatus('loading');
    setError(null);

    const result = await testSupabaseCategoriesRead();

    setStatus(result.status);
    setCategories(result.categories);
    setSchemaHints(result.schemaHints);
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
      setSchemaHints(result.schemaHints);
      setError(result.error);
      setTestedAt(result.testedAt);
      setLoading(false);
    };

    void execute();

    return () => {
      active = false;
    };
  }, []);

  const createCategory = useCallback(
    async (input: CategoryMutationInput) => {
      setMutating(true);
      const res = await createCategoryInSupabase(input, schemaHints);
      if (res.error || !res.category) {
        setMutating(false);
        return { ok: false, error: res.error ?? 'Failed to create category.' };
      }
      setCategories((prev) =>
        [...prev, res.category!].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setMutating(false);
      return { ok: true, error: null };
    },
    [schemaHints],
  );

  const updateCategory = useCallback(
    async (id: string, input: CategoryMutationInput) => {
      setMutating(true);
      const res = await updateCategoryInSupabase(id, input, schemaHints);
      if (res.error || !res.category) {
        setMutating(false);
        return { ok: false, error: res.error ?? 'Failed to update category.' };
      }
      setCategories((prev) =>
        prev
          .map((cat) => (cat.id === id ? res.category! : cat))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      setMutating(false);
      return { ok: true, error: null };
    },
    [schemaHints],
  );

  const toggleCategoryActive = useCallback(
    async (id: string, nextActive: boolean) => {
      setMutating(true);
      const res = await toggleCategoryActiveInSupabase(id, nextActive, schemaHints);
      if (res.error || !res.category) {
        setMutating(false);
        return { ok: false, error: res.error ?? 'Failed to update category status.' };
      }
      setCategories((prev) =>
        prev.map((cat) => (cat.id === id ? res.category! : cat)),
      );
      setMutating(false);
      return { ok: true, error: null };
    },
    [schemaHints],
  );

  const deleteCategory = useCallback(async (id: string) => {
    setMutating(true);
    const res = await deleteCategoryInSupabase(id);
    if (res.error) {
      setMutating(false);
      return { ok: false, error: res.error };
    }
    setCategories((prev) => prev.filter((cat) => cat.id !== id));
    setMutating(false);
    return { ok: true, error: null };
  }, []);

  return {
    status,
    loading,
    mutating,
    error,
    categories,
    schemaHints,
    testedAt,
    retest: runReadTest,
    createCategory,
    updateCategory,
    toggleCategoryActive,
    deleteCategory,
  };
}

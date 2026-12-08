import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';

export interface SupabaseCategoryRecord {
  id: string;
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  show_in_header?: boolean | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export type SupabaseConnectionStatus =
  | 'idle'
  | 'loading'
  | 'connected'
  | 'unconfigured'
  | 'error';

export interface CategoriesConnectionResult {
  status: SupabaseConnectionStatus;
  categories: SupabaseCategoryRecord[];
  error: string | null;
  testedAt: string;
}

/**
 * Safe, read-only Stage 1 query against the existing Supabase `categories` table.
 * Performs only SELECT and never creates tables or modifies/deletes records.
 */
export async function testSupabaseCategoriesRead(): Promise<CategoriesConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      categories: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .limit(50);

    if (error) {
      return {
        status: 'error',
        categories: [],
        error: error.message || 'Failed to query categories from Supabase.',
        testedAt,
      };
    }

    return {
      status: 'connected',
      categories: Array.isArray(data) ? (data as SupabaseCategoryRecord[]) : [],
      error: null,
      testedAt,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected error while querying Supabase categories.';
    return {
      status: 'error',
      categories: [],
      error: message,
      testedAt,
    };
  }
}

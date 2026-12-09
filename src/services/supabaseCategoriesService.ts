import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { CategoryItem } from '../types';
import { slugify } from './contentRepository';

export interface SupabaseCategoryRecord {
  id: string;
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  image_url?: string | null;
  cover_image?: string | null;
  image?: string | null;
  is_active?: boolean | null;
  active?: boolean | null;
  status?: string | null;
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

export interface CategoriesSchemaHints {
  activeColumn: 'is_active' | 'active';
  hasShowInHeader: boolean;
  imageColumn: 'image_url' | 'cover_image' | 'image' | null;
}

export interface CategoriesConnectionResult {
  status: SupabaseConnectionStatus;
  categories: CategoryItem[];
  rawRows: SupabaseCategoryRecord[];
  schemaHints: CategoriesSchemaHints;
  error: string | null;
  testedAt: string;
}

export interface CategoryMutationInput {
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
}

export function detectCategoriesSchemaHints(
  rows: SupabaseCategoryRecord[],
): CategoriesSchemaHints {
  const sample = rows[0];
  if (!sample) {
    return { activeColumn: 'is_active', hasShowInHeader: false, imageColumn: null };
  }
  const activeColumn: 'is_active' | 'active' =
    'is_active' in sample
      ? 'is_active'
      : 'active' in sample
        ? 'active'
        : 'is_active';
  const hasShowInHeader = 'show_in_header' in sample;
  const imageColumn: CategoriesSchemaHints['imageColumn'] =
    'image_url' in sample
      ? 'image_url'
      : 'cover_image' in sample
        ? 'cover_image'
        : 'image' in sample
          ? 'image'
          : null;
  return { activeColumn, hasShowInHeader, imageColumn };
}

export function mapRowToCategoryItem(row: SupabaseCategoryRecord): CategoryItem {
  const name = typeof row.name === 'string' && row.name.trim() ? row.name.trim() : 'Untitled Category';
  const slug =
    typeof row.slug === 'string' && row.slug.trim()
      ? row.slug.trim()
      : slugify(name) || String(row.id);
  const description = typeof row.description === 'string' ? row.description : '';
  const imageUrl =
    typeof row.image_url === 'string' && row.image_url.trim()
      ? row.image_url.trim()
      : typeof row.cover_image === 'string' && row.cover_image.trim()
        ? row.cover_image.trim()
        : typeof row.image === 'string' && row.image.trim()
          ? row.image.trim()
          : undefined;
  const isActive =
    typeof row.is_active === 'boolean'
      ? row.is_active
      : typeof row.active === 'boolean'
        ? row.active
        : typeof row.status === 'string'
          ? row.status.toLowerCase() === 'active'
          : true;
  const showInHeader =
    typeof row.show_in_header === 'boolean' ? row.show_in_header : isActive;

  return {
    id: String(row.id),
    slug,
    name,
    description,
    showInHeader,
    isActive,
    imageUrl,
  };
}

/**
 * Safe, read-only query against the existing `public.categories` table.
 */
export async function testSupabaseCategoriesRead(): Promise<CategoriesConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      categories: [],
      rawRows: [],
      schemaHints: { activeColumn: 'is_active', hasShowInHeader: false, imageColumn: null },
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
      .order('name', { ascending: true })
      .limit(100);

    if (error) {
      return {
        status: 'error',
        categories: [],
        rawRows: [],
        schemaHints: { activeColumn: 'is_active', hasShowInHeader: false, imageColumn: null },
        error: error.message || 'Failed to load categories from Supabase.',
        testedAt,
      };
    }

    const rawRows = Array.isArray(data) ? (data as SupabaseCategoryRecord[]) : [];
    const schemaHints = detectCategoriesSchemaHints(rawRows);
    const categories = rawRows.map(mapRowToCategoryItem);

    return {
      status: 'connected',
      categories,
      rawRows,
      schemaHints,
      error: null,
      testedAt,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected error while loading Supabase categories.';
    return {
      status: 'error',
      categories: [],
      rawRows: [],
      schemaHints: { activeColumn: 'is_active', hasShowInHeader: false, imageColumn: null },
      error: message,
      testedAt,
    };
  }
}

async function ensureAuthenticatedSession(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) {
    return (
      supabaseConfigError ??
      'Supabase environment variables are not configured.'
    );
  }
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) {
    return 'Your editorial session is not active. Please sign in to manage categories.';
  }
  return null;
}

function buildCategoryPayload(
  input: CategoryMutationInput,
  hints: CategoriesSchemaHints,
): Record<string, unknown> {
  const name = input.name.trim();
  const slug = input.slug?.trim() ? slugify(input.slug) : slugify(name);
  const payload: Record<string, unknown> = {
    name,
    slug,
    description: input.description?.trim() ?? '',
    [hints.activeColumn]: input.isActive,
  };
  if (hints.hasShowInHeader) {
    payload.show_in_header = input.isActive;
  }
  const cleanImage = input.imageUrl?.trim() ?? '';
  if (hints.imageColumn) {
    payload[hints.imageColumn] = cleanImage || null;
  } else if (cleanImage) {
    payload.image_url = cleanImage;
  }
  return payload;
}

export async function createCategoryInSupabase(
  input: CategoryMutationInput,
  hints: CategoriesSchemaHints,
): Promise<{ category: CategoryItem | null; error: string | null }> {
  const authError = await ensureAuthenticatedSession();
  if (authError || !supabase) {
    return { category: null, error: authError ?? 'Supabase client unavailable.' };
  }

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { category: null, error: 'Category name is required.' };
  }

  try {
    const payload = buildCategoryPayload(input, hints);
    const { data, error } = await supabase
      .from('categories')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      return { category: null, error: error.message || 'Unable to create category.' };
    }

    return {
      category: mapRowToCategoryItem(data as SupabaseCategoryRecord),
      error: null,
    };
  } catch (err) {
    return {
      category: null,
      error: err instanceof Error ? err.message : 'Unexpected error while creating category.',
    };
  }
}

export async function updateCategoryInSupabase(
  id: string,
  input: CategoryMutationInput,
  hints: CategoriesSchemaHints,
): Promise<{ category: CategoryItem | null; error: string | null }> {
  const authError = await ensureAuthenticatedSession();
  if (authError || !supabase) {
    return { category: null, error: authError ?? 'Supabase client unavailable.' };
  }

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { category: null, error: 'Category name is required.' };
  }

  try {
    const payload = buildCategoryPayload(input, hints);
    const { data, error } = await supabase
      .from('categories')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { category: null, error: error.message || 'Unable to update category.' };
    }

    return {
      category: mapRowToCategoryItem(data as SupabaseCategoryRecord),
      error: null,
    };
  } catch (err) {
    return {
      category: null,
      error: err instanceof Error ? err.message : 'Unexpected error while updating category.',
    };
  }
}

export async function toggleCategoryActiveInSupabase(
  id: string,
  nextActive: boolean,
  hints: CategoriesSchemaHints,
): Promise<{ category: CategoryItem | null; error: string | null }> {
  const authError = await ensureAuthenticatedSession();
  if (authError || !supabase) {
    return { category: null, error: authError ?? 'Supabase client unavailable.' };
  }

  try {
    const patch: Record<string, unknown> = {
      [hints.activeColumn]: nextActive,
    };
    if (hints.hasShowInHeader) {
      patch.show_in_header = nextActive;
    }

    const { data, error } = await supabase
      .from('categories')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return {
        category: null,
        error: error.message || 'Unable to update category activation status.',
      };
    }

    return {
      category: mapRowToCategoryItem(data as SupabaseCategoryRecord),
      error: null,
    };
  } catch (err) {
    return {
      category: null,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while toggling category status.',
    };
  }
}

export async function deleteCategoryInSupabase(
  id: string,
): Promise<{ error: string | null }> {
  const authError = await ensureAuthenticatedSession();
  if (authError || !supabase) {
    return { error: authError ?? 'Supabase client unavailable.' };
  }

  try {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) {
      return { error: error.message || 'Unable to delete category.' };
    }
    return { error: null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unexpected error while deleting category.',
    };
  }
}

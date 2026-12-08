import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function resolveConfigError(): string | null {
  if (!rawUrl && !rawAnonKey) {
    return 'Missing VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables.';
  }
  if (!rawUrl) {
    return 'Missing VITE_SUPABASE_URL environment variable.';
  }
  if (!isValidHttpUrl(rawUrl)) {
    return 'VITE_SUPABASE_URL must be a valid http(s) URL.';
  }
  if (!rawAnonKey) {
    return 'Missing VITE_SUPABASE_ANON_KEY environment variable.';
  }
  return null;
}

export const supabaseConfigError: string | null = resolveConfigError();
export const isSupabaseConfigured: boolean = supabaseConfigError === null;

/**
 * Reusable browser Supabase client configured exclusively with public
 * Vite environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).
 * Never initialize with a service_role or secret key on the frontend.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ??
        'Supabase client is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    );
  }
  return supabase;
}

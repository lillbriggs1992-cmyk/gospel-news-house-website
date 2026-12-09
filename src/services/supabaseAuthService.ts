import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';

export type StaffRole = 'admin' | 'editor' | 'author';

export interface StaffProfile {
  id: string;
  email?: string | null;
  fullName?: string | null;
  avatarUrl?: string | null;
  authorId?: string | null;
  role: string;
  isActive: boolean;
}

export interface ProfileVerificationResult {
  profile: StaffProfile | null;
  authorized: boolean;
  role: StaffRole | null;
  error: string | null;
}

export function normalizeStaffRole(role: unknown): StaffRole | null {
  if (typeof role !== 'string') return null;
  const normalized = role.trim().toLowerCase();
  if (normalized === 'admin' || normalized === 'editor' || normalized === 'author') {
    return normalized;
  }
  return null;
}

export async function verifyStaffProfile(user: User): Promise<ProfileVerificationResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      profile: null,
      authorized: false,
      role: null,
      error:
        supabaseConfigError ??
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, avatar_url, role, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      return {
        profile: null,
        authorized: false,
        role: null,
        error: `Unable to verify role in profiles table: ${error.message}`,
      };
    }

    if (!data) {
      return {
        profile: null,
        authorized: false,
        role: null,
        error:
          'No matching staff record was found in the profiles table for this account. Contact a super administrator.',
      };
    }

    const row = data as Record<string, unknown>;
    const profileId = String(row.id ?? user.id);
    const rawRole = typeof row.role === 'string' ? row.role : '';
    const staffRole = normalizeStaffRole(rawRole);

    let linkedAuthorId: string | null = null;
    const { data: linkedAuthor } = await supabase
      .from('authors')
      .select('id')
      .eq('profile_id', profileId)
      .limit(1)
      .maybeSingle();
    if (linkedAuthor && typeof (linkedAuthor as Record<string, unknown>).id === 'string') {
      linkedAuthorId = String((linkedAuthor as Record<string, unknown>).id);
    }

    const profile: StaffProfile = {
      id: profileId,
      email: typeof row.email === 'string' ? row.email : user.email ?? null,
      fullName:
        typeof row.full_name === 'string' && row.full_name.trim()
          ? row.full_name.trim()
          : null,
      avatarUrl:
        typeof row.avatar_url === 'string' && row.avatar_url.trim()
          ? row.avatar_url.trim()
          : null,
      authorId: linkedAuthorId,
      role: rawRole || 'unknown',
      isActive: true,
    };

    if (!staffRole) {
      return {
        profile,
        authorized: false,
        role: null,
        error: `Access denied for role "${profile.role}". Only admin, editor, and authorized author accounts may access the editorial dashboard.`,
      };
    }

    return {
      profile,
      authorized: true,
      role: staffRole,
      error: null,
    };
  } catch (err) {
    return {
      profile: null,
      authorized: false,
      role: null,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while verifying your profile role.',
    };
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<{ session: Session | null; user: User | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      session: null,
      user: null,
      error:
        supabaseConfigError ??
        'Supabase environment variables are not configured.',
    };
  }

  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    return {
      session: null,
      user: null,
      error: 'Please enter both your email address and password.',
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error) {
      return {
        session: null,
        user: null,
        error: error.message || 'Sign-in failed. Please check your credentials.',
      };
    }

    return {
      session: data.session,
      user: data.user,
      error: null,
    };
  } catch (err) {
    return {
      session: null,
      user: null,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error during sign-in.',
    };
  }
}

export async function signOutStaffSession(): Promise<{ error: string | null }> {
  if (!supabase) return { error: null };
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: error.message || 'Unable to sign out cleanly.' };
    }
    return { error: null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unexpected error while signing out.',
    };
  }
}

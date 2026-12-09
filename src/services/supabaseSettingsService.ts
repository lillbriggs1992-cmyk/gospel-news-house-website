import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { PublicationSettings } from '../types';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';

export interface SupabaseSettingsRecord {
  id?: string;
  tagline?: string | null;
  site_tagline?: string | null;
  contact_email?: string | null;
  editorial_email?: string | null;
  advertising_email?: string | null;
  instagram_url?: string | null;
  youtube_url?: string | null;
  x_url?: string | null;
  twitter_url?: string | null;
  facebook_url?: string | null;
  [key: string]: unknown;
}

export interface SettingsConnectionResult {
  status: SupabaseConnectionStatus;
  settings: PublicationSettings;
  error: string | null;
  testedAt: string;
}

const DEFAULT_SETTINGS: PublicationSettings = {
  tagline: 'Independent African & International Gospel News Desk',
  contactEmail: 'contact@gospelnewshouse.com',
  editorialEmail: 'editorial@gospelnewshouse.com',
  advertisingEmail: 'ads@gospelnewshouse.com',
  instagramUrl: 'https://instagram.com/gospelnewshouse',
  youtubeUrl: 'https://youtube.com/@gospelnewshouse',
  xUrl: 'https://twitter.com/gospelnewshouse',
  facebookUrl: 'https://facebook.com/gospelnewshouse',
};

function firstString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

export async function testAndFetchSiteSettings(): Promise<SettingsConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      settings: DEFAULT_SETTINGS,
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) {
      return {
        status: 'error',
        settings: DEFAULT_SETTINGS,
        error: error.message || 'Failed to query public.site_settings.',
        testedAt,
      };
    }

    if (!data) {
      return {
        status: 'connected',
        settings: DEFAULT_SETTINGS,
        error: null,
        testedAt,
      };
    }

    const row = data as SupabaseSettingsRecord;
    const settings: PublicationSettings = {
      tagline: firstString(row.tagline, row.site_tagline) || DEFAULT_SETTINGS.tagline,
      contactEmail: firstString(row.contact_email) || DEFAULT_SETTINGS.contactEmail,
      editorialEmail: firstString(row.editorial_email) || DEFAULT_SETTINGS.editorialEmail,
      advertisingEmail: firstString(row.advertising_email) || DEFAULT_SETTINGS.advertisingEmail,
      instagramUrl: firstString(row.instagram_url) || DEFAULT_SETTINGS.instagramUrl,
      youtubeUrl: firstString(row.youtube_url) || DEFAULT_SETTINGS.youtubeUrl,
      xUrl: firstString(row.x_url, row.twitter_url) || DEFAULT_SETTINGS.xUrl,
      facebookUrl: firstString(row.facebook_url) || DEFAULT_SETTINGS.facebookUrl,
    };

    return {
      status: 'connected',
      settings,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      settings: DEFAULT_SETTINGS,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.site_settings.',
      testedAt,
    };
  }
}

export async function updateSiteSettingsInSupabase(
  settings: PublicationSettings,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase client unavailable.' };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session?.user) {
    return { ok: false, error: 'Authentication required to update site settings.' };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized || verification.role !== 'admin') {
    return { ok: false, error: 'Only administrators can update publication site settings.' };
  }

  const payload = {
    tagline: settings.tagline.trim(),
    contact_email: settings.contactEmail.trim().toLowerCase(),
    editorial_email: settings.editorialEmail.trim().toLowerCase(),
    advertising_email: settings.advertisingEmail.trim().toLowerCase(),
    instagram_url: settings.instagramUrl.trim(),
    youtube_url: settings.youtubeUrl.trim(),
    x_url: settings.xUrl.trim(),
    facebook_url: settings.facebookUrl.trim(),
    updated_at: new Date().toISOString(),
  };

  try {
    // Check if a row exists first
    const existing = await supabase.from('site_settings').select('id').limit(1).maybeSingle();
    let error = null;

    if (existing.data && (existing.data as Record<string, unknown>).id) {
      const res = await supabase
        .from('site_settings')
        .update(payload)
        .eq('id', (existing.data as Record<string, unknown>).id);
      error = res.error;
    } else {
      const res = await supabase.from('site_settings').insert([payload]);
      error = res.error;
    }

    if (error) {
      return { ok: false, error: error.message || 'Failed to update site settings in Supabase.' };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error updating site settings.',
    };
  }
}

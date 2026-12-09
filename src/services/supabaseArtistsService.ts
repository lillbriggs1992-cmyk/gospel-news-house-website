import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { ArtistProfile, ArtistRegion } from '../types';
import { slugify } from './contentRepository';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';
import { deleteMediaImageByUrl } from './supabaseStorageService';

export interface SupabaseArtistRecord {
  id: string;
  name?: string | null;
  slug?: string | null;
  country?: string | null;
  city?: string | null;
  region?: string | null;
  genres?: unknown;
  genre?: string | null;
  profile_image?: string | null;
  photo?: string | null;
  image_url?: string | null;
  avatar_url?: string | null;
  cover_image?: string | null;
  banner_image?: string | null;
  short_bio?: string | null;
  biography?: string | null;
  bio?: string | null;
  full_bio?: unknown;
  ministry_or_label?: string | null;
  label?: string | null;
  social_links?: unknown;
  website?: string | null;
  official_website?: string | null;
  instagram?: string | null;
  instagram_url?: string | null;
  facebook?: string | null;
  facebook_url?: string | null;
  youtube?: string | null;
  youtube_url?: string | null;
  tiktok?: string | null;
  tiktok_url?: string | null;
  x?: string | null;
  x_url?: string | null;
  twitter?: string | null;
  twitter_url?: string | null;
  spotify?: string | null;
  spotify_url?: string | null;
  featured_spotlight?: boolean | null;
  is_featured?: boolean | null;
  featured?: boolean | null;
  is_verified?: boolean | null;
  verified?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface ArtistsSchemaHints {
  detectedFromRows: boolean;
  columns: string[];
  cityColumn: 'city' | null;
  regionColumn: 'region' | null;
  genresColumn: 'genres' | 'genre' | null;
  profileImageColumn: 'profile_image' | 'photo' | 'image_url' | 'avatar_url';
  coverImageColumn: 'cover_image' | 'banner_image' | null;
  bioColumn: 'short_bio' | 'biography' | 'bio' | null;
  fullBioColumn: 'full_bio' | null;
  labelColumn: 'ministry_or_label' | 'label' | null;
  socialLinksColumn: 'social_links' | null;
  websiteColumn: 'website' | 'official_website' | null;
  featuredColumn: 'is_featured' | 'featured_spotlight' | 'featured' | null;
  verifiedColumn: 'is_verified' | 'verified' | null;
  updatedAtColumn: 'updated_at' | null;
}

export interface ArtistsConnectionResult {
  status: SupabaseConnectionStatus;
  artists: ArtistProfile[];
  schemaHints: ArtistsSchemaHints;
  schemaWarnings: string[];
  error: string | null;
  testedAt: string;
}

export interface ArtistMutationInput {
  slug?: string;
  name: string;
  country: string;
  city: string;
  region: ArtistRegion;
  genres: string[];
  profileImage: string;
  coverImage?: string;
  shortBio: string;
  fullBio: string[];
  ministryOrLabel: string;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    tiktok?: string;
    x?: string;
    spotify?: string;
    website?: string;
  };
  featuredSpotlight: boolean;
  verified: boolean;
}

export const DEFAULT_ARTIST_PHOTO = '/src/assets/images/artist_portrait_1_1796586509127.jpg';

const DEFAULT_ARTISTS_HINTS: ArtistsSchemaHints = {
  detectedFromRows: false,
  columns: [],
  cityColumn: 'city',
  regionColumn: 'region',
  genresColumn: 'genres',
  profileImageColumn: 'profile_image',
  coverImageColumn: 'cover_image',
  bioColumn: 'short_bio',
  fullBioColumn: 'full_bio',
  labelColumn: 'ministry_or_label',
  socialLinksColumn: 'social_links',
  websiteColumn: 'website',
  featuredColumn: 'is_featured',
  verifiedColumn: 'is_verified',
  updatedAtColumn: 'updated_at',
};

export function sanitizeArtistUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function isValidArtistUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return Boolean(sanitizeArtistUrl(trimmed));
}

function normalizeArtistRegion(raw?: string | null): ArtistRegion {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('south')) return 'Southern Africa';
  if (lower.includes('east')) return 'East Africa';
  if (lower.includes('uk') || lower.includes('europe')) return 'UK & Europe';
  if (lower.includes('north') || lower.includes('america') || lower.includes('usa')) {
    return 'North America';
  }
  return 'West Africa';
}

function parseSocialLinksObject(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return {};
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export function mapRowToArtistProfile(row: SupabaseArtistRecord): ArtistProfile {
  const rawName = (row.name || '').trim() || 'Gospel Artist';
  const rawSlug = (row.slug || '').trim() || slugify(rawName) || row.id;

  let genres: string[] = [];
  if (Array.isArray(row.genres)) {
    genres = row.genres.filter((g): g is string => typeof g === 'string' && Boolean(g.trim()));
  } else if (typeof row.genres === 'string' && row.genres.trim()) {
    genres = row.genres
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  } else if (typeof row.genre === 'string' && row.genre.trim()) {
    genres = row.genre
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (genres.length === 0) genres = ['Gospel'];

  const rawBioText = (row.short_bio || row.biography || row.bio || '').trim();
  const shortBio =
    rawBioText || 'Ministry and gospel music catalogued on Gospel News House.';

  let fullBio: string[] = [];
  if (Array.isArray(row.full_bio)) {
    fullBio = row.full_bio.filter((p): p is string => typeof p === 'string' && Boolean(p.trim()));
  } else if (typeof row.full_bio === 'string' && row.full_bio.trim()) {
    fullBio = row.full_bio
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  } else if (rawBioText) {
    fullBio = rawBioText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }
  if (fullBio.length === 0) fullBio = [shortBio];

  const socialRaw = parseSocialLinksObject(row.social_links);
  const pickLink = (...candidates: unknown[]): string | undefined => {
    for (const candidate of candidates) {
      if (typeof candidate === 'string') {
        const clean = sanitizeArtistUrl(candidate);
        if (clean) return clean;
      }
    }
    return undefined;
  };

  const profileImageUrl = (
    row.profile_image ||
    row.photo ||
    row.image_url ||
    row.avatar_url ||
    ''
  ).trim();

  const coverImageUrl = (row.cover_image || row.banner_image || '').trim();

  return {
    id: row.id,
    slug: rawSlug,
    name: rawName,
    country: (row.country || '').trim() || 'Nigeria',
    city: (row.city || '').trim() || 'Lagos',
    region: normalizeArtistRegion(row.region),
    genres,
    photo: profileImageUrl || DEFAULT_ARTIST_PHOTO,
    coverImage: coverImageUrl || undefined,
    shortBio,
    fullBio,
    ministryOrLabel: (row.ministry_or_label || row.label || '').trim() || 'Independent',
    socialLinks: {
      instagram: pickLink(socialRaw.instagram, row.instagram, row.instagram_url),
      facebook: pickLink(socialRaw.facebook, row.facebook, row.facebook_url),
      youtube: pickLink(socialRaw.youtube, row.youtube, row.youtube_url),
      tiktok: pickLink(socialRaw.tiktok, row.tiktok, row.tiktok_url),
      x: pickLink(socialRaw.x, socialRaw.twitter, row.x, row.x_url, row.twitter, row.twitter_url),
      spotify: pickLink(socialRaw.spotify, row.spotify, row.spotify_url),
      website: pickLink(socialRaw.website, row.website, row.official_website),
    },
    featuredSpotlight: Boolean(row.is_featured ?? row.featured_spotlight ?? row.featured),
    verified: Boolean(row.is_verified ?? row.verified),
  };
}

export function detectArtistsSchemaHints(rows: SupabaseArtistRecord[]): ArtistsSchemaHints {
  if (!rows || rows.length === 0) return { ...DEFAULT_ARTISTS_HINTS };

  const columnSet = new Set<string>();
  for (const row of rows) {
    Object.keys(row).forEach((k) => columnSet.add(k));
  }
  const has = (col: string) => columnSet.has(col);

  return {
    detectedFromRows: true,
    columns: Array.from(columnSet).sort(),
    cityColumn: has('city') ? 'city' : null,
    regionColumn: has('region') ? 'region' : null,
    genresColumn: has('genres') ? 'genres' : has('genre') ? 'genre' : null,
    profileImageColumn: has('profile_image')
      ? 'profile_image'
      : has('photo')
        ? 'photo'
        : has('image_url')
          ? 'image_url'
          : has('avatar_url')
            ? 'avatar_url'
            : 'profile_image',
    coverImageColumn: has('cover_image')
      ? 'cover_image'
      : has('banner_image')
        ? 'banner_image'
        : null,
    bioColumn: has('short_bio')
      ? 'short_bio'
      : has('biography')
        ? 'biography'
        : has('bio')
          ? 'bio'
          : null,
    fullBioColumn: has('full_bio') ? 'full_bio' : null,
    labelColumn: has('ministry_or_label')
      ? 'ministry_or_label'
      : has('label')
        ? 'label'
        : null,
    socialLinksColumn: has('social_links') ? 'social_links' : null,
    websiteColumn: has('website')
      ? 'website'
      : has('official_website')
        ? 'official_website'
        : null,
    featuredColumn: has('is_featured')
      ? 'is_featured'
      : has('featured_spotlight')
        ? 'featured_spotlight'
        : has('featured')
          ? 'featured'
          : null,
    verifiedColumn: has('is_verified')
      ? 'is_verified'
      : has('verified')
        ? 'verified'
        : null,
    updatedAtColumn: has('updated_at') ? 'updated_at' : null,
  };
}

function collectArtistsSchemaWarnings(hints: ArtistsSchemaHints): string[] {
  if (!hints.detectedFromRows) return [];
  const warnings: string[] = [];
  if (hints.profileImageColumn !== 'profile_image') {
    warnings.push(
      `public.artists uses \`${hints.profileImageColumn}\` instead of \`profile_image\`.`,
    );
  }
  if (!hints.coverImageColumn) {
    warnings.push(
      'public.artists is missing a `cover_image` column; cover images will not persist until added.',
    );
  }
  if (!hints.socialLinksColumn) {
    warnings.push(
      'public.artists is missing a `social_links` JSONB column; social media links will not persist until added.',
    );
  }
  if (!hints.verifiedColumn) {
    warnings.push(
      'public.artists is missing `is_verified` / `verified`; verified artist badges cannot persist until added.',
    );
  }
  if (!hints.featuredColumn) {
    warnings.push(
      'public.artists is missing `is_featured` / `featured_spotlight`; featured artist spotlight toggles cannot persist.',
    );
  }
  return warnings;
}

function buildSocialLinksPayload(
  links: ArtistMutationInput['socialLinks'],
): Record<string, string> {
  const payload: Record<string, string> = {};
  const instagram = sanitizeArtistUrl(links.instagram);
  const facebook = sanitizeArtistUrl(links.facebook);
  const youtube = sanitizeArtistUrl(links.youtube);
  const tiktok = sanitizeArtistUrl(links.tiktok);
  const x = sanitizeArtistUrl(links.x);
  const spotify = sanitizeArtistUrl(links.spotify);
  const website = sanitizeArtistUrl(links.website);

  if (instagram) payload.instagram = instagram;
  if (facebook) payload.facebook = facebook;
  if (youtube) payload.youtube = youtube;
  if (tiktok) payload.tiktok = tiktok;
  if (x) payload.x = x;
  if (spotify) payload.spotify = spotify;
  if (website) payload.website = website;

  return payload;
}

function buildArtistPayload(
  input: ArtistMutationInput,
  hints: ArtistsSchemaHints,
): Record<string, unknown> {
  const cleanName = input.name.trim();
  const slug = input.slug?.trim() ? slugify(input.slug) : slugify(cleanName);
  const cleanGenres = input.genres.map((g) => g.trim()).filter(Boolean);
  const genresFinal = cleanGenres.length > 0 ? cleanGenres : ['Gospel'];
  const cleanWebsite = sanitizeArtistUrl(input.socialLinks.website);
  const socialPayload = buildSocialLinksPayload(input.socialLinks);

  const payload: Record<string, unknown> = {
    name: cleanName,
    slug: slug || `artist-${Date.now().toString(36)}`,
    country: input.country.trim() || 'Nigeria',
  };

  if (hints.cityColumn) {
    payload[hints.cityColumn] = input.city.trim() || 'Lagos';
  }
  if (hints.regionColumn) {
    payload[hints.regionColumn] = input.region || 'West Africa';
  }
  if (hints.genresColumn === 'genres') {
    payload.genres = genresFinal;
  } else if (hints.genresColumn === 'genre') {
    payload.genre = genresFinal.join(', ');
  }

  payload[hints.profileImageColumn] = input.profileImage.trim() || DEFAULT_ARTIST_PHOTO;

  if (hints.coverImageColumn) {
    payload[hints.coverImageColumn] = input.coverImage?.trim() || null;
  }
  if (hints.bioColumn) {
    payload[hints.bioColumn] =
      input.shortBio.trim() || `${cleanName} — Gospel artist from ${input.country.trim() || 'Africa'}.`;
  }
  if (hints.fullBioColumn) {
    const paragraphs = input.fullBio.map((p) => p.trim()).filter(Boolean);
    payload[hints.fullBioColumn] =
      paragraphs.length > 0
        ? paragraphs
        : [input.shortBio.trim() || `${cleanName} ministers from ${input.city.trim() || 'Lagos'}, ${input.country.trim() || 'Nigeria'}.`];
  }
  if (hints.labelColumn) {
    payload[hints.labelColumn] = input.ministryOrLabel.trim() || 'Independent Ministry';
  }
  if (hints.socialLinksColumn) {
    payload[hints.socialLinksColumn] = socialPayload;
  }
  if (hints.websiteColumn) {
    payload[hints.websiteColumn] = cleanWebsite ?? null;
  }
  if (hints.featuredColumn) {
    payload[hints.featuredColumn] = input.featuredSpotlight;
  }
  if (hints.verifiedColumn) {
    payload[hints.verifiedColumn] = input.verified;
  }
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  return payload;
}

function parseMissingColumnFromPostgrest(message?: string | null): string | null {
  if (!message) return null;
  const patterns = [
    /Could not find the '([^']+)' column/i,
    /column "([^"]+)" of relation "[^"]+" does not exist/i,
    /column [a-zA-Z0-9_]+\.([a-zA-Z0-9_]+) does not exist/i,
  ];
  for (const re of patterns) {
    const match = message.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}

async function executeArtistWriteWithFallback(
  mode: 'insert' | 'update',
  initialPayload: Record<string, unknown>,
  artistId?: string,
): Promise<{
  row: SupabaseArtistRecord | null;
  error: string | null;
  missingColumns: string[];
}> {
  if (!supabase) {
    return { row: null, error: 'Supabase client unavailable.', missingColumns: [] };
  }

  const payload = { ...initialPayload };
  const missingColumns: string[] = [];

  for (let attempt = 0; attempt < 14; attempt += 1) {
    const query =
      mode === 'insert'
        ? supabase.from('artists').insert([payload]).select('*').single()
        : supabase.from('artists').update(payload).eq('id', artistId!).select('*').single();

    const { data, error } = await query;

    if (!error && data) {
      return {
        row: data as SupabaseArtistRecord,
        error: null,
        missingColumns,
      };
    }

    const missingCol = parseMissingColumnFromPostgrest(error?.message);
    if (missingCol && Object.prototype.hasOwnProperty.call(payload, missingCol)) {
      missingColumns.push(missingCol);
      const removedValue = payload[missingCol];
      delete payload[missingCol];

      // Remap common schema alternatives before omitting permanently
      if (
        missingCol === 'profile_image' &&
        !Object.prototype.hasOwnProperty.call(payload, 'photo')
      ) {
        payload.photo = removedValue;
      } else if (
        missingCol === 'photo' &&
        !Object.prototype.hasOwnProperty.call(payload, 'image_url')
      ) {
        payload.image_url = removedValue;
      } else if (
        missingCol === 'image_url' &&
        !Object.prototype.hasOwnProperty.call(payload, 'avatar_url')
      ) {
        payload.avatar_url = removedValue;
      } else if (
        missingCol === 'cover_image' &&
        !Object.prototype.hasOwnProperty.call(payload, 'banner_image')
      ) {
        payload.banner_image = removedValue;
      } else if (
        missingCol === 'short_bio' &&
        !Object.prototype.hasOwnProperty.call(payload, 'biography')
      ) {
        payload.biography = removedValue;
      } else if (
        missingCol === 'biography' &&
        !Object.prototype.hasOwnProperty.call(payload, 'bio')
      ) {
        payload.bio = removedValue;
      } else if (
        missingCol === 'ministry_or_label' &&
        !Object.prototype.hasOwnProperty.call(payload, 'label')
      ) {
        payload.label = removedValue;
      } else if (
        missingCol === 'genres' &&
        !Object.prototype.hasOwnProperty.call(payload, 'genre')
      ) {
        payload.genre = Array.isArray(removedValue)
          ? removedValue.join(', ')
          : String(removedValue ?? '');
      } else if (
        missingCol === 'is_featured' &&
        !Object.prototype.hasOwnProperty.call(payload, 'featured_spotlight')
      ) {
        payload.featured_spotlight = removedValue;
      } else if (
        missingCol === 'featured_spotlight' &&
        !Object.prototype.hasOwnProperty.call(payload, 'featured')
      ) {
        payload.featured = removedValue;
      } else if (
        missingCol === 'is_verified' &&
        !Object.prototype.hasOwnProperty.call(payload, 'verified')
      ) {
        payload.verified = removedValue;
      }
      continue;
    }

    return {
      row: null,
      error: error?.message || 'Unable to save artist profile in public.artists.',
      missingColumns,
    };
  }

  return {
    row: null,
    error: 'Unable to reconcile public.artists columns.',
    missingColumns,
  };
}

async function verifyEditorOrAdminSession(): Promise<{
  authorized: boolean;
  userId?: string;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      authorized: false,
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
    };
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session?.user) {
    return {
      authorized: false,
      error: 'Authentication required: sign in as an admin or editor to manage artist profiles.',
    };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized) {
    return {
      authorized: false,
      error:
        verification.error ??
        'Your account does not have permission to manage artist profiles.',
    };
  }

  if (verification.role !== 'admin' && verification.role !== 'editor') {
    return {
      authorized: false,
      error:
        'Only administrators and editors can create, edit, feature, verify, or delete artist profiles.',
    };
  }

  return {
    authorized: true,
    userId: sessionData.session.user.id,
  };
}

export async function testAndFetchArtists(): Promise<ArtistsConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      artists: [],
      schemaHints: { ...DEFAULT_ARTISTS_HINTS },
      schemaWarnings: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase.from('artists').select('*').limit(200);

    if (error) {
      return {
        status: 'error',
        artists: [],
        schemaHints: { ...DEFAULT_ARTISTS_HINTS },
        schemaWarnings: [],
        error: error.message || 'Failed to query public.artists.',
        testedAt,
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseArtistRecord[]) : [];
    const schemaHints = detectArtistsSchemaHints(rows);
    const schemaWarnings = collectArtistsSchemaWarnings(schemaHints);
    const artists = rows
      .map(mapRowToArtistProfile)
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      status: 'connected',
      artists,
      schemaHints,
      schemaWarnings,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      artists: [],
      schemaHints: { ...DEFAULT_ARTISTS_HINTS },
      schemaWarnings: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.artists.',
      testedAt,
    };
  }
}

export async function createArtistInSupabase(
  input: ArtistMutationInput,
  hints: ArtistsSchemaHints = DEFAULT_ARTISTS_HINTS,
): Promise<{
  ok: boolean;
  artist?: ArtistProfile;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload = buildArtistPayload(input, hints);
  const { row, error, missingColumns } = await executeArtistWriteWithFallback('insert', payload);

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to insert artist into public.artists.',
    };
  }

  return {
    ok: true,
    artist: mapRowToArtistProfile(row),
    warning:
      missingColumns.length > 0
        ? `Saved artist, though these columns were absent on public.artists: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function updateArtistInSupabase(
  id: string,
  input: ArtistMutationInput,
  hints: ArtistsSchemaHints = DEFAULT_ARTISTS_HINTS,
  previousProfileImageUrl?: string,
  previousCoverImageUrl?: string,
  allArtists: ArtistProfile[] = [],
): Promise<{
  ok: boolean;
  artist?: ArtistProfile;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload = buildArtistPayload(input, hints);
  const { row, error, missingColumns } = await executeArtistWriteWithFallback(
    'update',
    payload,
    id,
  );

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to update artist in public.artists.',
    };
  }

  const updated = mapRowToArtistProfile(row);

  if (
    previousProfileImageUrl &&
    previousProfileImageUrl !== updated.photo &&
    !allArtists.some(
      (a) =>
        a.id !== id &&
        (a.photo === previousProfileImageUrl || a.coverImage === previousProfileImageUrl),
    )
  ) {
    void deleteMediaImageByUrl(previousProfileImageUrl);
  }

  if (
    previousCoverImageUrl &&
    previousCoverImageUrl !== updated.coverImage &&
    !allArtists.some(
      (a) =>
        a.id !== id &&
        (a.coverImage === previousCoverImageUrl || a.photo === previousCoverImageUrl),
    )
  ) {
    void deleteMediaImageByUrl(previousCoverImageUrl);
  }

  return {
    ok: true,
    artist: updated,
    warning:
      missingColumns.length > 0
        ? `Updated artist, though these columns were absent on public.artists: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function toggleArtistFlagsInSupabase(
  id: string,
  patch: { featuredSpotlight?: boolean; verified?: boolean },
  hints: ArtistsSchemaHints = DEFAULT_ARTISTS_HINTS,
): Promise<{
  ok: boolean;
  artist?: ArtistProfile;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload: Record<string, unknown> = {};
  if (typeof patch.featuredSpotlight === 'boolean') {
    payload[hints.featuredColumn || 'is_featured'] = patch.featuredSpotlight;
  }
  if (typeof patch.verified === 'boolean') {
    payload[hints.verifiedColumn || 'is_verified'] = patch.verified;
  }
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  const { row, error, missingColumns } = await executeArtistWriteWithFallback(
    'update',
    payload,
    id,
  );
  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Unable to update artist flags in public.artists.',
    };
  }

  return {
    ok: true,
    artist: mapRowToArtistProfile(row),
    warning:
      missingColumns.length > 0
        ? `Missing column on public.artists: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function deleteArtistInSupabase(
  artist: ArtistProfile,
  allArtists: ArtistProfile[] = [],
): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  try {
    const { error } = await supabase.from('artists').delete().eq('id', artist.id);
    if (error) {
      return {
        ok: false,
        error: error.message || 'Unable to delete artist from public.artists.',
      };
    }

    if (
      artist.photo &&
      !allArtists.some(
        (a) => a.id !== artist.id && (a.photo === artist.photo || a.coverImage === artist.photo),
      )
    ) {
      void deleteMediaImageByUrl(artist.photo);
    }
    if (
      artist.coverImage &&
      !allArtists.some(
        (a) =>
          a.id !== artist.id &&
          (a.coverImage === artist.coverImage || a.photo === artist.coverImage),
      )
    ) {
      void deleteMediaImageByUrl(artist.coverImage);
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while deleting artist profile.',
    };
  }
}

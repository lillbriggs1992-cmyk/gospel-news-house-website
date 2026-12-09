import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import {
  ArtistProfile,
  ArtistRegion,
  MusicRelease,
  ReleaseStatus,
  ReleaseType,
  StreamingPlatformLink,
} from '../types';
import { slugify } from './contentRepository';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';
import { deleteMediaImageByUrl } from './supabaseStorageService';

import {
  DEFAULT_ARTIST_PHOTO,
  mapRowToArtistProfile,
  SupabaseArtistRecord,
} from './supabaseArtistsService';

export type { SupabaseArtistRecord };
export { mapRowToArtistProfile };

export interface SupabaseMusicReleaseRecord {
  id: string;
  title?: string | null;
  slug?: string | null;
  artist_id?: string | null;
  artist_name?: string | null;
  artist?: string | null;
  artist_slug?: string | null;
  release_type?: string | null;
  type?: string | null;
  release_date?: string | null;
  cover_image?: string | null;
  cover_url?: string | null;
  image_url?: string | null;
  banner_image?: string | null;
  banner_url?: string | null;
  genre?: string | null;
  country?: string | null;
  label?: string | null;
  record_label?: string | null;
  summary?: string | null;
  description?: string | null;
  review_verdict?: string | null;
  verdict?: string | null;
  streaming_links?: unknown;
  status?: string | null;
  is_featured?: boolean | null;
  featured?: boolean | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface MusicSchemaHints {
  detectedFromRows: boolean;
  columns: string[];
  artistIdColumn: 'artist_id' | null;
  artistNameColumn: 'artist_name' | 'artist' | null;
  artistSlugColumn: 'artist_slug' | null;
  releaseTypeColumn: 'release_type' | 'type';
  releaseDateColumn: 'release_date' | null;
  coverImageColumn: 'cover_image' | 'cover_url' | 'image_url';
  bannerImageColumn: 'banner_image' | 'banner_url' | null;
  genreColumn: 'genre' | null;
  countryColumn: 'country' | null;
  labelColumn: 'label' | 'record_label' | null;
  summaryColumn: 'summary' | 'description' | null;
  verdictColumn: 'review_verdict' | 'verdict' | null;
  streamingLinksColumn: 'streaming_links' | null;
  statusColumn: 'status' | null;
  featuredColumn: 'is_featured' | 'featured' | null;
  publishedAtColumn: 'published_at' | null;
  updatedAtColumn: 'updated_at' | null;
}

export interface MusicConnectionResult {
  status: SupabaseConnectionStatus;
  releases: MusicRelease[];
  artists: ArtistProfile[];
  schemaHints: MusicSchemaHints;
  schemaWarnings: string[];
  error: string | null;
  testedAt: string;
}

export const ALLOWED_DB_RELEASE_TYPES = [
  'single',
  'album',
  'ep',
  'collaboration',
] as const;

export type DbReleaseType = (typeof ALLOWED_DB_RELEASE_TYPES)[number];

export const RELEASE_TYPE_OPTIONS: {
  value: DbReleaseType;
  label: 'Single' | 'Album' | 'EP' | 'Collaboration';
}[] = [
  { value: 'single', label: 'Single' },
  { value: 'album', label: 'Album' },
  { value: 'ep', label: 'EP' },
  { value: 'collaboration', label: 'Collaboration' },
];

export interface MusicReleaseMutationInput {
  slug?: string;
  title: string;
  artistId?: string;
  artistName: string;
  artistSlug?: string;
  releaseType: DbReleaseType | ReleaseType;
  releaseDate: string;
  coverImage: string;
  bannerImage?: string;
  genre: string;
  country: string;
  label?: string;
  summary: string;
  reviewVerdict?: string;
  streamingLinks: {
    spotify?: string;
    appleMusic?: string;
    youtubeMusic?: string;
    youtube?: string;
    audiomack?: string;
    boomplay?: string;
    other?: StreamingPlatformLink[];
  };
  status: ReleaseStatus;
  featured: boolean;
}

export interface QuickArtistInput {
  name: string;
  slug?: string;
  country: string;
  city?: string;
  region?: ArtistRegion;
  ministryOrLabel?: string;
  genres?: string[];
  shortBio?: string;
  photo?: string;
}

export interface ResolvedStreamingPlatform {
  key: string;
  label: string;
  url: string;
}

const DEFAULT_COVER = '/src/assets/images/album_afrogospel_cover_1796586509280.jpg';

const DEFAULT_MUSIC_HINTS: MusicSchemaHints = {
  detectedFromRows: false,
  columns: [],
  artistIdColumn: 'artist_id',
  artistNameColumn: 'artist_name',
  artistSlugColumn: 'artist_slug',
  releaseTypeColumn: 'release_type',
  releaseDateColumn: 'release_date',
  coverImageColumn: 'cover_image',
  bannerImageColumn: 'banner_image',
  genreColumn: 'genre',
  countryColumn: 'country',
  labelColumn: 'label',
  summaryColumn: 'description',
  verdictColumn: 'review_verdict',
  streamingLinksColumn: 'streaming_links',
  statusColumn: 'status',
  featuredColumn: 'is_featured',
  publishedAtColumn: 'published_at',
  updatedAtColumn: 'updated_at',
};

export function sanitizeStreamingUrl(raw?: string | null): string | undefined {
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

export function isValidStreamingUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return Boolean(sanitizeStreamingUrl(trimmed));
}

export function normalizeDbReleaseType(raw?: unknown): DbReleaseType | null {
  if (typeof raw !== 'string') return null;
  const lower = raw.trim().toLowerCase();
  if (lower === 'single') return 'single';
  if (lower === 'album') return 'album';
  if (lower === 'ep') return 'ep';
  if (lower === 'collaboration') return 'collaboration';
  return null;
}

export function dbReleaseTypeToDisplayLabel(
  dbType: DbReleaseType,
): 'Single' | 'Album' | 'EP' | 'Collaboration' {
  switch (dbType) {
    case 'album':
      return 'Album';
    case 'ep':
      return 'EP';
    case 'collaboration':
      return 'Collaboration';
    case 'single':
    default:
      return 'Single';
  }
}

function normalizeReleaseType(raw?: string | null): ReleaseType {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'album' || lower === 'albums' || lower === 'lp') return 'Album';
  if (lower === 'ep') return 'EP';
  if (lower === 'collaboration' || lower === 'collaborations' || lower === 'collab' || lower === 'featuring') {
    return 'Collaboration';
  }
  if (lower === 'music video' || lower === 'video') return 'Music Video';
  if (lower === 'music review' || lower === 'review') return 'Music Review';
  return 'Single';
}

function normalizeReleaseStatus(raw?: string | null): ReleaseStatus {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'draft') return 'draft';
  return 'published';
}

function parseStreamingLinks(raw: unknown): MusicRelease['streamingLinks'] {
  if (!raw || typeof raw !== 'object') {
    return {};
  }

  let parsedObj: Record<string, unknown> | null = null;
  if (typeof raw === 'string') {
    try {
      const candidate = JSON.parse(raw);
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsedObj = candidate as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  } else if (!Array.isArray(raw)) {
    parsedObj = raw as Record<string, unknown>;
  }

  if (!parsedObj) return {};

  const pickUrl = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      const val = parsedObj?.[key];
      if (typeof val === 'string') {
        const clean = sanitizeStreamingUrl(val);
        if (clean) return clean;
      }
    }
    return undefined;
  };

  const otherList: StreamingPlatformLink[] = [];
  const rawOther = parsedObj.other ?? parsedObj.custom;
  if (Array.isArray(rawOther)) {
    for (const item of rawOther) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const url = sanitizeStreamingUrl(typeof rec.url === 'string' ? rec.url : undefined);
        const label = typeof rec.label === 'string' && rec.label.trim() ? rec.label.trim() : 'Stream';
        if (url) {
          otherList.push({ label, url });
        }
      }
    }
  } else if (typeof rawOther === 'string') {
    const clean = sanitizeStreamingUrl(rawOther);
    if (clean) otherList.push({ label: 'More Platforms', url: clean });
  } else if (rawOther && typeof rawOther === 'object') {
    for (const [labelKey, val] of Object.entries(rawOther as Record<string, unknown>)) {
      if (typeof val === 'string') {
        const clean = sanitizeStreamingUrl(val);
        if (clean) otherList.push({ label: labelKey.trim() || 'Stream', url: clean });
      }
    }
  }

  const knownKeys = new Set([
    'spotify',
    'applemusic',
    'apple_music',
    'youtubemusic',
    'youtube_music',
    'youtube',
    'audiomack',
    'boomplay',
    'other',
    'custom',
  ]);
  for (const [key, val] of Object.entries(parsedObj)) {
    if (!knownKeys.has(key.toLowerCase()) && typeof val === 'string') {
      const clean = sanitizeStreamingUrl(val);
      if (clean) {
        otherList.push({ label: key.trim() || 'Stream', url: clean });
      }
    }
  }

  return {
    spotify: pickUrl('spotify'),
    appleMusic: pickUrl('appleMusic', 'apple_music'),
    youtubeMusic: pickUrl('youtubeMusic', 'youtube_music'),
    youtube: pickUrl('youtube'),
    audiomack: pickUrl('audiomack'),
    boomplay: pickUrl('boomplay'),
    other: otherList.length > 0 ? otherList : undefined,
  };
}

export function extractValidStreamingPlatforms(release: MusicRelease): ResolvedStreamingPlatform[] {
  const links = release.streamingLinks || {};
  const list: ResolvedStreamingPlatform[] = [];

  const standardPlatforms: { key: string; label: string; value?: string }[] = [
    { key: 'spotify', label: 'Spotify', value: links.spotify },
    { key: 'appleMusic', label: 'Apple Music', value: links.appleMusic },
    { key: 'youtubeMusic', label: 'YouTube Music', value: links.youtubeMusic },
    { key: 'youtube', label: 'YouTube', value: links.youtube },
    { key: 'audiomack', label: 'Audiomack', value: links.audiomack },
    { key: 'boomplay', label: 'Boomplay', value: links.boomplay },
  ];

  for (const entry of standardPlatforms) {
    const valid = sanitizeStreamingUrl(entry.value);
    if (valid) {
      list.push({ key: entry.key, label: entry.label, url: valid });
    }
  }

  if (Array.isArray(links.other)) {
    links.other.forEach((item, index) => {
      const valid = sanitizeStreamingUrl(item?.url);
      if (valid) {
        list.push({
          key: `other-${index}`,
          label: item.label?.trim() || 'Stream',
          url: valid,
        });
      }
    });
  }

  return list;
}

function buildStreamingLinksPayload(
  input: MusicReleaseMutationInput['streamingLinks'],
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  const spotify = sanitizeStreamingUrl(input.spotify);
  const appleMusic = sanitizeStreamingUrl(input.appleMusic);
  const youtubeMusic = sanitizeStreamingUrl(input.youtubeMusic);
  const youtube = sanitizeStreamingUrl(input.youtube);
  const audiomack = sanitizeStreamingUrl(input.audiomack);
  const boomplay = sanitizeStreamingUrl(input.boomplay);

  if (spotify) payload.spotify = spotify;
  if (appleMusic) payload.appleMusic = appleMusic;
  if (youtubeMusic) payload.youtubeMusic = youtubeMusic;
  if (youtube) payload.youtube = youtube;
  if (audiomack) payload.audiomack = audiomack;
  if (boomplay) payload.boomplay = boomplay;

  if (Array.isArray(input.other)) {
    const cleanOther = input.other
      .map((item) => ({
        label: (item.label || '').trim() || 'Stream',
        url: sanitizeStreamingUrl(item.url),
      }))
      .filter((item): item is { label: string; url: string } => Boolean(item.url));
    if (cleanOther.length > 0) {
      payload.other = cleanOther;
    }
  }

  return payload;
}

export function detectMusicSchemaHints(rows: SupabaseMusicReleaseRecord[]): MusicSchemaHints {
  if (!rows || rows.length === 0) return { ...DEFAULT_MUSIC_HINTS };

  const columnSet = new Set<string>();
  for (const row of rows) {
    Object.keys(row).forEach((k) => columnSet.add(k));
  }
  const has = (col: string) => columnSet.has(col);

  return {
    detectedFromRows: true,
    columns: Array.from(columnSet).sort(),
    artistIdColumn: has('artist_id') ? 'artist_id' : null,
    artistNameColumn: has('artist_name') ? 'artist_name' : has('artist') ? 'artist' : null,
    artistSlugColumn: has('artist_slug') ? 'artist_slug' : null,
    releaseTypeColumn: has('release_type') ? 'release_type' : has('type') ? 'type' : 'release_type',
    releaseDateColumn: has('release_date') ? 'release_date' : null,
    coverImageColumn: has('cover_image')
      ? 'cover_image'
      : has('cover_url')
        ? 'cover_url'
        : has('image_url')
          ? 'image_url'
          : 'cover_image',
    bannerImageColumn: has('banner_image')
      ? 'banner_image'
      : has('banner_url')
        ? 'banner_url'
        : null,
    genreColumn: has('genre') ? 'genre' : null,
    countryColumn: has('country') ? 'country' : null,
    labelColumn: has('label') ? 'label' : has('record_label') ? 'record_label' : null,
    summaryColumn: has('summary')
      ? 'summary'
      : has('description')
        ? 'description'
        : null,
    verdictColumn: has('review_verdict')
      ? 'review_verdict'
      : has('verdict')
        ? 'verdict'
        : null,
    streamingLinksColumn: has('streaming_links') ? 'streaming_links' : null,
    statusColumn: has('status') ? 'status' : null,
    featuredColumn: has('is_featured')
      ? 'is_featured'
      : has('featured')
        ? 'featured'
        : null,
    publishedAtColumn: has('published_at') ? 'published_at' : null,
    updatedAtColumn: has('updated_at') ? 'updated_at' : null,
  };
}

function collectMusicSchemaWarnings(hints: MusicSchemaHints): string[] {
  if (!hints.detectedFromRows) return [];
  const warnings: string[] = [];
  if (!hints.streamingLinksColumn) {
    warnings.push(
      'public.music_releases is missing a `streaming_links` JSONB column; platform links will not persist until added.',
    );
  }
  if (!hints.statusColumn) {
    warnings.push(
      'public.music_releases is missing a `status` column; all fetched releases default to Published.',
    );
  }
  if (!hints.featuredColumn) {
    warnings.push(
      'public.music_releases is missing `is_featured` / `featured`; featured release toggles cannot persist.',
    );
  }
  return warnings;
}

export function mapRowToMusicRelease(
  row: SupabaseMusicReleaseRecord,
  artistLookup: ArtistProfile[] = [],
): MusicRelease {
  const title = (row.title || '').trim() || 'Untitled Release';
  const slug = (row.slug || '').trim() || slugify(title) || row.id;

  const matchedArtist =
    (row.artist_id ? artistLookup.find((a) => a.id === row.artist_id) : undefined) ||
    (row.artist_slug ? artistLookup.find((a) => a.slug === row.artist_slug) : undefined) ||
    (row.artist_name
      ? artistLookup.find(
          (a) => a.name.toLowerCase() === (row.artist_name || '').trim().toLowerCase(),
        )
      : undefined);

  const artistName =
    (row.artist_name || row.artist || matchedArtist?.name || '').trim() || 'Gospel Artist';
  const artistSlug =
    (row.artist_slug || matchedArtist?.slug || '').trim() ||
    (artistName ? slugify(artistName) : undefined);

  const releaseDate =
    (row.release_date || row.published_at || row.created_at || '').slice(0, 10) ||
    new Date().toISOString().slice(0, 10);

  const coverImage =
    (row.cover_image || row.cover_url || row.image_url || '').trim() || DEFAULT_COVER;

  const bannerImage = (row.banner_image || row.banner_url || '').trim() || undefined;
  const releaseType = normalizeReleaseType(row.release_type || row.type);
  const genre = (row.genre || matchedArtist?.genres[0] || '').trim() || 'Gospel';
  const country = (row.country || matchedArtist?.country || '').trim() || 'Nigeria';
  const label = (row.label || row.record_label || matchedArtist?.ministryOrLabel || '').trim() || 'Independent';
  const summary =
    (row.summary || row.description || '').trim() || `${releaseType} by ${artistName}.`;

  return {
    id: row.id,
    slug,
    title,
    artistId: row.artist_id || matchedArtist?.id || undefined,
    artistName,
    artistSlug,
    releaseType,
    releaseDate,
    coverImage,
    bannerImage,
    genre,
    country,
    label,
    summary,
    reviewVerdict: (row.review_verdict || row.verdict || '').trim() || undefined,
    streamingLinks: parseStreamingLinks(row.streaming_links),
    status: normalizeReleaseStatus(row.status),
    featured: Boolean(row.is_featured ?? row.featured),
    publishedAt: row.published_at || row.created_at || undefined,
    createdAt: row.created_at || undefined,
  };
}

function buildMusicReleasePayload(
  input: MusicReleaseMutationInput,
  hints: MusicSchemaHints,
  validatedReleaseType: DbReleaseType,
): Record<string, unknown> {
  const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.title);
  const payload: Record<string, unknown> = {
    title: input.title.trim(),
    slug: slug || `release-${Date.now().toString(36)}`,
  };

  if (hints.artistIdColumn && input.artistId) {
    payload[hints.artistIdColumn] = input.artistId;
  }
  if (hints.artistNameColumn) {
    payload[hints.artistNameColumn] = input.artistName.trim();
  }
  if (hints.artistSlugColumn && input.artistSlug) {
    payload[hints.artistSlugColumn] = slugify(input.artistSlug);
  }
  payload[hints.releaseTypeColumn] = validatedReleaseType;
  if (hints.releaseDateColumn) {
    payload[hints.releaseDateColumn] = input.releaseDate;
  }
  payload[hints.coverImageColumn] = input.coverImage.trim() || DEFAULT_COVER;
  if (hints.bannerImageColumn) {
    payload[hints.bannerImageColumn] = input.bannerImage?.trim() || null;
  }
  if (hints.genreColumn) {
    payload[hints.genreColumn] = input.genre.trim() || 'Gospel';
  }
  if (hints.countryColumn) {
    payload[hints.countryColumn] = input.country.trim() || 'Nigeria';
  }
  if (hints.labelColumn) {
    payload[hints.labelColumn] = input.label?.trim() || 'Independent';
  }
  if (hints.summaryColumn) {
    const displayLabel = dbReleaseTypeToDisplayLabel(validatedReleaseType);
    payload[hints.summaryColumn] =
      input.summary.trim() || `${displayLabel} by ${input.artistName.trim()}.`;
  }
  if (hints.verdictColumn) {
    payload[hints.verdictColumn] = input.reviewVerdict?.trim() || null;
  }
  if (hints.streamingLinksColumn) {
    payload[hints.streamingLinksColumn] = buildStreamingLinksPayload(input.streamingLinks);
  }
  if (hints.statusColumn) {
    payload[hints.statusColumn] = input.status;
  }
  if (hints.featuredColumn) {
    payload[hints.featuredColumn] = input.featured;
  }
  if (hints.publishedAtColumn) {
    payload[hints.publishedAtColumn] =
      input.status === 'published' ? new Date().toISOString() : null;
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

async function executeMusicWriteWithFallback(
  mode: 'insert' | 'update',
  initialPayload: Record<string, unknown>,
  releaseId?: string,
): Promise<{
  row: SupabaseMusicReleaseRecord | null;
  error: string | null;
  missingColumns: string[];
}> {
  if (!supabase) {
    return { row: null, error: 'Supabase client unavailable.', missingColumns: [] };
  }

  const payload = { ...initialPayload };
  const missingColumns: string[] = [];

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const query =
      mode === 'insert'
        ? supabase.from('music_releases').insert([payload]).select('*').single()
        : supabase.from('music_releases').update(payload).eq('id', releaseId!).select('*').single();

    const { data, error } = await query;

    if (!error && data) {
      return {
        row: data as SupabaseMusicReleaseRecord,
        error: null,
        missingColumns,
      };
    }

    const missingCol = parseMissingColumnFromPostgrest(error?.message);
    if (missingCol && Object.prototype.hasOwnProperty.call(payload, missingCol)) {
      missingColumns.push(missingCol);
      const removedValue = payload[missingCol];
      delete payload[missingCol];

      // Remap common schema alternatives before stripping permanently
      if (missingCol === 'description' && !Object.prototype.hasOwnProperty.call(payload, 'summary')) {
        payload.summary = removedValue;
      } else if (
        missingCol === 'summary' &&
        !Object.prototype.hasOwnProperty.call(payload, 'description')
      ) {
        payload.description = removedValue;
      } else if (
        missingCol === 'is_featured' &&
        !Object.prototype.hasOwnProperty.call(payload, 'featured')
      ) {
        payload.featured = removedValue;
      } else if (
        missingCol === 'featured' &&
        !Object.prototype.hasOwnProperty.call(payload, 'is_featured')
      ) {
        payload.is_featured = removedValue;
      } else if (
        missingCol === 'artist_name' &&
        !Object.prototype.hasOwnProperty.call(payload, 'artist')
      ) {
        payload.artist = removedValue;
      } else if (
        missingCol === 'release_type' &&
        !Object.prototype.hasOwnProperty.call(payload, 'type')
      ) {
        payload.type = removedValue;
      } else if (
        missingCol === 'cover_image' &&
        !Object.prototype.hasOwnProperty.call(payload, 'image_url')
      ) {
        payload.image_url = removedValue;
      }
      continue;
    }

    return {
      row: null,
      error: error?.message || 'Unable to save music release in Supabase.',
      missingColumns,
    };
  }

  return {
    row: null,
    error: 'Unable to reconcile public.music_releases columns.',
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
      error: 'Authentication required: sign in as an admin or editor to manage music releases.',
    };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized) {
    return {
      authorized: false,
      error:
        verification.error ??
        'Your account does not have permission to manage music releases.',
    };
  }

  if (verification.role !== 'admin' && verification.role !== 'editor') {
    return {
      authorized: false,
      error:
        'Only administrators and editors can create, edit, publish, feature, or delete music releases.',
    };
  }

  return {
    authorized: true,
    userId: sessionData.session.user.id,
  };
}

export async function testAndFetchMusicReleases(): Promise<MusicConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      releases: [],
      artists: [],
      schemaHints: { ...DEFAULT_MUSIC_HINTS },
      schemaWarnings: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const [artistsRes, releasesRes] = await Promise.all([
      supabase.from('artists').select('*').limit(200),
      supabase.from('music_releases').select('*').limit(200),
    ]);

    if (releasesRes.error) {
      return {
        status: 'error',
        releases: [],
        artists: [],
        schemaHints: { ...DEFAULT_MUSIC_HINTS },
        schemaWarnings: [],
        error: releasesRes.error.message || 'Failed to query public.music_releases.',
        testedAt,
      };
    }

    const artistsRows = Array.isArray(artistsRes.data)
      ? (artistsRes.data as SupabaseArtistRecord[])
      : [];
    const artists = artistsRows
      .map(mapRowToArtistProfile)
      .sort((a, b) => a.name.localeCompare(b.name));

    const releasesRows = Array.isArray(releasesRes.data)
      ? (releasesRes.data as SupabaseMusicReleaseRecord[])
      : [];

    const schemaHints = detectMusicSchemaHints(releasesRows);
    const schemaWarnings = collectMusicSchemaWarnings(schemaHints);
    if (artistsRes.error) {
      schemaWarnings.push(`Artists lookup warning: ${artistsRes.error.message}`);
    }

    const releases = releasesRows
      .map((row) => mapRowToMusicRelease(row, artists))
      .sort((a, b) => {
        const aTime = new Date(a.releaseDate).getTime() || 0;
        const bTime = new Date(b.releaseDate).getTime() || 0;
        return bTime - aTime;
      });

    return {
      status: 'connected',
      releases,
      artists,
      schemaHints,
      schemaWarnings,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      releases: [],
      artists: [],
      schemaHints: { ...DEFAULT_MUSIC_HINTS },
      schemaWarnings: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.music_releases.',
      testedAt,
    };
  }
}

export async function createReleaseInSupabase(
  input: MusicReleaseMutationInput,
  hints: MusicSchemaHints,
  artists: ArtistProfile[],
): Promise<{
  ok: boolean;
  release?: MusicRelease;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const validatedReleaseType = normalizeDbReleaseType(input.releaseType);
  if (!validatedReleaseType) {
    return {
      ok: false,
      error: `Invalid release type "${String(input.releaseType ?? '')}". Allowed values are: ${ALLOWED_DB_RELEASE_TYPES.join(', ')}.`,
    };
  }

  const payload = buildMusicReleasePayload(input, hints, validatedReleaseType);
  const { row, error, missingColumns } = await executeMusicWriteWithFallback(
    'insert',
    payload,
  );

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to insert music release into public.music_releases.',
    };
  }

  return {
    ok: true,
    release: mapRowToMusicRelease(row, artists),
    warning:
      missingColumns.length > 0
        ? `Saved release, though these columns do not exist on public.music_releases: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function updateReleaseInSupabase(
  id: string,
  input: MusicReleaseMutationInput,
  hints: MusicSchemaHints,
  artists: ArtistProfile[],
  previousCoverUrl?: string,
  allReleases: MusicRelease[] = [],
): Promise<{
  ok: boolean;
  release?: MusicRelease;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const validatedReleaseType = normalizeDbReleaseType(input.releaseType);
  if (!validatedReleaseType) {
    return {
      ok: false,
      error: `Invalid release type "${String(input.releaseType ?? '')}". Allowed values are: ${ALLOWED_DB_RELEASE_TYPES.join(', ')}.`,
    };
  }

  const payload = buildMusicReleasePayload(input, hints, validatedReleaseType);
  const { row, error, missingColumns } = await executeMusicWriteWithFallback(
    'update',
    payload,
    id,
  );

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to update music release in public.music_releases.',
    };
  }

  const updated = mapRowToMusicRelease(row, artists);

  // Best-effort cleanup of replaced cover art only if no other release uses it
  if (
    previousCoverUrl &&
    previousCoverUrl !== updated.coverImage &&
    !allReleases.some((r) => r.id !== id && r.coverImage === previousCoverUrl)
  ) {
    void deleteMediaImageByUrl(previousCoverUrl);
  }

  return {
    ok: true,
    release: updated,
    warning:
      missingColumns.length > 0
        ? `Updated release, though these columns do not exist on public.music_releases: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function toggleReleaseFlagsInSupabase(
  id: string,
  patch: { status?: ReleaseStatus; featured?: boolean },
  hints: MusicSchemaHints,
  artists: ArtistProfile[],
): Promise<{ ok: boolean; release?: MusicRelease; error?: string }> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload: Record<string, unknown> = {};
  if (typeof patch.status === 'string') {
    payload[hints.statusColumn || 'status'] = patch.status;
    if (patch.status === 'published' && hints.publishedAtColumn) {
      payload[hints.publishedAtColumn] = new Date().toISOString();
    }
  }
  if (typeof patch.featured === 'boolean') {
    payload[hints.featuredColumn || 'is_featured'] = patch.featured;
  }
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  const { row, error } = await executeMusicWriteWithFallback('update', payload, id);
  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Unable to update release publication or featured status.',
    };
  }

  return {
    ok: true,
    release: mapRowToMusicRelease(row, artists),
  };
}

export async function deleteReleaseInSupabase(
  release: MusicRelease,
  allReleases: MusicRelease[] = [],
): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  try {
    const { error } = await supabase.from('music_releases').delete().eq('id', release.id);
    if (error) {
      return {
        ok: false,
        error: error.message || 'Unable to delete music release from public.music_releases.',
      };
    }

    const stillUsedCover = allReleases.some(
      (r) => r.id !== release.id && r.coverImage === release.coverImage,
    );
    if (release.coverImage && !stillUsedCover) {
      void deleteMediaImageByUrl(release.coverImage);
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while deleting music release.',
    };
  }
}

export async function quickCreateArtistInSupabase(
  input: QuickArtistInput,
): Promise<{ ok: boolean; artist?: ArtistProfile; error?: string }> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const cleanName = input.name.trim();
  if (!cleanName) {
    return { ok: false, error: 'Artist name is required.' };
  }

  const slug = input.slug?.trim() ? slugify(input.slug) : slugify(cleanName);
  const payload: Record<string, unknown> = {
    name: cleanName,
    slug: slug || `artist-${Date.now().toString(36)}`,
    country: input.country.trim() || 'Nigeria',
    city: input.city?.trim() || 'Lagos',
    region: input.region || 'West Africa',
    ministry_or_label: input.ministryOrLabel?.trim() || 'Independent',
    short_bio:
      input.shortBio?.trim() ||
      `${cleanName} is a gospel recording minister featured on Gospel News House.`,
    profile_image: input.photo?.trim() || DEFAULT_ARTIST_PHOTO,
  };

  if (input.genres && input.genres.length > 0) {
    payload.genres = input.genres;
  }

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const { data, error } = await supabase
      .from('artists')
      .insert([payload])
      .select('*')
      .single();

    if (!error && data) {
      return {
        ok: true,
        artist: mapRowToArtistProfile(data as SupabaseArtistRecord),
      };
    }

    const missingCol = parseMissingColumnFromPostgrest(error?.message);
    if (missingCol && Object.prototype.hasOwnProperty.call(payload, missingCol)) {
      const removedValue = payload[missingCol];
      delete payload[missingCol];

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
      } else if (missingCol === 'genres' && !Object.prototype.hasOwnProperty.call(payload, 'genre')) {
        payload.genre = Array.isArray(removedValue) ? removedValue.join(', ') : String(removedValue);
      }
      continue;
    }

    return {
      ok: false,
      error: error?.message || 'Unable to create new artist in public.artists.',
    };
  }

  return {
    ok: false,
    error: 'Unable to reconcile public.artists columns when creating artist.',
  };
}

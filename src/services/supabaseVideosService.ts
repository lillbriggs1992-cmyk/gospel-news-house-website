import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { VideoEntry, VideoPlatform, VideoStatus } from '../types';
import { slugify } from './contentRepository';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';
import { deleteMediaImageByUrl } from './supabaseStorageService';

export const DEFAULT_VIDEO_THUMBNAIL =
  '/src/assets/images/hero_gospel_worship_1796586508979.jpg';

export const VIDEO_TYPE_OPTIONS = [
  'Music Video',
  'Live Performance',
  'Interview',
  'Behind the Scenes',
  'Event Highlight',
  'Documentary',
  'Ministration',
] as const;

export const VIDEO_CATEGORY_OPTIONS = [
  'Music Video',
  'Live Performance',
  'Interview',
  'Behind the Scenes',
  'Event Highlight',
  'Gospel Music',
  'Ministries',
  'Events',
] as const;

export interface SupabaseVideoRecord {
  id: string;
  title?: string | null;
  slug?: string | null;
  description?: string | null;
  summary?: string | null;
  caption?: string | null;
  video_url?: string | null;
  youtube_url?: string | null;
  url?: string | null;
  embed_url?: string | null;
  video_type?: string | null;
  type?: string | null;
  platform?: string | null;
  category?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  category_id?: string | null;
  artist_id?: string | null;
  artist_name?: string | null;
  artist_or_subject?: string | null;
  artist?: string | null;
  artist_slug?: string | null;
  published_at?: string | null;
  publication_date?: string | null;
  release_date?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  duration?: string | null;
  thumbnail_url?: string | null;
  thumbnail?: string | null;
  image_url?: string | null;
  cover_image?: string | null;
  status?: string | null;
  is_featured?: boolean | null;
  featured?: boolean | null;
  featured_spotlight?: boolean | null;
  [key: string]: unknown;
}

export interface VideosSchemaHints {
  detectedFromRows: boolean;
  columns: string[];
  slugColumn: 'slug' | null;
  descriptionColumn: 'description' | 'summary' | 'caption' | null;
  videoUrlColumn: 'video_url' | 'youtube_url' | 'url' | 'embed_url';
  videoTypeColumn: 'video_type' | 'type' | null;
  platformColumn: 'platform' | null;
  categoryColumn: 'category' | 'category_name' | null;
  categoryIdColumn: 'category_id' | null;
  categorySlugColumn: 'category_slug' | null;
  artistIdColumn: 'artist_id' | null;
  artistNameColumn: 'artist_name' | 'artist_or_subject' | 'artist' | null;
  artistSlugColumn: 'artist_slug' | null;
  publishedAtColumn: 'published_at' | 'publication_date' | 'release_date' | null;
  durationColumn: 'duration' | null;
  thumbnailUrlColumn: 'thumbnail_url' | 'thumbnail' | 'image_url' | 'cover_image';
  statusColumn: 'status' | null;
  featuredColumn: 'is_featured' | 'featured' | 'featured_spotlight' | null;
  updatedAtColumn: 'updated_at' | null;
}

export interface VideosConnectionResult {
  status: SupabaseConnectionStatus;
  videos: VideoEntry[];
  schemaHints: VideosSchemaHints;
  schemaWarnings: string[];
  error: string | null;
  testedAt: string;
}

export interface VideoMutationInput {
  slug?: string;
  title: string;
  description: string;
  videoUrl: string;
  videoType: string;
  category: string;
  categoryId?: string;
  categorySlug?: string;
  artistId?: string;
  artistSlug?: string;
  artistOrSubject: string;
  publishedAt: string;
  duration: string;
  thumbnailUrl: string;
  status: VideoStatus;
  featured: boolean;
}

const DEFAULT_VIDEOS_HINTS: VideosSchemaHints = {
  detectedFromRows: false,
  columns: [],
  slugColumn: 'slug',
  descriptionColumn: 'description',
  videoUrlColumn: 'video_url',
  videoTypeColumn: 'video_type',
  platformColumn: 'platform',
  categoryColumn: 'category',
  categoryIdColumn: 'category_id',
  categorySlugColumn: 'category_slug',
  artistIdColumn: 'artist_id',
  artistNameColumn: 'artist_name',
  artistSlugColumn: 'artist_slug',
  publishedAtColumn: 'published_at',
  durationColumn: 'duration',
  thumbnailUrlColumn: 'thumbnail_url',
  statusColumn: 'status',
  featuredColumn: 'is_featured',
  updatedAtColumn: 'updated_at',
};

function firstString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

export function sanitizeExternalVideoUrl(raw?: string | null): string | undefined {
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

export function extractSafeYouTubeId(raw?: string | null): string | null {
  const cleanUrl = sanitizeExternalVideoUrl(raw);
  if (!cleanUrl) return null;

  try {
    const parsed = new URL(cleanUrl);
    const host = parsed.hostname.toLowerCase();
    const isYouTubeHost =
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'www.youtube-nocookie.com' ||
      host === 'youtube-nocookie.com';

    let candidateId: string | null = null;
    if (host === 'youtu.be') {
      candidateId = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
    } else if (isYouTubeHost) {
      if (parsed.pathname === '/watch') {
        candidateId = parsed.searchParams.get('v');
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (
          parts.length >= 2 &&
          (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')
        ) {
          candidateId = parts[1];
        }
      }
    }

    if (candidateId && /^[a-zA-Z0-9_-]{11}$/.test(candidateId)) {
      return candidateId;
    }
    return null;
  } catch {
    return null;
  }
}

export function extractSafeVimeoId(raw?: string | null): string | null {
  const cleanUrl = sanitizeExternalVideoUrl(raw);
  if (!cleanUrl) return null;

  try {
    const parsed = new URL(cleanUrl);
    const host = parsed.hostname.toLowerCase();
    const isVimeoHost =
      host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com';
    if (!isVimeoHost) return null;

    const parts = parsed.pathname.split('/').filter(Boolean);
    // Support /123456789, /video/123456789, /channels/<name>/123456789
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      if (/^\d{5,15}$/.test(parts[i])) {
        return parts[i];
      }
    }
    return null;
  } catch {
    return null;
  }
}

export interface ParsedVideoEmbed {
  valid: boolean;
  platform: VideoPlatform;
  safeUrl: string | null;
  embedUrl: string | null;
  youtubeId: string | null;
  vimeoId: string | null;
  youtubeThumbnailUrl: string | null;
  hostLabel: string | null;
}

export function parseSafeVideoEmbed(raw?: string | null): ParsedVideoEmbed {
  const safeUrl = sanitizeExternalVideoUrl(raw);
  if (!safeUrl) {
    return {
      valid: false,
      platform: 'external',
      safeUrl: null,
      embedUrl: null,
      youtubeId: null,
      vimeoId: null,
      youtubeThumbnailUrl: null,
      hostLabel: null,
    };
  }

  const youtubeId = extractSafeYouTubeId(safeUrl);
  if (youtubeId) {
    return {
      valid: true,
      platform: 'youtube',
      safeUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`,
      youtubeId,
      vimeoId: null,
      youtubeThumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
      hostLabel: 'YouTube',
    };
  }

  const vimeoId = extractSafeVimeoId(safeUrl);
  if (vimeoId) {
    return {
      valid: true,
      platform: 'vimeo',
      safeUrl,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?dnt=1&title=0&byline=0&portrait=0`,
      youtubeId: null,
      vimeoId,
      youtubeThumbnailUrl: null,
      hostLabel: 'Vimeo',
    };
  }

  let hostLabel: string | null = null;
  try {
    hostLabel = new URL(safeUrl).hostname.replace(/^www\./, '');
  } catch {
    hostLabel = null;
  }

  return {
    valid: true,
    platform: 'external',
    safeUrl,
    embedUrl: null,
    youtubeId: null,
    vimeoId: null,
    youtubeThumbnailUrl: null,
    hostLabel,
  };
}

export function getYouTubeThumbnailFromUrl(raw?: string | null): string | null {
  const youtubeId = extractSafeYouTubeId(raw);
  return youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null;
}

export function isValidVideoUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return parseSafeVideoEmbed(trimmed).valid;
}

function normalizeVideoStatus(raw: unknown): VideoStatus {
  if (typeof raw !== 'string') return 'published';
  return raw.trim().toLowerCase() === 'draft' ? 'draft' : 'published';
}

export function mapRowToVideoEntry(row: SupabaseVideoRecord): VideoEntry {
  const title = firstString(row.title) || 'Untitled Gospel Video';
  const slug = firstString(row.slug) || slugify(title) || row.id;
  const rawVideoUrl =
    firstString(row.video_url, row.youtube_url, row.url, row.embed_url) || '';
  const parsed = parseSafeVideoEmbed(rawVideoUrl);

  const rawCategory =
    firstString(row.category, row.category_name, row.video_type, row.type) || 'Music Video';
  const rawVideoType = firstString(row.video_type, row.type) || rawCategory;

  const thumbnailCandidate = firstString(
    row.thumbnail_url,
    row.thumbnail,
    row.image_url,
    row.cover_image,
  );
  const thumbnail =
    sanitizeExternalVideoUrl(thumbnailCandidate) ||
    (thumbnailCandidate.startsWith('/') ? thumbnailCandidate : '') ||
    parsed.youtubeThumbnailUrl ||
    DEFAULT_VIDEO_THUMBNAIL;

  const artistOrSubject =
    firstString(row.artist_name, row.artist_or_subject, row.artist) || 'Gospel News House';

  const publishedAt =
    firstString(row.published_at, row.publication_date, row.release_date, row.created_at) ||
    new Date().toISOString().slice(0, 10);

  return {
    id: String(row.id),
    slug,
    title,
    category: rawCategory,
    categoryId: typeof row.category_id === 'string' ? row.category_id : undefined,
    categorySlug: firstString(row.category_slug) || undefined,
    videoType: rawVideoType,
    platform: parsed.platform,
    artistId: typeof row.artist_id === 'string' ? row.artist_id : undefined,
    artistSlug: firstString(row.artist_slug) || undefined,
    artistOrSubject,
    publishedAt,
    duration: firstString(row.duration) || '04:30',
    thumbnail,
    youtubeUrl: parsed.safeUrl || rawVideoUrl,
    description: firstString(row.description, row.summary, row.caption) || title,
    status: normalizeVideoStatus(row.status),
    featured: Boolean(row.is_featured ?? row.featured ?? row.featured_spotlight ?? false),
    createdAt: firstString(row.created_at) || undefined,
  };
}

export function detectVideosSchemaHints(rows: SupabaseVideoRecord[]): VideosSchemaHints {
  if (!rows || rows.length === 0) return { ...DEFAULT_VIDEOS_HINTS };

  const columnSet = new Set<string>();
  for (const row of rows) {
    Object.keys(row).forEach((key) => columnSet.add(key));
  }
  const has = (col: string) => columnSet.has(col);

  return {
    detectedFromRows: true,
    columns: Array.from(columnSet).sort(),
    slugColumn: has('slug') ? 'slug' : null,
    descriptionColumn: has('description')
      ? 'description'
      : has('summary')
        ? 'summary'
        : has('caption')
          ? 'caption'
          : null,
    videoUrlColumn: has('video_url')
      ? 'video_url'
      : has('youtube_url')
        ? 'youtube_url'
        : has('url')
          ? 'url'
          : has('embed_url')
            ? 'embed_url'
            : 'video_url',
    videoTypeColumn: has('video_type') ? 'video_type' : has('type') ? 'type' : null,
    platformColumn: has('platform') ? 'platform' : null,
    categoryColumn: has('category')
      ? 'category'
      : has('category_name')
        ? 'category_name'
        : null,
    categoryIdColumn: has('category_id') ? 'category_id' : null,
    categorySlugColumn: has('category_slug') ? 'category_slug' : null,
    artistIdColumn: has('artist_id') ? 'artist_id' : null,
    artistNameColumn: has('artist_name')
      ? 'artist_name'
      : has('artist_or_subject')
        ? 'artist_or_subject'
        : has('artist')
          ? 'artist'
          : null,
    artistSlugColumn: has('artist_slug') ? 'artist_slug' : null,
    publishedAtColumn: has('published_at')
      ? 'published_at'
      : has('publication_date')
        ? 'publication_date'
        : has('release_date')
          ? 'release_date'
          : null,
    durationColumn: has('duration') ? 'duration' : null,
    thumbnailUrlColumn: has('thumbnail_url')
      ? 'thumbnail_url'
      : has('thumbnail')
        ? 'thumbnail'
        : has('image_url')
          ? 'image_url'
          : has('cover_image')
            ? 'cover_image'
            : 'thumbnail_url',
    statusColumn: has('status') ? 'status' : null,
    featuredColumn: has('is_featured')
      ? 'is_featured'
      : has('featured')
        ? 'featured'
        : has('featured_spotlight')
          ? 'featured_spotlight'
          : null,
    updatedAtColumn: has('updated_at') ? 'updated_at' : null,
  };
}

function collectVideosSchemaWarnings(hints: VideosSchemaHints): string[] {
  if (!hints.detectedFromRows) return [];
  const warnings: string[] = [];
  if (!hints.slugColumn) {
    warnings.push('public.videos is missing `slug`; video URLs fall back to slugified titles.');
  }
  if (hints.thumbnailUrlColumn !== 'thumbnail_url') {
    warnings.push(
      `public.videos uses \`${hints.thumbnailUrlColumn}\` instead of \`thumbnail_url\`.`,
    );
  }
  if (!hints.videoTypeColumn) {
    warnings.push('public.videos is missing `video_type`; video types cannot persist.');
  }
  if (!hints.statusColumn) {
    warnings.push('public.videos is missing `status`; Draft vs Published workflow cannot persist.');
  }
  if (!hints.featuredColumn) {
    warnings.push('public.videos is missing `is_featured` / `featured`; featured flags cannot persist.');
  }
  return warnings;
}

function buildVideoPayload(
  input: VideoMutationInput,
  hints: VideosSchemaHints,
): Record<string, unknown> {
  const cleanTitle = input.title.trim();
  const cleanSlug = input.slug?.trim() ? slugify(input.slug) : slugify(cleanTitle);
  const parsedEmbed = parseSafeVideoEmbed(input.videoUrl);
  const cleanThumb =
    sanitizeExternalVideoUrl(input.thumbnailUrl) ||
    (input.thumbnailUrl.trim().startsWith('/') ? input.thumbnailUrl.trim() : '') ||
    parsedEmbed.youtubeThumbnailUrl ||
    DEFAULT_VIDEO_THUMBNAIL;

  const payload: Record<string, unknown> = {
    title: cleanTitle,
    [hints.videoUrlColumn]: parsedEmbed.safeUrl || input.videoUrl.trim(),
    [hints.thumbnailUrlColumn]: cleanThumb,
  };

  if (hints.slugColumn) {
    payload[hints.slugColumn] = cleanSlug || `video-${Date.now().toString(36)}`;
  }
  if (hints.descriptionColumn) {
    payload[hints.descriptionColumn] = input.description.trim() || cleanTitle;
  }
  if (hints.videoTypeColumn) {
    payload[hints.videoTypeColumn] = input.videoType.trim() || input.category.trim() || 'Music Video';
  }
  if (hints.platformColumn) {
    payload[hints.platformColumn] = parsedEmbed.platform;
  }
  if (hints.categoryColumn) {
    payload[hints.categoryColumn] = input.category.trim() || 'Music Video';
  }
  if (hints.categoryIdColumn) {
    payload[hints.categoryIdColumn] = input.categoryId?.trim() || null;
  }
  if (hints.categorySlugColumn) {
    payload[hints.categorySlugColumn] =
      input.categorySlug?.trim() || slugify(input.category || 'music-video');
  }
  if (hints.artistIdColumn) {
    payload[hints.artistIdColumn] = input.artistId?.trim() || null;
  }
  if (hints.artistNameColumn) {
    payload[hints.artistNameColumn] = input.artistOrSubject.trim() || 'Gospel News House';
  }
  if (hints.artistSlugColumn) {
    payload[hints.artistSlugColumn] = input.artistSlug?.trim() || null;
  }
  if (hints.publishedAtColumn) {
    payload[hints.publishedAtColumn] = input.publishedAt || new Date().toISOString().slice(0, 10);
  }
  if (hints.durationColumn) {
    payload[hints.durationColumn] = input.duration.trim() || '04:30';
  }
  if (hints.statusColumn) {
    payload[hints.statusColumn] = input.status;
  }
  if (hints.featuredColumn) {
    payload[hints.featuredColumn] = input.featured;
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

async function executeVideoWriteWithFallback(
  mode: 'insert' | 'update',
  initialPayload: Record<string, unknown>,
  videoId?: string,
): Promise<{
  row: SupabaseVideoRecord | null;
  error: string | null;
  missingColumns: string[];
}> {
  if (!supabase) {
    return { row: null, error: 'Supabase client unavailable.', missingColumns: [] };
  }

  const payload = { ...initialPayload };
  const missingColumns: string[] = [];

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const query =
      mode === 'insert'
        ? supabase.from('videos').insert([payload]).select('*').single()
        : supabase.from('videos').update(payload).eq('id', videoId!).select('*').single();

    const { data, error } = await query;

    if (!error && data) {
      return {
        row: data as SupabaseVideoRecord,
        error: null,
        missingColumns,
      };
    }

    const missingCol = parseMissingColumnFromPostgrest(error?.message);
    if (missingCol && Object.prototype.hasOwnProperty.call(payload, missingCol)) {
      missingColumns.push(missingCol);
      const removedValue = payload[missingCol];
      delete payload[missingCol];

      if (missingCol === 'thumbnail_url' && !('thumbnail' in payload)) {
        payload.thumbnail = removedValue;
      } else if (missingCol === 'thumbnail' && !('image_url' in payload)) {
        payload.image_url = removedValue;
      } else if (missingCol === 'image_url' && !('cover_image' in payload)) {
        payload.cover_image = removedValue;
      } else if (missingCol === 'video_url' && !('youtube_url' in payload)) {
        payload.youtube_url = removedValue;
      } else if (missingCol === 'youtube_url' && !('url' in payload)) {
        payload.url = removedValue;
      } else if (missingCol === 'url' && !('embed_url' in payload)) {
        payload.embed_url = removedValue;
      } else if (missingCol === 'artist_name' && !('artist_or_subject' in payload)) {
        payload.artist_or_subject = removedValue;
      } else if (missingCol === 'artist_or_subject' && !('artist' in payload)) {
        payload.artist = removedValue;
      } else if (missingCol === 'category' && !('category_name' in payload)) {
        payload.category_name = removedValue;
      } else if (missingCol === 'video_type' && !('type' in payload)) {
        payload.type = removedValue;
      } else if (missingCol === 'published_at' && !('publication_date' in payload)) {
        payload.publication_date = removedValue;
      } else if (missingCol === 'is_featured' && !('featured' in payload)) {
        payload.featured = removedValue;
      } else if (missingCol === 'featured' && !('featured_spotlight' in payload)) {
        payload.featured_spotlight = removedValue;
      } else if (missingCol === 'description' && !('summary' in payload)) {
        payload.summary = removedValue;
      }
      continue;
    }

    return {
      row: null,
      error: error?.message || 'Unable to save video in public.videos.',
      missingColumns,
    };
  }

  return {
    row: null,
    error: 'Unable to reconcile public.videos columns.',
    missingColumns,
  };
}

async function verifyEditorOrAdminSession(): Promise<{
  authorized: boolean;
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
      error: 'Authentication required: sign in as an administrator or editor to manage videos.',
    };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized) {
    return {
      authorized: false,
      error: verification.error ?? 'Your account does not have permission to manage videos.',
    };
  }

  if (verification.role !== 'admin' && verification.role !== 'editor') {
    return {
      authorized: false,
      error: 'Only administrators and editors can create, edit, feature, or delete videos.',
    };
  }

  return { authorized: true };
}

export async function testAndFetchVideos(): Promise<VideosConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      videos: [],
      schemaHints: { ...DEFAULT_VIDEOS_HINTS },
      schemaWarnings: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase.from('videos').select('*').limit(200);

    if (error) {
      return {
        status: 'error',
        videos: [],
        schemaHints: { ...DEFAULT_VIDEOS_HINTS },
        schemaWarnings: [],
        error: error.message || 'Failed to query public.videos.',
        testedAt,
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseVideoRecord[]) : [];
    const schemaHints = detectVideosSchemaHints(rows);
    const schemaWarnings = collectVideosSchemaWarnings(schemaHints);
    const videos = rows
      .map(mapRowToVideoEntry)
      .sort(
        (a, b) =>
          (new Date(b.publishedAt).getTime() || 0) - (new Date(a.publishedAt).getTime() || 0),
      );

    return {
      status: 'connected',
      videos,
      schemaHints,
      schemaWarnings,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      videos: [],
      schemaHints: { ...DEFAULT_VIDEOS_HINTS },
      schemaWarnings: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.videos.',
      testedAt,
    };
  }
}

export async function createVideoInSupabase(
  input: VideoMutationInput,
  hints: VideosSchemaHints = DEFAULT_VIDEOS_HINTS,
): Promise<{
  ok: boolean;
  video?: VideoEntry;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  if (!input.title.trim()) {
    return { ok: false, error: 'Video title is required.' };
  }
  if (!isValidVideoUrlInput(input.videoUrl)) {
    return {
      ok: false,
      error: 'Please enter a valid video URL starting with https:// or http:// (YouTube, Vimeo, or external link).',
    };
  }

  const payload = buildVideoPayload(input, hints);
  const { row, error, missingColumns } = await executeVideoWriteWithFallback('insert', payload);

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to insert video into public.videos.',
    };
  }

  return {
    ok: true,
    video: mapRowToVideoEntry(row),
    warning:
      missingColumns.length > 0
        ? `Saved video, though these columns were absent on public.videos: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function updateVideoInSupabase(
  id: string,
  input: VideoMutationInput,
  hints: VideosSchemaHints = DEFAULT_VIDEOS_HINTS,
  previousThumbnailUrl?: string,
  allVideos: VideoEntry[] = [],
): Promise<{
  ok: boolean;
  video?: VideoEntry;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  if (!input.title.trim()) {
    return { ok: false, error: 'Video title is required.' };
  }
  if (!isValidVideoUrlInput(input.videoUrl)) {
    return {
      ok: false,
      error: 'Please enter a valid video URL starting with https:// or http://.',
    };
  }

  const payload = buildVideoPayload(input, hints);
  const { row, error, missingColumns } = await executeVideoWriteWithFallback(
    'update',
    payload,
    id,
  );

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to update video in public.videos.',
    };
  }

  const updated = mapRowToVideoEntry(row);

  if (
    previousThumbnailUrl &&
    previousThumbnailUrl !== updated.thumbnail &&
    !allVideos.some((v) => v.id !== id && v.thumbnail === previousThumbnailUrl)
  ) {
    void deleteMediaImageByUrl(previousThumbnailUrl);
  }

  return {
    ok: true,
    video: updated,
    warning:
      missingColumns.length > 0
        ? `Updated video, though these columns were absent on public.videos: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function patchVideoFlagsInSupabase(
  id: string,
  patch: { status?: VideoStatus; featured?: boolean },
  hints: VideosSchemaHints = DEFAULT_VIDEOS_HINTS,
): Promise<{
  ok: boolean;
  video?: VideoEntry;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload: Record<string, unknown> = {};
  if (patch.status !== undefined) {
    payload[hints.statusColumn || 'status'] = patch.status;
  }
  if (patch.featured !== undefined) {
    payload[hints.featuredColumn || 'is_featured'] = patch.featured;
  }
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  const { row, error, missingColumns } = await executeVideoWriteWithFallback(
    'update',
    payload,
    id,
  );
  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Unable to update video flags in public.videos.',
    };
  }

  return {
    ok: true,
    video: mapRowToVideoEntry(row),
    warning:
      missingColumns.length > 0
        ? `Missing column on public.videos: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function deleteVideoInSupabase(
  video: VideoEntry,
  allVideos: VideoEntry[] = [],
): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  try {
    const { error } = await supabase.from('videos').delete().eq('id', video.id);
    if (error) {
      return {
        ok: false,
        error: error.message || 'Unable to delete video from public.videos.',
      };
    }

    if (
      video.thumbnail &&
      !allVideos.some((v) => v.id !== video.id && v.thumbnail === video.thumbnail)
    ) {
      void deleteMediaImageByUrl(video.thumbnail);
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error while deleting video.',
    };
  }
}

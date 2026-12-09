import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { Article, AuthorProfile, AuthorSocialLinks } from '../types';
import { slugify } from './contentRepository';
import { StaffRole, verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';
import { deleteMediaImageByUrl } from './supabaseStorageService';

export interface SupabaseProfileRecord {
  id: string;
  full_name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  role?: string | null;
  created_at?: string | null;
}

export interface SupabaseAuthorRecord {
  id: string;
  name?: string | null;
  full_name?: string | null;
  slug?: string | null;
  role?: string | null;
  title?: string | null;
  bureau?: string | null;
  bio?: string | null;
  biography?: string | null;
  short_bio?: string | null;
  description?: string | null;
  country?: string | null;
  photo_url?: string | null;
  avatar_url?: string | null;
  image_url?: string | null;
  photo?: string | null;
  profile_id?: string | null;
  user_id?: string | null;
  profile?: SupabaseProfileRecord | SupabaseProfileRecord[] | null;
  social_links?: unknown;
  x?: string | null;
  x_url?: string | null;
  twitter?: string | null;
  twitter_url?: string | null;
  instagram?: string | null;
  instagram_url?: string | null;
  facebook?: string | null;
  facebook_url?: string | null;
  linkedin?: string | null;
  linkedin_url?: string | null;
  youtube?: string | null;
  youtube_url?: string | null;
  website?: string | null;
  is_active?: boolean | null;
  active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface StaffProfileOption {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: StaffRole | string;
  createdAt?: string;
  isActive: boolean;
  authorId?: string | null;
}

export interface AuthorsSchemaHints {
  detectedFromRows: boolean;
  columns: string[];
  nameColumn: 'name' | 'full_name';
  slugColumn: 'slug' | null;
  roleColumn: 'role' | 'title' | 'bureau' | null;
  bioColumn: 'bio' | 'biography' | 'short_bio' | 'description' | null;
  countryColumn: 'country' | null;
  photoUrlColumn: 'photo_url' | 'avatar_url' | 'image_url' | 'photo';
  profileIdColumn: 'profile_id' | 'user_id' | null;
  socialLinksColumn: 'social_links' | null;
  isActiveColumn: 'is_active' | 'active' | null;
  updatedAtColumn: 'updated_at' | null;
}

export interface AuthorsConnectionResult {
  status: SupabaseConnectionStatus;
  authors: AuthorProfile[];
  staffProfiles: StaffProfileOption[];
  schemaHints: AuthorsSchemaHints;
  schemaWarnings: string[];
  error: string | null;
  testedAt: string;
}

export interface AuthorMutationInput {
  slug?: string;
  name: string;
  role: string;
  bio: string;
  country: string;
  photoUrl?: string;
  profileId?: string;
  socialLinks: AuthorSocialLinks;
  isActive: boolean;
}

const DEFAULT_AUTHORS_HINTS: AuthorsSchemaHints = {
  detectedFromRows: false,
  columns: [],
  nameColumn: 'name',
  slugColumn: 'slug',
  roleColumn: 'role',
  bioColumn: 'bio',
  countryColumn: 'country',
  photoUrlColumn: 'photo_url',
  profileIdColumn: 'profile_id',
  socialLinksColumn: 'social_links',
  isActiveColumn: 'is_active',
  updatedAtColumn: 'updated_at',
};

const PROFILE_SELECT_COLUMNS = 'id, full_name, email, avatar_url, role, created_at';
const AUTHORS_WITH_PROFILE_SELECT = `*, profile:profiles!profile_id(${PROFILE_SELECT_COLUMNS})`;

function firstString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

export function sanitizeAuthorUrl(raw?: string | null): string | undefined {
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

export function isValidAuthorUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return Boolean(sanitizeAuthorUrl(trimmed));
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

function extractEmbeddedProfile(raw: unknown): SupabaseProfileRecord | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const first = raw[0];
    if (first && typeof first === 'object' && 'id' in first) {
      return first as SupabaseProfileRecord;
    }
    return null;
  }
  if (typeof raw === 'object' && 'id' in raw) {
    return raw as SupabaseProfileRecord;
  }
  return null;
}

export function mapRowToAuthorProfile(
  row: Record<string, unknown>,
  profilesById?: Map<string, SupabaseProfileRecord>,
): AuthorProfile {
  const profileId = firstString(row.profile_id, row.user_id) || undefined;
  const embeddedProfile = extractEmbeddedProfile(row.profile);
  const linkedProfile =
    embeddedProfile ?? (profileId && profilesById ? profilesById.get(profileId) ?? null : null);

  const profileFullName = firstString(linkedProfile?.full_name);
  const profileAvatar = sanitizeAuthorUrl(firstString(linkedProfile?.avatar_url));

  const name =
    firstString(row.name, row.full_name, profileFullName) || 'GNH Correspondent';
  const rawSlug = firstString(row.slug);
  const slug = rawSlug || slugify(name) || String(row.id ?? 'author');
  const socialRaw = parseSocialLinksObject(row.social_links);

  const pickLink = (...candidates: unknown[]): string | undefined => {
    for (const candidate of candidates) {
      if (typeof candidate === 'string') {
        const clean = sanitizeAuthorUrl(candidate);
        if (clean) return clean;
      }
    }
    return undefined;
  };

  const rawPhotoCandidate = firstString(row.photo_url, row.avatar_url, row.image_url, row.photo);
  const photo =
    sanitizeAuthorUrl(rawPhotoCandidate) ||
    (rawPhotoCandidate.startsWith('/') ? rawPhotoCandidate : undefined) ||
    profileAvatar;

  const isActiveRaw = row.is_active ?? row.active;
  const isActive = typeof isActiveRaw === 'boolean' ? isActiveRaw : true;

  return {
    id: String(row.id ?? ''),
    slug,
    name,
    role: firstString(row.role, row.title, row.bureau) || 'Staff Correspondent',
    bio:
      firstString(row.bio, row.biography, row.short_bio, row.description) ||
      'Staff contributor covering African and international gospel news.',
    country: firstString(row.country) || 'International Desk',
    photo,
    profileId,
    userId: profileId,
    socialLinks: {
      x: pickLink(socialRaw.x, socialRaw.twitter, row.x, row.x_url, row.twitter, row.twitter_url),
      instagram: pickLink(socialRaw.instagram, row.instagram, row.instagram_url),
      facebook: pickLink(socialRaw.facebook, row.facebook, row.facebook_url),
      linkedin: pickLink(socialRaw.linkedin, row.linkedin, row.linkedin_url),
      youtube: pickLink(socialRaw.youtube, row.youtube, row.youtube_url),
      website: pickLink(socialRaw.website, row.website),
    },
    isActive,
    createdAt: firstString(row.created_at) || undefined,
    updatedAt: firstString(row.updated_at) || undefined,
  };
}

export function detectAuthorsSchemaHints(rows: SupabaseAuthorRecord[]): AuthorsSchemaHints {
  if (!rows || rows.length === 0) return { ...DEFAULT_AUTHORS_HINTS };

  const columnSet = new Set<string>();
  for (const row of rows) {
    Object.keys(row).forEach((key) => {
      if (key !== 'profile') columnSet.add(key);
    });
  }
  const has = (col: string) => columnSet.has(col);

  return {
    detectedFromRows: true,
    columns: Array.from(columnSet).sort(),
    nameColumn: has('name') ? 'name' : has('full_name') ? 'full_name' : 'name',
    slugColumn: has('slug') ? 'slug' : null,
    roleColumn: has('role')
      ? 'role'
      : has('title')
        ? 'title'
        : has('bureau')
          ? 'bureau'
          : null,
    bioColumn: has('bio')
      ? 'bio'
      : has('biography')
        ? 'biography'
        : has('short_bio')
          ? 'short_bio'
          : has('description')
            ? 'description'
            : null,
    countryColumn: has('country') ? 'country' : null,
    photoUrlColumn: has('photo_url')
      ? 'photo_url'
      : has('avatar_url')
        ? 'avatar_url'
        : has('image_url')
          ? 'image_url'
          : has('photo')
            ? 'photo'
            : 'photo_url',
    profileIdColumn: has('profile_id') ? 'profile_id' : has('user_id') ? 'user_id' : null,
    socialLinksColumn: has('social_links') ? 'social_links' : null,
    isActiveColumn: has('is_active') ? 'is_active' : has('active') ? 'active' : null,
    updatedAtColumn: has('updated_at') ? 'updated_at' : null,
  };
}

function collectAuthorsSchemaWarnings(hints: AuthorsSchemaHints): string[] {
  if (!hints.detectedFromRows) return [];
  const warnings: string[] = [];
  if (!hints.slugColumn) {
    warnings.push('public.authors is missing `slug`; author URLs fall back to slugified names.');
  }
  if (hints.photoUrlColumn !== 'photo_url') {
    warnings.push(
      `public.authors uses \`${hints.photoUrlColumn}\` instead of \`photo_url\`.`,
    );
  }
  if (!hints.countryColumn) {
    warnings.push('public.authors is missing `country`; journalist bureau country cannot persist.');
  }
  if (!hints.profileIdColumn) {
    warnings.push(
      'public.authors is missing `profile_id`; linking authors to public.profiles cannot persist.',
    );
  }
  if (!hints.socialLinksColumn) {
    warnings.push(
      'public.authors is missing `social_links` JSONB; social links will not persist until added.',
    );
  }
  if (!hints.isActiveColumn) {
    warnings.push(
      'public.authors is missing `is_active`; activating or deactivating author profiles cannot persist.',
    );
  }
  return warnings;
}

const KNOWN_AUTHOR_COUNTRIES: Record<string, string> = {
  'chidinma okafor': 'Nigeria',
  'thabo mokoena': 'South Africa',
  'nana ama boateng': 'Ghana',
  'grace wanjiku': 'Kenya',
  'samuel osei-tutu': 'United Kingdom',
  'hannah mensah-bonsu': 'Ghana',
  'marcus vance': 'United States',
  'gnh editorial board': 'International Desk',
};

export function buildFallbackAuthorsFromArticles(articles: Article[]): AuthorProfile[] {
  const map = new Map<string, AuthorProfile>();

  for (const article of articles) {
    const cleanName = (article.authorName || '').trim();
    if (!cleanName) continue;
    const slug = article.authorSlug || slugify(cleanName);
    const key = article.authorId || slug;
    if (map.has(key)) continue;

    map.set(key, {
      id: article.authorId || `author-${slug}`,
      slug,
      name: cleanName,
      role: article.authorRole || 'Staff Correspondent',
      bio:
        article.authorBio ||
        'Staff correspondent covering gospel music, ministries, and community news for Gospel News House.',
      country: KNOWN_AUTHOR_COUNTRIES[cleanName.toLowerCase()] || 'International Desk',
      photo: article.authorImage,
      profileId: article.authorUserId,
      userId: article.authorUserId,
      socialLinks: {},
      isActive: true,
    });
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function matchArticleToAuthor(article: Article, author: AuthorProfile): boolean {
  if (article.authorId && author.id && article.authorId === author.id) return true;
  if (article.authorSlug && author.slug && article.authorSlug === author.slug) return true;
  if (article.authorUserId && author.profileId && article.authorUserId === author.profileId) {
    return true;
  }
  return (
    article.authorName.trim().toLowerCase() === author.name.trim().toLowerCase()
  );
}

export function resolveAuthorForArticle(
  article: Article,
  authors: AuthorProfile[],
): AuthorProfile | undefined {
  return authors.find((author) => matchArticleToAuthor(article, author));
}

function buildSocialLinksPayload(links: AuthorSocialLinks): Record<string, string> {
  const payload: Record<string, string> = {};
  const x = sanitizeAuthorUrl(links.x);
  const instagram = sanitizeAuthorUrl(links.instagram);
  const facebook = sanitizeAuthorUrl(links.facebook);
  const linkedin = sanitizeAuthorUrl(links.linkedin);
  const youtube = sanitizeAuthorUrl(links.youtube);
  const website = sanitizeAuthorUrl(links.website);

  if (x) payload.x = x;
  if (instagram) payload.instagram = instagram;
  if (facebook) payload.facebook = facebook;
  if (linkedin) payload.linkedin = linkedin;
  if (youtube) payload.youtube = youtube;
  if (website) payload.website = website;
  return payload;
}

function buildAuthorPayload(
  input: AuthorMutationInput,
  hints: AuthorsSchemaHints,
): Record<string, unknown> {
  const cleanName = input.name.trim();
  const cleanSlug = input.slug?.trim() ? slugify(input.slug) : slugify(cleanName);
  const cleanPhoto = sanitizeAuthorUrl(input.photoUrl) ?? null;

  const payload: Record<string, unknown> = {
    [hints.nameColumn]: cleanName,
  };

  if (hints.slugColumn) {
    payload[hints.slugColumn] = cleanSlug || `author-${Date.now().toString(36)}`;
  }
  if (hints.roleColumn) {
    payload[hints.roleColumn] = input.role.trim() || 'Staff Correspondent';
  }
  if (hints.bioColumn) {
    payload[hints.bioColumn] =
      input.bio.trim() || `${cleanName} — Gospel News House contributor.`;
  }
  if (hints.countryColumn) {
    payload[hints.countryColumn] = input.country.trim() || 'Nigeria';
  }
  payload[hints.photoUrlColumn] = cleanPhoto;

  if (hints.profileIdColumn) {
    payload[hints.profileIdColumn] = input.profileId?.trim() || null;
  }
  if (hints.socialLinksColumn) {
    payload[hints.socialLinksColumn] = buildSocialLinksPayload(input.socialLinks);
  }
  if (hints.isActiveColumn) {
    payload[hints.isActiveColumn] = input.isActive;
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

async function executeAuthorWriteWithFallback(
  mode: 'insert' | 'update',
  initialPayload: Record<string, unknown>,
  authorId?: string,
): Promise<{
  row: SupabaseAuthorRecord | null;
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
        ? supabase.from('authors').insert([payload]).select('*').single()
        : supabase.from('authors').update(payload).eq('id', authorId!).select('*').single();

    const { data, error } = await query;

    if (!error && data) {
      return {
        row: data as SupabaseAuthorRecord,
        error: null,
        missingColumns,
      };
    }

    const missingCol = parseMissingColumnFromPostgrest(error?.message);
    if (missingCol && Object.prototype.hasOwnProperty.call(payload, missingCol)) {
      missingColumns.push(missingCol);
      const removedValue = payload[missingCol];
      delete payload[missingCol];

      if (missingCol === 'name' && !('full_name' in payload)) {
        payload.full_name = removedValue;
      } else if (missingCol === 'photo_url' && !('avatar_url' in payload)) {
        payload.avatar_url = removedValue;
      } else if (missingCol === 'avatar_url' && !('image_url' in payload)) {
        payload.image_url = removedValue;
      } else if (missingCol === 'image_url' && !('photo' in payload)) {
        payload.photo = removedValue;
      } else if (missingCol === 'bio' && !('biography' in payload)) {
        payload.biography = removedValue;
      } else if (missingCol === 'biography' && !('short_bio' in payload)) {
        payload.short_bio = removedValue;
      } else if (missingCol === 'short_bio' && !('description' in payload)) {
        payload.description = removedValue;
      } else if (missingCol === 'role' && !('title' in payload)) {
        payload.title = removedValue;
      } else if (missingCol === 'title' && !('bureau' in payload)) {
        payload.bureau = removedValue;
      } else if (missingCol === 'profile_id' && !('user_id' in payload)) {
        payload.user_id = removedValue;
      } else if (missingCol === 'is_active' && !('active' in payload)) {
        payload.active = removedValue;
      }
      continue;
    }

    return {
      row: null,
      error: error?.message || 'Unable to save author profile in public.authors.',
      missingColumns,
    };
  }

  return {
    row: null,
    error: 'Unable to reconcile public.authors columns.',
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
      error: 'Authentication required: sign in as an administrator or editor to manage author profiles.',
    };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized) {
    return {
      authorized: false,
      error:
        verification.error ??
        'Your account does not have permission to manage author profiles.',
    };
  }

  if (verification.role !== 'admin' && verification.role !== 'editor') {
    return {
      authorized: false,
      error:
        'Only administrators and editors can create, edit, activate, or deactivate author profiles. Authors cannot modify editorial profiles or permissions.',
    };
  }

  return {
    authorized: true,
    userId: sessionData.session.user.id,
  };
}

export async function testAndFetchAuthorsAndProfiles(): Promise<AuthorsConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      authors: [],
      staffProfiles: [],
      schemaHints: { ...DEFAULT_AUTHORS_HINTS },
      schemaWarnings: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const sessionRes = await supabase.auth.getSession();
    const currentUser = sessionRes.data.session?.user ?? null;

    let authorsData: SupabaseAuthorRecord[] = [];
    let authorsError: { message?: string } | null = null;
    const schemaWarnings: string[] = [];

    if (currentUser) {
      // Authenticated session: attempt PostgREST foreign-key join via authors.profile_id -> profiles.id
      const joinedRes = await supabase
        .from('authors')
        .select(AUTHORS_WITH_PROFILE_SELECT)
        .limit(200);

      if (joinedRes.error) {
        const plainRes = await supabase.from('authors').select('*').limit(200);
        if (plainRes.error) {
          authorsError = plainRes.error;
        } else {
          authorsData = Array.isArray(plainRes.data)
            ? (plainRes.data as SupabaseAuthorRecord[])
            : [];
          schemaWarnings.push(
            `Embedded join between public.authors.profile_id and public.profiles.id returned: ${joinedRes.error.message}. Using direct query fallback.`,
          );
        }
      } else {
        authorsData = Array.isArray(joinedRes.data)
          ? (joinedRes.data as SupabaseAuthorRecord[])
          : [];
      }
    } else {
      // Unauthenticated public visitor: never query private public.profiles
      const publicRes = await supabase.from('authors').select('*').limit(200);
      if (publicRes.error) {
        authorsError = publicRes.error;
      } else {
        authorsData = Array.isArray(publicRes.data)
          ? (publicRes.data as SupabaseAuthorRecord[])
          : [];
      }
    }

    if (authorsError) {
      return {
        status: 'error',
        authors: [],
        staffProfiles: [],
        schemaHints: { ...DEFAULT_AUTHORS_HINTS },
        schemaWarnings: [],
        error: authorsError.message || 'Failed to query public.authors.',
        testedAt,
      };
    }

    const schemaHints = detectAuthorsSchemaHints(authorsData);
    schemaWarnings.push(...collectAuthorsSchemaWarnings(schemaHints));

    const profilesById = new Map<string, SupabaseProfileRecord>();
    authorsData.forEach((row) => {
      const embedded = extractEmbeddedProfile(row.profile);
      if (embedded?.id) {
        profilesById.set(String(embedded.id), embedded);
      }
    });

    const authorIdByProfileId = new Map<string, string>();
    authorsData.forEach((row) => {
      const pid = firstString(row.profile_id, row.user_id);
      if (pid && row.id) {
        authorIdByProfileId.set(pid, String(row.id));
      }
    });

    let staffProfiles: StaffProfileOption[] = [];
    // Only query public.profiles when an authenticated session exists
    if (currentUser) {
      const profilesRes = await supabase
        .from('profiles')
        .select(PROFILE_SELECT_COLUMNS)
        .limit(200);

      if (!profilesRes.error && Array.isArray(profilesRes.data)) {
        const profileRows = profilesRes.data as SupabaseProfileRecord[];
        profileRows.forEach((p) => {
          if (p.id) profilesById.set(String(p.id), p);
        });

        staffProfiles = profileRows
          .map((p) => {
            const id = String(p.id ?? '');
            return {
              id,
              email: firstString(p.email),
              fullName: firstString(p.full_name, p.email) || 'Staff User',
              avatarUrl: sanitizeAuthorUrl(firstString(p.avatar_url)),
              role: firstString(p.role) || 'author',
              createdAt: firstString(p.created_at) || undefined,
              isActive: true,
              authorId: authorIdByProfileId.get(id) ?? null,
            };
          })
          .filter((p) => Boolean(p.id))
          .sort((a, b) => a.fullName.localeCompare(b.fullName));

        // Detect if RLS restricts admins/editors to reading only their own profile row
        const hasMissingLinkedProfile = authorsData.some((row) => {
          const pid = firstString(row.profile_id, row.user_id);
          return Boolean(pid && !profilesById.has(pid));
        });
        if (hasMissingLinkedProfile) {
          const actorVerification = await verifyStaffProfile(currentUser);
          if (actorVerification.role === 'admin' || actorVerification.role === 'editor') {
            schemaWarnings.push(
              'Some linked public.profiles rows were not visible to this editor/admin session. Check public.profiles SELECT RLS policies if administrators and editors need to read all staff profiles.',
            );
          }
        }
      } else if (profilesRes.error) {
        schemaWarnings.push(
          `Read-only lookup on public.profiles returned: ${profilesRes.error.message}. Profile linking requires authenticated admin/editor SELECT RLS on public.profiles.`,
        );
      }
    }

    const authors = authorsData
      .map((row) => mapRowToAuthorProfile(row, profilesById))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      status: 'connected',
      authors,
      staffProfiles,
      schemaHints,
      schemaWarnings,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      authors: [],
      staffProfiles: [],
      schemaHints: { ...DEFAULT_AUTHORS_HINTS },
      schemaWarnings: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.authors.',
      testedAt,
    };
  }
}

async function fetchLinkedProfileRecord(
  profileId: string | undefined,
): Promise<Map<string, SupabaseProfileRecord>> {
  const map = new Map<string, SupabaseProfileRecord>();
  if (!supabase || !profileId?.trim()) return map;
  const { data } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT_COLUMNS)
    .eq('id', profileId.trim())
    .maybeSingle();
  if (data && typeof (data as SupabaseProfileRecord).id === 'string') {
    const rec = data as SupabaseProfileRecord;
    map.set(rec.id, rec);
  }
  return map;
}

export async function createAuthorInSupabase(
  input: AuthorMutationInput,
  hints: AuthorsSchemaHints = DEFAULT_AUTHORS_HINTS,
): Promise<{
  ok: boolean;
  author?: AuthorProfile;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  if (!input.name.trim()) {
    return { ok: false, error: 'Author full name is required.' };
  }

  const payload = buildAuthorPayload(input, hints);
  const { row, error, missingColumns } = await executeAuthorWriteWithFallback('insert', payload);

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to insert author profile into public.authors.',
    };
  }

  const profilesById = await fetchLinkedProfileRecord(
    firstString(row.profile_id, row.user_id) || undefined,
  );

  return {
    ok: true,
    author: mapRowToAuthorProfile(row, profilesById),
    warning:
      missingColumns.length > 0
        ? `Saved author profile, though these columns were absent on public.authors: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function updateAuthorInSupabase(
  id: string,
  input: AuthorMutationInput,
  hints: AuthorsSchemaHints = DEFAULT_AUTHORS_HINTS,
  previousPhotoUrl?: string,
  allAuthors: AuthorProfile[] = [],
): Promise<{
  ok: boolean;
  author?: AuthorProfile;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  if (!input.name.trim()) {
    return { ok: false, error: 'Author full name is required.' };
  }

  const payload = buildAuthorPayload(input, hints);
  const { row, error, missingColumns } = await executeAuthorWriteWithFallback(
    'update',
    payload,
    id,
  );

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to update author profile in public.authors.',
    };
  }

  const profilesById = await fetchLinkedProfileRecord(
    firstString(row.profile_id, row.user_id) || undefined,
  );
  const updated = mapRowToAuthorProfile(row, profilesById);

  if (
    previousPhotoUrl &&
    previousPhotoUrl !== updated.photo &&
    !allAuthors.some((a) => a.id !== id && a.photo === previousPhotoUrl)
  ) {
    void deleteMediaImageByUrl(previousPhotoUrl);
  }

  return {
    ok: true,
    author: updated,
    warning:
      missingColumns.length > 0
        ? `Updated author profile, though these columns were absent on public.authors: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function toggleAuthorActiveInSupabase(
  id: string,
  isActive: boolean,
  hints: AuthorsSchemaHints = DEFAULT_AUTHORS_HINTS,
): Promise<{
  ok: boolean;
  author?: AuthorProfile;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload: Record<string, unknown> = {
    [hints.isActiveColumn || 'is_active']: isActive,
  };
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  const { row, error, missingColumns } = await executeAuthorWriteWithFallback(
    'update',
    payload,
    id,
  );

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Unable to update author active status in public.authors.',
    };
  }

  const profilesById = await fetchLinkedProfileRecord(
    firstString(row.profile_id, row.user_id) || undefined,
  );

  return {
    ok: true,
    author: mapRowToAuthorProfile(row, profilesById),
    warning:
      missingColumns.length > 0
        ? `Missing column on public.authors: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

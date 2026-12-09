import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import {
  Article,
  ArticleAuthorOption,
  ArticleBlock,
  ArticleStatus,
  CategoryItem,
} from '../types';
import {
  blocksToCleanHtml,
  estimateReadTimeMinutes,
  parseCleanHtmlToBlocks,
  sanitizeArticleHtml,
  sanitizeInlineUrl,
} from '../utils/articleContent';
import { slugify } from './contentRepository';
import { mapRowToAuthorProfile } from './supabaseAuthorsService';
import { StaffProfile, StaffRole, verifyStaffProfile } from './supabaseAuthService';
import { mapRowToCategoryItem, SupabaseCategoryRecord, SupabaseConnectionStatus } from './supabaseCategoriesService';

export interface SupabaseArticleRecord {
  id: string;
  title?: string | null;
  slug?: string | null;
  subtitle?: string | null;
  deck?: string | null;
  excerpt?: string | null;
  summary?: string | null;
  description?: string | null;
  content?: string | null;
  body?: string | null;
  article_content?: string | null;
  content_html?: string | null;
  blocks?: unknown;
  content_blocks?: unknown;
  featured_image?: string | null;
  featured_image_url?: string | null;
  image_url?: string | null;
  cover_image?: string | null;
  featured_image_caption?: string | null;
  image_caption?: string | null;
  caption?: string | null;
  category_id?: string | null;
  category_slug?: string | null;
  category_name?: string | null;
  author_id?: string | null;
  created_by?: string | null;
  user_id?: string | null;
  author_user_id?: string | null;
  author_name?: string | null;
  author_role?: string | null;
  author_bio?: string | null;
  author_image?: string | null;
  author_avatar?: string | null;
  status?: string | null;
  published_at?: string | null;
  scheduled_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  is_featured?: boolean | null;
  is_featured_lead?: boolean | null;
  featured?: boolean | null;
  is_featured_secondary?: boolean | null;
  is_breaking?: boolean | null;
  breaking?: boolean | null;
  is_trending?: boolean | null;
  trending?: boolean | null;
  is_top_story?: boolean | null;
  tags?: unknown;
  read_time_minutes?: number | null;
  read_time?: number | null;
  view_count?: number | null;
  views?: number | null;
  seo_title?: string | null;
  meta_title?: string | null;
  seo_description?: string | null;
  meta_description?: string | null;
  [key: string]: unknown;
}

export interface ArticlesSchemaHints {
  detectedFromRows: boolean;
  columns: string[];
  subtitleColumn: 'subtitle' | 'deck' | null;
  excerptColumn: 'excerpt' | 'summary' | 'description' | null;
  contentColumn: 'content' | 'body' | 'article_content' | 'content_html';
  blocksColumn: 'blocks' | 'content_blocks' | null;
  featuredImageColumn: 'featured_image' | 'featured_image_url' | 'image_url' | 'cover_image';
  featuredCaptionColumn: 'featured_image_caption' | 'image_caption' | 'caption' | null;
  categoryIdColumn: 'category_id' | null;
  categorySlugColumn: 'category_slug' | null;
  categoryNameColumn: 'category_name' | null;
  authorIdColumn: 'author_id' | null;
  authorUserIdColumn: 'created_by' | 'user_id' | 'author_user_id' | null;
  authorNameColumn: 'author_name' | null;
  authorRoleColumn: 'author_role' | null;
  authorBioColumn: 'author_bio' | null;
  authorImageColumn: 'author_image' | 'author_avatar' | null;
  publishedAtColumn: 'published_at' | 'created_at' | null;
  scheduledAtColumn: 'scheduled_at' | null;
  updatedAtColumn: 'updated_at' | null;
  featuredColumn: 'is_featured' | 'is_featured_lead' | 'featured' | null;
  featuredSecondaryColumn: 'is_featured_secondary' | null;
  breakingColumn: 'is_breaking' | 'breaking' | null;
  trendingColumn: 'is_trending' | 'trending' | 'is_top_story' | null;
  topStoryColumn: 'is_top_story' | null;
  tagsColumn: 'tags' | null;
  readTimeColumn: 'read_time_minutes' | 'read_time' | null;
  viewCountColumn: 'view_count' | 'views' | null;
  seoTitleColumn: 'seo_title' | 'meta_title' | null;
  seoDescriptionColumn: 'seo_description' | 'meta_description' | null;
}

export interface ArticlesConnectionResult {
  status: SupabaseConnectionStatus;
  articles: Article[];
  authors: ArticleAuthorOption[];
  schemaHints: ArticlesSchemaHints;
  schemaWarnings: string[];
  error: string | null;
  testedAt: string;
}

export interface ArticleMutationInput {
  slug?: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  contentHtml: string;
  blocks: ArticleBlock[];
  categoryId?: string;
  categorySlug: string;
  categoryName: string;
  authorId?: string;
  authorName: string;
  authorRole?: string;
  authorBio?: string;
  authorImage?: string;
  publishedAt: string;
  scheduledAt?: string;
  readTimeMinutes: number;
  featuredImage: string;
  featuredImageCaption?: string;
  tags: string[];
  status: ArticleStatus;
  isBreaking: boolean;
  isFeaturedLead: boolean;
  isFeaturedSecondary?: boolean;
  isTopStory?: boolean;
  isTrending: boolean;
  seoTitle?: string;
  seoDescription?: string;
}

const DEFAULT_ARTICLES_HINTS: ArticlesSchemaHints = {
  detectedFromRows: false,
  columns: [],
  subtitleColumn: 'subtitle',
  excerptColumn: 'excerpt',
  contentColumn: 'content',
  blocksColumn: null,
  featuredImageColumn: 'featured_image',
  featuredCaptionColumn: 'featured_image_caption',
  categoryIdColumn: 'category_id',
  categorySlugColumn: null,
  categoryNameColumn: null,
  authorIdColumn: 'author_id',
  authorUserIdColumn: 'created_by',
  authorNameColumn: null,
  authorRoleColumn: null,
  authorBioColumn: null,
  authorImageColumn: null,
  publishedAtColumn: 'published_at',
  scheduledAtColumn: 'scheduled_at',
  updatedAtColumn: 'updated_at',
  featuredColumn: 'is_featured',
  featuredSecondaryColumn: null,
  breakingColumn: 'is_breaking',
  trendingColumn: 'is_trending',
  topStoryColumn: null,
  tagsColumn: 'tags',
  readTimeColumn: 'read_time_minutes',
  viewCountColumn: 'view_count',
  seoTitleColumn: 'seo_title',
  seoDescriptionColumn: 'seo_description',
};

const FALLBACK_ARTICLE_IMAGE = '/src/assets/images/hero_gospel_worship_1796586508979.jpg';

function firstString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

function normalizeArticleStatus(raw: unknown): ArticleStatus {
  if (typeof raw !== 'string') return 'draft';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'published') return 'published';
  if (normalized === 'scheduled') return 'scheduled';
  if (normalized === 'archived') return 'archived';
  return 'draft';
}

function normalizeTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    if (raw.trim().startsWith('[')) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fall back to comma split
      }
    }
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeBlocks(rawBlocks: unknown, rawContent: string): ArticleBlock[] {
  if (Array.isArray(rawBlocks) && rawBlocks.length > 0) {
    return rawBlocks as ArticleBlock[];
  }
  if (typeof rawBlocks === 'string' && rawBlocks.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(rawBlocks);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as ArticleBlock[];
      }
    } catch {
      // Fall back to HTML parsing
    }
  }
  if (rawContent.trim()) {
    return parseCleanHtmlToBlocks(rawContent);
  }
  return [];
}

export function detectArticlesSchemaHints(rows: SupabaseArticleRecord[]): {
  hints: ArticlesSchemaHints;
  warnings: string[];
} {
  const sample = rows[0];
  if (!sample) {
    return { hints: DEFAULT_ARTICLES_HINTS, warnings: [] };
  }

  const columns = Object.keys(sample);
  const has = (col: string) => col in sample;

  const hints: ArticlesSchemaHints = {
    detectedFromRows: true,
    columns,
    subtitleColumn: has('subtitle') ? 'subtitle' : has('deck') ? 'deck' : null,
    excerptColumn: has('excerpt')
      ? 'excerpt'
      : has('summary')
        ? 'summary'
        : has('description')
          ? 'description'
          : null,
    contentColumn: has('content')
      ? 'content'
      : has('body')
        ? 'body'
        : has('article_content')
          ? 'article_content'
          : has('content_html')
            ? 'content_html'
            : 'content',
    blocksColumn: has('blocks') ? 'blocks' : has('content_blocks') ? 'content_blocks' : null,
    featuredImageColumn: has('featured_image')
      ? 'featured_image'
      : has('featured_image_url')
        ? 'featured_image_url'
        : has('image_url')
          ? 'image_url'
          : has('cover_image')
            ? 'cover_image'
            : 'featured_image',
    featuredCaptionColumn: has('featured_image_caption')
      ? 'featured_image_caption'
      : has('image_caption')
        ? 'image_caption'
        : has('caption')
          ? 'caption'
          : null,
    categoryIdColumn: has('category_id') ? 'category_id' : null,
    categorySlugColumn: has('category_slug') ? 'category_slug' : null,
    categoryNameColumn: has('category_name') ? 'category_name' : null,
    authorIdColumn: has('author_id') ? 'author_id' : null,
    authorUserIdColumn: has('created_by')
      ? 'created_by'
      : has('user_id')
        ? 'user_id'
        : has('author_user_id')
          ? 'author_user_id'
          : null,
    authorNameColumn: has('author_name') ? 'author_name' : null,
    authorRoleColumn: has('author_role') ? 'author_role' : null,
    authorBioColumn: has('author_bio') ? 'author_bio' : null,
    authorImageColumn: has('author_image')
      ? 'author_image'
      : has('author_avatar')
        ? 'author_avatar'
        : null,
    publishedAtColumn: has('published_at')
      ? 'published_at'
      : has('created_at')
        ? 'created_at'
        : null,
    scheduledAtColumn: has('scheduled_at') ? 'scheduled_at' : null,
    updatedAtColumn: has('updated_at') ? 'updated_at' : null,
    featuredColumn: has('is_featured')
      ? 'is_featured'
      : has('is_featured_lead')
        ? 'is_featured_lead'
        : has('featured')
          ? 'featured'
          : null,
    featuredSecondaryColumn: has('is_featured_secondary') ? 'is_featured_secondary' : null,
    breakingColumn: has('is_breaking') ? 'is_breaking' : has('breaking') ? 'breaking' : null,
    trendingColumn: has('is_trending')
      ? 'is_trending'
      : has('trending')
        ? 'trending'
        : has('is_top_story')
          ? 'is_top_story'
          : null,
    topStoryColumn: has('is_top_story') ? 'is_top_story' : null,
    tagsColumn: has('tags') ? 'tags' : null,
    readTimeColumn: has('read_time_minutes')
      ? 'read_time_minutes'
      : has('read_time')
        ? 'read_time'
        : null,
    viewCountColumn: has('view_count') ? 'view_count' : has('views') ? 'views' : null,
    seoTitleColumn: has('seo_title') ? 'seo_title' : has('meta_title') ? 'meta_title' : null,
    seoDescriptionColumn: has('seo_description')
      ? 'seo_description'
      : has('meta_description')
        ? 'meta_description'
        : null,
  };

  const warnings: string[] = [];
  if (!hints.scheduledAtColumn) warnings.push('scheduled_at');
  if (!hints.seoTitleColumn) warnings.push('seo_title');
  if (!hints.seoDescriptionColumn) warnings.push('seo_description');
  if (!hints.trendingColumn) warnings.push('is_trending');
  if (!hints.viewCountColumn) warnings.push('view_count');

  return { hints, warnings };
}

export function mapAuthorRecord(row: Record<string, unknown>): ArticleAuthorOption {
  return mapRowToAuthorProfile(row);
}

export function mapRowToArticle(
  row: SupabaseArticleRecord,
  categoriesById: Map<string, CategoryItem>,
  categoriesBySlug: Map<string, CategoryItem>,
  authorsById: Map<string, ArticleAuthorOption>,
): Article {
  const title = firstString(row.title) || 'Untitled Story';
  const slug = firstString(row.slug) || slugify(title) || String(row.id);
  const subtitle = firstString(row.subtitle, row.deck);
  const excerpt = firstString(row.excerpt, row.summary, row.description) || subtitle;

  const rawContent = firstString(row.content, row.body, row.article_content, row.content_html);
  const blocks = normalizeBlocks(row.blocks ?? row.content_blocks, rawContent);
  const contentHtml = rawContent
    ? sanitizeArticleHtml(rawContent)
    : blocksToCleanHtml(blocks);

  const catFromId =
    typeof row.category_id === 'string' ? categoriesById.get(row.category_id) : undefined;
  const rawCatSlug = firstString(row.category_slug);
  const catFromSlug = rawCatSlug ? categoriesBySlug.get(rawCatSlug) : undefined;
  const matchedCategory = catFromId || catFromSlug;

  const categoryId = typeof row.category_id === 'string' ? row.category_id : matchedCategory?.id;
  const categorySlug = matchedCategory?.slug || rawCatSlug || 'gospel-news';
  const categoryName =
    matchedCategory?.name || firstString(row.category_name) || 'Gospel News';

  const authorId = typeof row.author_id === 'string' ? row.author_id : undefined;
  const matchedAuthor = authorId ? authorsById.get(authorId) : undefined;
  const authorUserId =
    firstString(row.created_by, row.user_id, row.author_user_id) ||
    matchedAuthor?.userId ||
    undefined;

  const authorName =
    matchedAuthor?.name || firstString(row.author_name) || 'GNH Editorial Desk';
  const authorRole =
    matchedAuthor?.role || firstString(row.author_role) || 'Staff Correspondent';
  const authorBio =
    matchedAuthor?.bio ||
    firstString(row.author_bio) ||
    'Staff reporter covering African and international gospel news.';
  const authorImage =
    matchedAuthor?.photo || firstString(row.author_image, row.author_avatar) || undefined;

  const featuredImage =
    sanitizeInlineUrl(
      firstString(row.featured_image, row.featured_image_url, row.image_url, row.cover_image),
    ) || FALLBACK_ARTICLE_IMAGE;
  const featuredImageCaption = firstString(
    row.featured_image_caption,
    row.image_caption,
    row.caption,
  );

  const status = normalizeArticleStatus(row.status);
  const publishedAt =
    firstString(row.published_at, row.created_at) || new Date().toISOString();
  const scheduledAt = firstString(row.scheduled_at) || undefined;
  const updatedAt = firstString(row.updated_at) || undefined;

  const isFeaturedLead = Boolean(
    row.is_featured ?? row.is_featured_lead ?? row.featured ?? false,
  );
  const isFeaturedSecondary = Boolean(row.is_featured_secondary ?? false);
  const isBreaking = Boolean(row.is_breaking ?? row.breaking ?? false);
  const isTrending = Boolean(row.is_trending ?? row.trending ?? row.is_top_story ?? false);
  const isTopStory = Boolean(row.is_top_story ?? isTrending);

  const readTimeRaw = Number(row.read_time_minutes ?? row.read_time);
  const readTimeMinutes =
    Number.isFinite(readTimeRaw) && readTimeRaw > 0
      ? readTimeRaw
      : estimateReadTimeMinutes(contentHtml);

  const viewsRaw = Number(row.view_count ?? row.views ?? 0);
  const viewCount = Number.isFinite(viewsRaw) && viewsRaw >= 0 ? viewsRaw : 0;

  return {
    id: String(row.id),
    slug,
    title,
    subtitle,
    excerpt,
    contentHtml,
    categoryId,
    categorySlug,
    categoryName,
    authorId,
    authorSlug: matchedAuthor?.slug || (authorName ? slugify(authorName) : undefined),
    authorUserId,
    authorName,
    authorRole,
    authorBio,
    authorImage,
    publishedAt,
    updatedAt,
    scheduledAt,
    readTimeMinutes,
    featuredImage,
    featuredImageCaption,
    tags: normalizeTags(row.tags),
    blocks: blocks.length > 0 ? blocks : [{ type: 'paragraph', text: excerpt || title }],
    status,
    isBreaking,
    isFeaturedLead,
    isFeaturedSecondary,
    isTopStory,
    isTrending,
    viewCount,
    seoTitle: firstString(row.seo_title, row.meta_title) || undefined,
    seoDescription: firstString(row.seo_description, row.meta_description) || undefined,
    sampleReadScore: viewCount || 50,
  };
}

export async function loadSupabaseArticlesAndAuthors(
  knownCategories: CategoryItem[] = [],
): Promise<ArticlesConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      articles: [],
      authors: [],
      schemaHints: DEFAULT_ARTICLES_HINTS,
      schemaWarnings: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const [articlesRes, authorsRes, categoriesRes] = await Promise.all([
      supabase.from('articles').select('*').limit(200),
      supabase.from('authors').select('*').limit(100),
      knownCategories.length > 0
        ? Promise.resolve({ data: null, error: null })
        : supabase.from('categories').select('*').limit(100),
    ]);

    if (articlesRes.error) {
      return {
        status: 'error',
        articles: [],
        authors: [],
        schemaHints: DEFAULT_ARTICLES_HINTS,
        schemaWarnings: [],
        error: articlesRes.error.message || 'Failed to load articles from Supabase.',
        testedAt,
      };
    }

    const categoriesList: CategoryItem[] =
      knownCategories.length > 0
        ? knownCategories
        : Array.isArray(categoriesRes.data)
          ? (categoriesRes.data as SupabaseCategoryRecord[]).map(mapRowToCategoryItem)
          : [];

    const categoriesById = new Map<string, CategoryItem>();
    const categoriesBySlug = new Map<string, CategoryItem>();
    categoriesList.forEach((cat) => {
      categoriesById.set(cat.id, cat);
      categoriesBySlug.set(cat.slug, cat);
    });

    const authors: ArticleAuthorOption[] = Array.isArray(authorsRes.data)
      ? (authorsRes.data as Record<string, unknown>[]).map(mapAuthorRecord)
      : [];
    const authorsById = new Map<string, ArticleAuthorOption>();
    authors.forEach((au) => {
      if (au.id) authorsById.set(au.id, au);
    });

    const rawRows = Array.isArray(articlesRes.data)
      ? (articlesRes.data as SupabaseArticleRecord[])
      : [];
    const { hints, warnings } = detectArticlesSchemaHints(rawRows);
    const articles = rawRows
      .map((row) => mapRowToArticle(row, categoriesById, categoriesBySlug, authorsById))
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    return {
      status: 'connected',
      articles,
      authors,
      schemaHints: hints,
      schemaWarnings: warnings,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      articles: [],
      authors: [],
      schemaHints: DEFAULT_ARTICLES_HINTS,
      schemaWarnings: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while loading articles from Supabase.',
      testedAt,
    };
  }
}

interface VerifiedActor {
  userId: string;
  role: StaffRole;
  profile: StaffProfile;
}

async function verifyArticleActor(): Promise<{
  actor: VerifiedActor | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      actor: null,
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
    };
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) {
    return {
      actor: null,
      error: 'Authentication required: sign in with a verified staff account to manage articles.',
    };
  }

  const verification = await verifyStaffProfile(data.session.user);
  if (!verification.authorized || !verification.role || !verification.profile) {
    return {
      actor: null,
      error:
        verification.error ??
        'Only authenticated administrator, editor, and author accounts can manage articles.',
    };
  }

  return {
    actor: {
      userId: data.session.user.id,
      role: verification.role,
      profile: verification.profile,
    },
    error: null,
  };
}

export function canStaffModifyArticle(
  role: StaffRole | null,
  userId: string | undefined,
  authorProfileId: string | null | undefined,
  article: Article,
): boolean {
  if (role === 'admin' || role === 'editor') return true;
  if (role === 'author') {
    if (article.status !== 'draft') return false;
    if (userId && article.authorUserId && article.authorUserId === userId) return true;
    if (authorProfileId && article.authorId && article.authorId === authorProfileId) return true;
    // Allow if ownership columns weren't present on legacy row? No—enforce strict ownership for authors.
    return false;
  }
  return false;
}

function enforceRoleRulesOnInput(
  input: ArticleMutationInput,
  actor: VerifiedActor,
  existingArticle?: Article,
): { sanitized: ArticleMutationInput | null; error: string | null } {
  if (actor.role === 'admin' || actor.role === 'editor') {
    return { sanitized: input, error: null };
  }

  // Author role workflow enforcement (mirrors RLS policies)
  if (existingArticle) {
    if (
      !canStaffModifyArticle(
        actor.role,
        actor.userId,
        actor.profile.authorId,
        existingArticle,
      )
    ) {
      return {
        sanitized: null,
        error: 'Authors can only edit their own unpublished drafts.',
      };
    }
  }

  if (input.status !== 'draft') {
    return {
      sanitized: null,
      error:
        'Authors can only save articles as drafts. Submit or notify an editor or administrator to publish.',
    };
  }

  return {
    sanitized: {
      ...input,
      status: 'draft',
      scheduledAt: undefined,
      isBreaking: false,
      isFeaturedLead: false,
      isFeaturedSecondary: false,
      isTopStory: false,
      isTrending: false,
      authorId: actor.profile.authorId || input.authorId,
    },
    error: null,
  };
}

const COLUMN_FALLBACKS: Record<string, string | null> = {
  subtitle: 'deck',
  deck: null,
  excerpt: 'summary',
  summary: 'description',
  description: null,
  content: 'body',
  body: 'article_content',
  article_content: 'content_html',
  content_html: null,
  blocks: 'content_blocks',
  content_blocks: null,
  featured_image: 'featured_image_url',
  featured_image_url: 'image_url',
  image_url: 'cover_image',
  cover_image: null,
  featured_image_caption: 'image_caption',
  image_caption: 'caption',
  caption: null,
  category_slug: null,
  category_name: null,
  author_id: null,
  created_by: 'user_id',
  user_id: 'author_user_id',
  author_user_id: null,
  author_name: null,
  author_role: null,
  author_bio: null,
  author_image: 'author_avatar',
  author_avatar: null,
  published_at: null,
  scheduled_at: null,
  updated_at: null,
  is_featured: 'is_featured_lead',
  is_featured_lead: 'featured',
  featured: null,
  is_featured_secondary: null,
  is_breaking: 'breaking',
  breaking: null,
  is_trending: 'trending',
  trending: 'is_top_story',
  is_top_story: null,
  tags: null,
  read_time_minutes: 'read_time',
  read_time: null,
  seo_title: 'meta_title',
  meta_title: null,
  seo_description: 'meta_description',
  meta_description: null,
};

function extractMissingArticleColumn(errorMessage: string): string | null {
  const match = errorMessage.match(/Could not find the '([^']+)' column/i);
  if (match?.[1]) return match[1];
  const pgMatch = errorMessage.match(/column "([^"]+)" of relation "articles" does not exist/i);
  return pgMatch?.[1] ?? null;
}

function buildArticlePayload(
  input: ArticleMutationInput,
  hints: ArticlesSchemaHints,
  actor: VerifiedActor,
  isCreate: boolean,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const cleanTitle = input.title.trim();
  const cleanSlug = input.slug?.trim() ? slugify(input.slug) : slugify(cleanTitle);
  const cleanHtml = sanitizeArticleHtml(input.contentHtml);
  const cleanExcerpt = input.excerpt.trim() || cleanTitle;

  payload.title = cleanTitle;
  payload.slug = cleanSlug;

  if (hints.subtitleColumn) {
    payload[hints.subtitleColumn] = input.subtitle?.trim() || null;
  }
  if (hints.excerptColumn) {
    payload[hints.excerptColumn] = cleanExcerpt;
  }

  payload[hints.contentColumn] = cleanHtml;
  if (hints.blocksColumn) {
    payload[hints.blocksColumn] = input.blocks;
  }

  payload[hints.featuredImageColumn] =
    sanitizeInlineUrl(input.featuredImage) || FALLBACK_ARTICLE_IMAGE;
  if (hints.featuredCaptionColumn) {
    payload[hints.featuredCaptionColumn] = input.featuredImageCaption?.trim() || null;
  }

  if (hints.categoryIdColumn && input.categoryId) {
    payload[hints.categoryIdColumn] = input.categoryId;
  }
  if (hints.categorySlugColumn) {
    payload[hints.categorySlugColumn] = input.categorySlug;
  }
  if (hints.categoryNameColumn) {
    payload[hints.categoryNameColumn] = input.categoryName;
  }

  if (hints.authorIdColumn && input.authorId) {
    payload[hints.authorIdColumn] = input.authorId;
  }
  if (isCreate && hints.authorUserIdColumn) {
    payload[hints.authorUserIdColumn] = actor.userId;
  }
  if (hints.authorNameColumn) {
    payload[hints.authorNameColumn] = input.authorName.trim() || 'GNH Editorial Desk';
  }
  if (hints.authorRoleColumn) {
    payload[hints.authorRoleColumn] = input.authorRole?.trim() || 'Staff Correspondent';
  }
  if (hints.authorBioColumn) {
    payload[hints.authorBioColumn] = input.authorBio?.trim() || '';
  }
  if (hints.authorImageColumn) {
    payload[hints.authorImageColumn] = sanitizeInlineUrl(input.authorImage) || null;
  }

  payload.status = input.status;

  if (hints.publishedAtColumn === 'published_at') {
    payload.published_at =
      input.status === 'published'
        ? input.publishedAt || new Date().toISOString()
        : input.publishedAt || null;
  }
  if (hints.scheduledAtColumn) {
    payload[hints.scheduledAtColumn] =
      input.status === 'scheduled' && input.scheduledAt ? input.scheduledAt : null;
  }
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  if (hints.featuredColumn) {
    payload[hints.featuredColumn] = input.isFeaturedLead;
  }
  if (hints.featuredSecondaryColumn) {
    payload[hints.featuredSecondaryColumn] = Boolean(input.isFeaturedSecondary);
  }
  if (hints.breakingColumn) {
    payload[hints.breakingColumn] = input.isBreaking;
  }
  if (hints.trendingColumn) {
    payload[hints.trendingColumn] = input.isTrending;
  }
  if (hints.topStoryColumn && hints.trendingColumn !== hints.topStoryColumn) {
    payload[hints.topStoryColumn] = Boolean(input.isTopStory ?? input.isTrending);
  }

  if (hints.tagsColumn) {
    payload[hints.tagsColumn] = input.tags;
  }
  if (hints.readTimeColumn) {
    payload[hints.readTimeColumn] = Math.max(1, Number(input.readTimeMinutes) || 4);
  }
  if (isCreate && hints.viewCountColumn) {
    payload[hints.viewCountColumn] = 0;
  }

  if (hints.seoTitleColumn) {
    payload[hints.seoTitleColumn] = input.seoTitle?.trim() || cleanTitle;
  }
  if (hints.seoDescriptionColumn) {
    payload[hints.seoDescriptionColumn] = input.seoDescription?.trim() || cleanExcerpt;
  }

  return payload;
}

export interface ArticleMutationResult {
  article: Article | null;
  missingColumns: string[];
  error: string | null;
}

async function executeArticleWriteWithColumnAdaptation(
  operation: 'insert' | 'update',
  initialPayload: Record<string, unknown>,
  categories: CategoryItem[],
  authors: ArticleAuthorOption[],
  articleId?: string,
): Promise<ArticleMutationResult> {
  if (!supabase) {
    return { article: null, missingColumns: [], error: 'Supabase client unavailable.' };
  }

  const categoriesById = new Map(categories.map((c) => [c.id, c]));
  const categoriesBySlug = new Map(categories.map((c) => [c.slug, c]));
  const authorsById = new Map(authors.map((a) => [a.id, a]));

  let payload = { ...initialPayload };
  const missingColumns: string[] = [];

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const query =
      operation === 'insert'
        ? supabase.from('articles').insert(payload).select('*').single()
        : supabase.from('articles').update(payload).eq('id', articleId!).select('*').single();

    const { data, error } = await query;

    if (!error && data) {
      return {
        article: mapRowToArticle(
          data as SupabaseArticleRecord,
          categoriesById,
          categoriesBySlug,
          authorsById,
        ),
        missingColumns,
        error: null,
      };
    }

    const missingCol = error?.message ? extractMissingArticleColumn(error.message) : null;
    if (missingCol && missingCol in payload) {
      missingColumns.push(missingCol);
      const val = payload[missingCol];
      delete payload[missingCol];
      const fallback = COLUMN_FALLBACKS[missingCol];
      if (fallback && !(fallback in payload)) {
        payload[fallback] = val;
      }
      continue;
    }

    return {
      article: null,
      missingColumns,
      error: error?.message || `Unable to ${operation} article in Supabase.`,
    };
  }

  return {
    article: null,
    missingColumns,
    error: 'Unable to align article fields with existing public.articles columns.',
  };
}

export async function createArticleInSupabase(
  input: ArticleMutationInput,
  hints: ArticlesSchemaHints,
  categories: CategoryItem[],
  authors: ArticleAuthorOption[],
): Promise<ArticleMutationResult> {
  const { actor, error: authError } = await verifyArticleActor();
  if (authError || !actor) {
    return { article: null, missingColumns: [], error: authError ?? 'Unauthorized.' };
  }

  if (!input.title.trim()) {
    return { article: null, missingColumns: [], error: 'Article headline is required.' };
  }

  const ruleCheck = enforceRoleRulesOnInput(input, actor);
  if (ruleCheck.error || !ruleCheck.sanitized) {
    return {
      article: null,
      missingColumns: [],
      error: ruleCheck.error ?? 'Insufficient permissions.',
    };
  }

  const payload = buildArticlePayload(ruleCheck.sanitized, hints, actor, true);
  return executeArticleWriteWithColumnAdaptation('insert', payload, categories, authors);
}

export async function updateArticleInSupabase(
  existingArticle: Article,
  input: ArticleMutationInput,
  hints: ArticlesSchemaHints,
  categories: CategoryItem[],
  authors: ArticleAuthorOption[],
): Promise<ArticleMutationResult> {
  const { actor, error: authError } = await verifyArticleActor();
  if (authError || !actor) {
    return { article: null, missingColumns: [], error: authError ?? 'Unauthorized.' };
  }

  if (!input.title.trim()) {
    return { article: null, missingColumns: [], error: 'Article headline is required.' };
  }

  const ruleCheck = enforceRoleRulesOnInput(input, actor, existingArticle);
  if (ruleCheck.error || !ruleCheck.sanitized) {
    return {
      article: null,
      missingColumns: [],
      error: ruleCheck.error ?? 'Insufficient permissions.',
    };
  }

  const payload = buildArticlePayload(ruleCheck.sanitized, hints, actor, false);
  return executeArticleWriteWithColumnAdaptation(
    'update',
    payload,
    categories,
    authors,
    existingArticle.id,
  );
}

export async function patchArticleEditorialFlagsInSupabase(
  existingArticle: Article,
  patch: Partial<{
    status: ArticleStatus;
    isBreaking: boolean;
    isFeaturedLead: boolean;
    isTrending: boolean;
  }>,
  hints: ArticlesSchemaHints,
  categories: CategoryItem[],
  authors: ArticleAuthorOption[],
): Promise<ArticleMutationResult> {
  const { actor, error: authError } = await verifyArticleActor();
  if (authError || !actor) {
    return { article: null, missingColumns: [], error: authError ?? 'Unauthorized.' };
  }

  if (actor.role !== 'admin' && actor.role !== 'editor') {
    return {
      article: null,
      missingColumns: [],
      error: 'Only administrators and editors can publish or change editorial placement toggles.',
    };
  }

  const dbPatch: Record<string, unknown> = {};
  if (patch.status !== undefined) {
    dbPatch.status = patch.status;
    if (patch.status === 'published' && hints.publishedAtColumn === 'published_at') {
      dbPatch.published_at = existingArticle.publishedAt || new Date().toISOString();
    }
  }
  if (patch.isBreaking !== undefined) {
    dbPatch[hints.breakingColumn || 'is_breaking'] = patch.isBreaking;
  }
  if (patch.isFeaturedLead !== undefined) {
    dbPatch[hints.featuredColumn || 'is_featured'] = patch.isFeaturedLead;
  }
  if (patch.isTrending !== undefined) {
    dbPatch[hints.trendingColumn || 'is_trending'] = patch.isTrending;
  }
  if (hints.updatedAtColumn) {
    dbPatch[hints.updatedAtColumn] = new Date().toISOString();
  }

  return executeArticleWriteWithColumnAdaptation(
    'update',
    dbPatch,
    categories,
    authors,
    existingArticle.id,
  );
}

export async function deleteArticleInSupabase(
  existingArticle: Article,
): Promise<{ error: string | null }> {
  const { actor, error: authError } = await verifyArticleActor();
  if (authError || !actor || !supabase) {
    return { error: authError ?? 'Supabase client unavailable.' };
  }

  if (
    !canStaffModifyArticle(
      actor.role,
      actor.userId,
      actor.profile.authorId,
      existingArticle,
    )
  ) {
    return {
      error:
        actor.role === 'author'
          ? 'Authors can only delete their own unpublished drafts.'
          : 'You do not have permission to delete this article.',
    };
  }

  try {
    const { error } = await supabase.from('articles').delete().eq('id', existingArticle.id);
    if (error) {
      return { error: error.message || 'Unable to delete article from Supabase.' };
    }
    return { error: null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unexpected error while deleting article.',
    };
  }
}

export async function incrementArticleViewsInSupabase(
  article: Article,
  hints: ArticlesSchemaHints,
): Promise<number | null> {
  if (!isSupabaseConfigured || !supabase || !hints.viewCountColumn) {
    return null;
  }

  const nextViews = (article.viewCount ?? 0) + 1;

  try {
    const { data, error } = await supabase
      .from('articles')
      .update({ [hints.viewCountColumn]: nextViews })
      .eq('id', article.id)
      .select(hints.viewCountColumn)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const row = data as Record<string, unknown>;
    const updated = Number(row[hints.viewCountColumn]);
    return Number.isFinite(updated) ? updated : nextViews;
  } catch {
    return null;
  }
}

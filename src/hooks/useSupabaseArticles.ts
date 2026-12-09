import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArticleMutationInput,
  ArticleMutationResult,
  ArticlesConnectionResult,
  ArticlesSchemaHints,
  createArticleInSupabase,
  deleteArticleInSupabase,
  incrementArticleViewsInSupabase,
  loadSupabaseArticlesAndAuthors,
  patchArticleEditorialFlagsInSupabase,
  updateArticleInSupabase,
} from '../services/supabaseArticlesService';
import { SupabaseConnectionStatus } from '../services/supabaseCategoriesService';
import { Article, ArticleAuthorOption, ArticleStatus, CategoryItem } from '../types';

export interface UseSupabaseArticlesState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  schemaWarnings: string[];
  articles: Article[];
  authors: ArticleAuthorOption[];
  schemaHints: ArticlesSchemaHints;
  testedAt: string | null;
  retest: () => Promise<ArticlesConnectionResult>;
  createArticle: (
    input: ArticleMutationInput,
  ) => Promise<{ ok: boolean; article: Article | null; error: string | null }>;
  updateArticle: (
    existing: Article,
    input: ArticleMutationInput,
  ) => Promise<{ ok: boolean; article: Article | null; error: string | null }>;
  toggleArticleFlag: (
    existing: Article,
    patch: Partial<{
      status: ArticleStatus;
      isBreaking: boolean;
      isFeaturedLead: boolean;
      isTrending: boolean;
    }>,
  ) => Promise<{ ok: boolean; error: string | null }>;
  deleteArticle: (existing: Article) => Promise<{ ok: boolean; error: string | null }>;
  recordArticleView: (article: Article) => Promise<void>;
}

const INITIAL_HINTS: ArticlesSchemaHints = {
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

export function useSupabaseArticles(
  categories: CategoryItem[],
): UseSupabaseArticlesState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaWarnings, setSchemaWarnings] = useState<string[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [authors, setAuthors] = useState<ArticleAuthorOption[]>([]);
  const [schemaHints, setSchemaHints] = useState<ArticlesSchemaHints>(INITIAL_HINTS);
  const [testedAt, setTestedAt] = useState<string | null>(null);
  const categoriesRef = useRef<CategoryItem[]>(categories);
  categoriesRef.current = categories;

  const mergeMissingColumnWarnings = useCallback((missing: string[]) => {
    if (missing.length === 0) return;
    setSchemaWarnings((prev) => Array.from(new Set([...prev, ...missing])));
  }, []);

  const runReadTest = useCallback(async (): Promise<ArticlesConnectionResult> => {
    setLoading(true);
    setStatus('loading');
    setError(null);

    const result = await loadSupabaseArticlesAndAuthors(categoriesRef.current);

    setStatus(result.status);
    setArticles(result.articles);
    setAuthors(result.authors);
    setSchemaHints(result.schemaHints);
    setSchemaWarnings(result.schemaWarnings);
    setError(result.error);
    setTestedAt(result.testedAt);
    setLoading(false);

    return result;
  }, []);

  useEffect(() => {
    let active = true;

    const execute = async () => {
      const result = await loadSupabaseArticlesAndAuthors(categoriesRef.current);
      if (!active) return;

      setStatus(result.status);
      setArticles(result.articles);
      setAuthors(result.authors);
      setSchemaHints(result.schemaHints);
      setSchemaWarnings(result.schemaWarnings);
      setError(result.error);
      setTestedAt(result.testedAt);
      setLoading(false);
    };

    void execute();

    return () => {
      active = false;
    };
  }, []);

  const applyMutationResult = useCallback(
    (res: ArticleMutationResult, existingId?: string) => {
      mergeMissingColumnWarnings(res.missingColumns);
      if (res.error || !res.article) {
        return {
          ok: false,
          article: null,
          error: res.error ?? 'Article operation failed.',
        };
      }
      const saved = res.article;
      setArticles((prev) => {
        const base = existingId
          ? prev.map((a) => (a.id === existingId ? saved : a))
          : [saved, ...prev];
        if (saved.isFeaturedLead) {
          return base.map((a) =>
            a.id === saved.id ? a : { ...a, isFeaturedLead: false },
          );
        }
        return base;
      });
      return { ok: true, article: saved, error: null };
    },
    [mergeMissingColumnWarnings],
  );

  const createArticle = useCallback(
    async (input: ArticleMutationInput) => {
      setMutating(true);
      const res = await createArticleInSupabase(
        input,
        schemaHints,
        categoriesRef.current,
        authors,
      );
      setMutating(false);
      return applyMutationResult(res);
    },
    [applyMutationResult, authors, schemaHints],
  );

  const updateArticle = useCallback(
    async (existing: Article, input: ArticleMutationInput) => {
      setMutating(true);
      const res = await updateArticleInSupabase(
        existing,
        input,
        schemaHints,
        categoriesRef.current,
        authors,
      );
      setMutating(false);
      return applyMutationResult(res, existing.id);
    },
    [applyMutationResult, authors, schemaHints],
  );

  const toggleArticleFlag = useCallback(
    async (
      existing: Article,
      patch: Partial<{
        status: ArticleStatus;
        isBreaking: boolean;
        isFeaturedLead: boolean;
        isTrending: boolean;
      }>,
    ) => {
      setMutating(true);
      const res = await patchArticleEditorialFlagsInSupabase(
        existing,
        patch,
        schemaHints,
        categoriesRef.current,
        authors,
      );
      setMutating(false);
      const applied = applyMutationResult(res, existing.id);
      return { ok: applied.ok, error: applied.error };
    },
    [applyMutationResult, authors, schemaHints],
  );

  const deleteArticle = useCallback(async (existing: Article) => {
    setMutating(true);
    const res = await deleteArticleInSupabase(existing);
    if (res.error) {
      setMutating(false);
      return { ok: false, error: res.error };
    }
    setArticles((prev) => prev.filter((a) => a.id !== existing.id));
    setMutating(false);
    return { ok: true, error: null };
  }, []);

  const recordArticleView = useCallback(
    async (article: Article) => {
      if (status !== 'connected') return;
      if (typeof window !== 'undefined') {
        const storageKey = `gnh_viewed_${article.id}`;
        if (window.sessionStorage.getItem(storageKey)) return;
        window.sessionStorage.setItem(storageKey, '1');
      }
      const nextViews = await incrementArticleViewsInSupabase(article, schemaHints);
      if (nextViews !== null) {
        setArticles((prev) =>
          prev.map((a) => (a.id === article.id ? { ...a, viewCount: nextViews } : a)),
        );
      }
    },
    [schemaHints, status],
  );

  return {
    status,
    loading,
    mutating,
    error,
    schemaWarnings,
    articles,
    authors,
    schemaHints,
    testedAt,
    retest: runReadTest,
    createArticle,
    updateArticle,
    toggleArticleFlag,
    deleteArticle,
    recordArticleView,
  };
}

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Lock,
  LogOut,
  Megaphone,
  Music,
  Pencil,
  PenTool,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  Calendar,
  Video,
  Inbox,
  X,
} from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { useSupabaseAuth } from '../hooks/useSupabaseAuth';
import { formatEditorialDate, slugify } from '../services/contentRepository';
import {
  ArticleMutationInput,
  canStaffModifyArticle,
} from '../services/supabaseArticlesService';
import { StaffRole } from '../services/supabaseAuthService';
import { blocksToCleanHtml } from '../utils/articleContent';
import { Article, ArticleStatus } from '../types';
import { AdminArticleForm } from '../components/admin/AdminArticleForm';
import { AdminAuthorsTab } from '../components/admin/AdminAuthorsTab';
import { AdminAdsTab, AdminArtistsTab, AdminCategoriesTab, AdminEventsTab, AdminReleasesTab, AdminVideosAndChartsTab } from '../components/admin/AdminCatalogTabs';
import { ContactMessage, testAndFetchContactMessages, updateContactMessageStatusInSupabase, deleteContactMessageInSupabase } from '../services/supabaseContactService';

type AdminTab =
  | 'overview'
  | 'articles'
  | 'authors'
  | 'categories'
  | 'releases'
  | 'artists'
  | 'events'
  | 'videos'
  | 'ads'
  | 'submissions';

type ArticleSortOption = 'date_desc' | 'date_asc' | 'views_desc' | 'title_asc';

export const AdminPage: React.FC = () => {
  const {
    data,
    supabaseCategoriesState,
    supabaseAdsState,
    supabaseArticlesState,
    supabaseMusicState,
    supabaseEventsState,
    supabaseArtistsState,
    supabaseAuthorsState,
    supabaseVideosState,
    authorsDirectory,
    upsertArticle,
    updateSubmissionStatus,
    deleteSubmission,
    removeSubscriber,
    updateSettings,
    resetDemoData,
  } = usePublication();

  const auth = useSupabaseAuth();
  const isAdmin = auth.role === 'admin';
  const isEditorOrAdmin = auth.role === 'admin' || auth.role === 'editor';
  const isAuthor = auth.role === 'author';

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [composingArticle, setComposingArticle] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const [articleSearch, setArticleSearch] = useState<string>('');
  const [articleSort, setArticleSort] = useState<ArticleSortOption>('date_desc');
  const [confirmDeleteArticleId, setConfirmDeleteArticleId] = useState<string | null>(null);
  const [articleFeedback, setArticleFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [articleFormError, setArticleFormError] = useState<string | null>(null);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [contactMessagesLoading, setContactMessagesLoading] = useState(true);

  const loadContactMessages = async () => {
    setContactMessagesLoading(true);
    const res = await testAndFetchContactMessages();
    setContactMessages(res.messages);
    setContactMessagesLoading(false);
  };

  useEffect(() => {
    void loadContactMessages();
  }, []);

  const handleUpdateContactStatus = async (id: string, status: ContactMessage['status']) => {
    const res = await updateContactMessageStatusInSupabase(id, status);
    if (res.ok) {
      void loadContactMessages();
    } else {
      setArticleFeedback({ type: 'error', text: res.error || 'Failed to update contact message status.' });
    }
  };

  const handleDeleteContactMessage = async (id: string) => {
    const res = await deleteContactMessageInSupabase(id);
    if (res.ok) {
      void loadContactMessages();
    } else {
      setArticleFeedback({ type: 'error', text: res.error || 'Failed to delete contact message.' });
    }
  };

  const [tagline, setTagline] = useState(data.settings.tagline);
  const [editorialEmail, setEditorialEmail] = useState(data.settings.editorialEmail);
  const [advertisingEmail, setAdvertisingEmail] = useState(data.settings.advertisingEmail);

  useEffect(() => {
    if (isAuthor && tab !== 'overview' && tab !== 'articles') {
      setTab('articles');
    }
  }, [isAuthor, tab]);

  const authorFilterOptions = useMemo(() => {
    const names = new Set<string>();
    data.articles.forEach((a) => {
      if (a.authorName.trim()) names.add(a.authorName.trim());
    });
    authorsDirectory.forEach((au) => {
      if (au.name.trim()) names.add(au.name.trim());
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [data.articles, authorsDirectory]);

  const filteredArticles = useMemo(() => {
    const query = articleSearch.trim().toLowerCase();
    const base = data.articles.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && a.categorySlug !== categoryFilter) return false;
      if (authorFilter !== 'all' && a.authorName !== authorFilter) return false;
      if (query) {
        const hay = `${a.title} ${a.slug} ${a.excerpt} ${a.authorName} ${a.categoryName}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...base].sort((a, b) => {
      if (articleSort === 'date_asc') {
        return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
      }
      if (articleSort === 'views_desc') {
        return (b.viewCount ?? 0) - (a.viewCount ?? 0);
      }
      if (articleSort === 'title_asc') {
        return a.title.localeCompare(b.title);
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  }, [articleSearch, articleSort, authorFilter, categoryFilter, data.articles, statusFilter]);

  const handleSaveArticle = async (input: ArticleMutationInput) => {
    setArticleFormError(null);
    setArticleFeedback(null);

    if (editingArticle) {
      const res = await supabaseArticlesState.updateArticle(editingArticle, input);
      if (!res.ok) {
        setArticleFormError(res.error || 'Unable to update article in Supabase.');
        return;
      }
      setArticleFeedback({
        type: 'success',
        text: `Story "${input.title}" updated in Supabase.`,
      });
    } else {
      const res = await supabaseArticlesState.createArticle(input);
      if (!res.ok) {
        setArticleFormError(res.error || 'Unable to create article in Supabase.');
        return;
      }
      setArticleFeedback({
        type: 'success',
        text: `Story "${input.title}" saved to Supabase (${res.article?.status ?? input.status}).`,
      });
    }

    setComposingArticle(false);
    setEditingArticle(undefined);
  };

  const handleToggleArticleFlag = async (
    article: Article,
    patch: Partial<{
      status: ArticleStatus;
      isBreaking: boolean;
      isFeaturedLead: boolean;
      isTrending: boolean;
    }>,
  ) => {
    setArticleFeedback(null);
    const res = await supabaseArticlesState.toggleArticleFlag(article, patch);
    if (!res.ok) {
      setArticleFeedback({
        type: 'error',
        text: res.error || 'Unable to update article status or flag.',
      });
    } else {
      setArticleFeedback({
        type: 'success',
        text: `Updated "${article.title}" in Supabase.`,
      });
    }
  };

  const handleDeleteArticle = async (article: Article) => {
    setArticleFeedback(null);
    const res = await supabaseArticlesState.deleteArticle(article);
    setConfirmDeleteArticleId(null);
    if (!res.ok) {
      setArticleFeedback({
        type: 'error',
        text: res.error || 'Unable to delete article.',
      });
    } else {
      setArticleFeedback({
        type: 'success',
        text: `Deleted "${article.title}" from Supabase.`,
      });
    }
  };

  const handleConvertSubmissionToDraft = async (subId: string) => {
    const sub = data.submissions.find((s) => s.id === subId);
    if (!sub) return;
    const fallbackCat = data.categories[0] || { id: '', slug: 'gospel-news', name: 'Gospel News' };
    const cat =
      sub.submissionType === 'Music Release'
        ? data.categories.find((c) => c.slug === 'gospel-music') || fallbackCat
        : sub.submissionType === 'Event Announcement'
          ? data.categories.find((c) => c.slug === 'events-reviews') || fallbackCat
          : sub.submissionType === 'Interview Request'
            ? data.categories.find((c) => c.slug === 'interviews') || fallbackCat
            : fallbackCat;

    const draftBlocks = [
      { type: 'paragraph' as const, text: sub.details },
      ...(sub.mediaUrl
        ? [{ type: 'paragraph' as const, text: `Media reference: [Open Link](${sub.mediaUrl})` }]
        : []),
    ];

    if (supabaseArticlesState.status === 'connected') {
      const res = await supabaseArticlesState.createArticle({
        slug: slugify(sub.title),
        title: sub.title,
        subtitle: `${sub.submissionType} submitted by ${sub.contactName} (${sub.organizationOrLabel})`,
        excerpt: sub.details.slice(0, 180),
        contentHtml: blocksToCleanHtml(draftBlocks),
        blocks: draftBlocks,
        categoryId: cat.id || undefined,
        categorySlug: cat.slug,
        categoryName: cat.name,
        authorId: auth.profile?.authorId || undefined,
        authorName: auth.profile?.fullName || 'GNH Editorial Desk',
        authorRole: 'Submissions Review',
        authorBio: 'Prepared from an external submission received through the GNH Story Desk.',
        publishedAt: new Date().toISOString(),
        readTimeMinutes: 4,
        featuredImage: '/src/assets/images/hero_gospel_worship_1796586508979.jpg',
        featuredImageCaption: `${sub.organizationOrLabel} — ${sub.country}`,
        tags: [sub.country, sub.submissionType],
        status: 'draft',
        isBreaking: false,
        isFeaturedLead: false,
        isFeaturedSecondary: false,
        isTopStory: false,
        isTrending: false,
      });
      updateSubmissionStatus(sub.id, 'Under Consideration');
      setTab('articles');
      if (res.ok && res.article) {
        setEditingArticle(res.article);
        setComposingArticle(true);
      } else {
        setArticleFeedback({
          type: 'error',
          text: res.error || 'Could not convert submission to Supabase draft.',
        });
      }
      return;
    }

    const created = upsertArticle({
      slug: slugify(sub.title),
      title: sub.title,
      subtitle: `${sub.submissionType} submitted by ${sub.contactName} (${sub.organizationOrLabel})`,
      excerpt: sub.details.slice(0, 180),
      categorySlug: cat.slug,
      categoryName: cat.name,
      authorName: 'GNH Editorial Desk',
      authorRole: 'Submissions Review',
      authorBio: 'Prepared from an external submission received through the GNH Story Desk.',
      publishedAt: new Date().toISOString(),
      readTimeMinutes: 4,
      featuredImage: '/src/assets/images/hero_gospel_worship_1796586508979.jpg',
      featuredImageCaption: `${sub.organizationOrLabel} — ${sub.country}`,
      tags: [sub.country, sub.submissionType],
      blocks: draftBlocks,
      status: 'draft',
      isBreaking: false,
      isFeaturedLead: false,
      isFeaturedSecondary: false,
      isTopStory: false,
      sampleReadScore: 50,
    });
    updateSubmissionStatus(sub.id, 'Under Consideration');
    setTab('articles');
    setEditingArticle(created);
    setComposingArticle(true);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...data.settings,
      tagline: tagline.trim() || data.settings.tagline,
      editorialEmail: editorialEmail.trim() || data.settings.editorialEmail,
      advertisingEmail: advertisingEmail.trim() || data.settings.advertisingEmail,
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2500);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await auth.signIn(loginEmail, loginPassword);
    if (ok) {
      setLoginPassword('');
      void supabaseCategoriesState.retest();
      void supabaseArticlesState.retest();
      void supabaseAdsState.retest();
      void supabaseMusicState.retest();
      void supabaseEventsState.retest();
      void supabaseArtistsState.retest();
      void supabaseAuthorsState.retest();
      void supabaseVideosState.retest();
    }
  };

  const navButtons: {
    key: AdminTab;
    label: string;
    icon: React.ReactNode;
    roles?: StaffRole[];
  }[] = [
    { key: 'overview', label: 'Overview', icon: <Layers className="w-4 h-4" /> },
    {
      key: 'articles',
      label: `Articles (${data.articles.length})`,
      icon: <FileText className="w-4 h-4" />,
    },
    {
      key: 'authors',
      label: `Authors (${supabaseAuthorsState.status !== 'unconfigured' ? supabaseAuthorsState.authors.length : authorsDirectory.length})`,
      icon: <PenTool className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
    {
      key: 'categories',
      label: `Categories (${supabaseCategoriesState.categories.length})`,
      icon: <Layers className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
    {
      key: 'releases',
      label: `Music (${supabaseMusicState.status !== 'unconfigured' ? supabaseMusicState.releases.length : data.releases.length})`,
      icon: <Music className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
    {
      key: 'artists',
      label: `Artists (${supabaseArtistsState.status !== 'unconfigured' ? supabaseArtistsState.artists.length : data.artists.length})`,
      icon: <Users className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
    {
      key: 'events',
      label: `Events (${supabaseEventsState.status !== 'unconfigured' ? supabaseEventsState.events.length : data.events.length})`,
      icon: <Calendar className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
    {
      key: 'videos',
      label: `Videos (${supabaseVideosState.status !== 'unconfigured' ? supabaseVideosState.videos.length : data.videos.length}) & Charts`,
      icon: <Video className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
    {
      key: 'ads',
      label: `Ads & Enquiries (${data.ads.length})`,
      icon: <Megaphone className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
    {
      key: 'submissions',
      label: 'Inbox & Subscribers',
      icon: <Inbox className="w-4 h-4" />,
      roles: ['admin', 'editor'],
    },
  ];

  const visibleNavButtons = navButtons.filter(
    (btn) => !btn.roles || (auth.role !== null && btn.roles.includes(auth.role)),
  );

  if (auth.initializing) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#E4E0D8] border-t-2 border-t-[#8B1E2D] p-8 text-center space-y-3">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Gospel News House · Editorial Desk
          </p>
          <h1 className="font-editorial text-2xl font-bold text-[#161513]">
            Verifying Staff Session
          </h1>
          <p className="text-xs text-[#5C5852]">
            Checking your Supabase authentication session and staff permissions in{' '}
            <code className="font-mono text-[#161513]">public.profiles</code>...
          </p>
        </div>
      </div>
    );
  }

  if (!auth.user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="bg-white border border-[#E4E0D8] border-t-2 border-t-[#8B1E2D] p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-[#E4E0D8]">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Gospel News House · Protected Desk</span>
            </p>
            <h1 className="mt-2 font-editorial text-3xl font-bold text-[#161513]">
              Editorial Staff Sign In
            </h1>
            <p className="mt-1.5 text-xs text-[#5C5852]">
              Sign in with your Supabase administrator or editor credentials to manage editorial
              sections and categories.
            </p>
          </div>

          {auth.successMessage && (
            <div
              role="status"
              className="px-4 py-3 border border-[#161513] bg-[#FAF8F4] text-xs text-[#161513]"
            >
              {auth.successMessage}
            </div>
          )}

          {auth.error && (
            <div
              role="alert"
              className="px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
            >
              {auth.error}
            </div>
          )}

          <form onSubmit={(e) => void handleSignInSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="gnh-admin-email"
                className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1.5"
              >
                Staff Email Address
              </label>
              <input
                id="gnh-admin-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="editor@gospelnewshouse.com"
                className="w-full border border-[#E4E0D8] px-3 py-2.5 text-sm focus:border-[#161513] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="gnh-admin-password"
                className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="gnh-admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full border border-[#E4E0D8] px-3 py-2.5 pr-10 text-sm focus:border-[#161513] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C5852] hover:text-[#161513]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={auth.submitting || !auth.configured}
                className="bg-[#8B1E2D] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#6E1522] disabled:opacity-50"
              >
                {auth.submitting ? 'Signing In...' : 'Sign In to Desk'}
              </button>
              <Link
                to="/"
                className="text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852] hover:text-[#161513]"
              >
                Back to Front Page
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (!auth.isAuthorized) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="bg-white border border-[#E4E0D8] border-t-2 border-t-[#8B1E2D] p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3 pb-4 border-b border-[#E4E0D8]">
            <ShieldAlert className="w-5 h-5 text-[#8B1E2D] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D]">
                Authorization Required
              </p>
              <h1 className="mt-1 font-editorial text-2xl font-bold text-[#161513]">
                Editorial Access Restricted
              </h1>
            </div>
          </div>

          <p className="text-xs text-[#5C5852] leading-relaxed">
            Signed in as <strong className="text-[#161513]">{auth.user.email}</strong>. Verified
            profile role:{' '}
            <code className="font-mono text-[#8B1E2D]">
              {auth.profile?.role ?? 'unassigned'}
            </code>
            .
          </p>

          {auth.error && (
            <div
              role="alert"
              className="px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
            >
              {auth.error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void auth.refreshProfile()}
              className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:border-[#161513]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Role Check</span>
            </button>
            <button
              type="button"
              disabled={auth.submitting}
              onClick={() => void auth.signOut()}
              className="inline-flex items-center gap-1.5 bg-[#161513] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Admin Masthead */}
      <header className="pb-6 border-b-2 border-[#161513] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Gospel News House · Editorial Administration
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-bold text-[#161513]">
            Publication Desk &amp; Content Manager
          </h1>
          <p className="mt-2 text-xs text-[#5C5852] max-w-2xl">
            Signed in as{' '}
            <strong className="text-[#161513]">
              {auth.profile?.fullName || auth.user.email}
            </strong>{' '}
            · Role:{' '}
            <span className="font-mono uppercase text-[#8B1E2D] font-semibold">
              {auth.role}
            </span>
            . Articles, categories, and advertisements are live-synced with Supabase{' '}
            <code className="font-mono text-[#161513]">public.articles</code>,{' '}
            <code className="font-mono text-[#161513]">public.categories</code> &amp;{' '}
            <code className="font-mono text-[#161513]">public.advertisements</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/"
            className="border border-[#E4E0D8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:border-[#161513]"
          >
            View Live Site
          </Link>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setComposingArticle(false);
                setEditingArticle(undefined);
              }}
              className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#5C5852] hover:text-[#8B1E2D]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setTab('articles');
              setEditingArticle(undefined);
              setComposingArticle(true);
            }}
            className="inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Article</span>
          </button>
          <button
            type="button"
            disabled={auth.submitting}
            onClick={() => void auth.signOut()}
            className="inline-flex items-center gap-1.5 border border-[#161513] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#161513] hover:bg-[#161513] hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Admin Navigation Tabs */}
      <nav
        aria-label="Admin sections"
        className="mt-6 flex flex-wrap gap-1.5 pb-4 border-b border-[#E4E0D8]"
      >
        {visibleNavButtons.map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => {
              setTab(btn.key);
              setComposingArticle(false);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.1em] border transition-colors ${
              tab === btn.key
                ? 'bg-[#161513] text-white border-[#161513]'
                : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
            }`}
          >
            {btn.icon}
            <span>{btn.label}</span>
          </button>
        ))}
      </nav>

      {/* Tab Content */}
      <div className="mt-8">
        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  label: 'Published Articles',
                  value: data.articles.filter((a) => a.status === 'published').length,
                  note: `${data.articles.filter((a) => a.status !== 'published').length} draft/scheduled`,
                },
                {
                  label: 'Breaking Stories',
                  value: data.articles.filter((a) => a.isBreaking && a.status === 'published').length,
                  note: 'Active on ticker',
                },
                {
                  label: 'Music & Artists',
                  value: data.releases.length + data.artists.length,
                  note: `${data.releases.length} releases · ${data.artists.length} profiles`,
                },
                {
                  label: 'Inbox & Subscribers',
                  value: data.submissions.length + data.subscribers.length,
                  note: `${data.submissions.length} submissions · ${data.subscribers.length} subscribers`,
                },
              ].map((stat) => (
                <div key={stat.label} className="bg-white border border-[#E4E0D8] p-5">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-editorial text-4xl font-bold text-[#161513] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-[#8B1E2D]">{stat.note}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E4E0D8] p-6">
                <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
                  Recent Editorial Queue
                </h2>
                <div className="divide-y divide-[#E4E0D8]">
                  {data.articles.slice(0, 5).map((art) => (
                    <div key={art.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D]">
                          {art.status} · {art.categoryName}
                        </p>
                        <p className="font-editorial text-base font-bold text-[#161513] truncate">
                          {art.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTab('articles');
                          setEditingArticle(art);
                          setComposingArticle(true);
                        }}
                        className="shrink-0 border border-[#E4E0D8] px-3 py-1.5 text-xs font-mono uppercase hover:border-[#161513]"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Publication Settings (Admin Only) */}
              {isAdmin ? (
                <form
                  onSubmit={handleSaveSettings}
                  className="lg:col-span-5 bg-white border border-[#E4E0D8] p-6 space-y-4"
                >
                  <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
                    Publication Masthead Settings
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                      Top Bar Tagline
                    </label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                      Editorial Email
                    </label>
                    <input
                      type="email"
                      value={editorialEmail}
                      onChange={(e) => setEditorialEmail(e.target.value)}
                      className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                      Advertising Email
                    </label>
                    <input
                      type="email"
                      value={advertisingEmail}
                      onChange={(e) => setAdvertisingEmail(e.target.value)}
                      className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="submit"
                      className="bg-[#161513] text-white px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
                    >
                      Update Masthead
                    </button>
                    {settingsSaved && (
                      <span className="text-xs font-mono text-[#8B1E2D]">Saved!</span>
                    )}
                  </div>
                </form>
              ) : (
                <div className="lg:col-span-5 bg-white border border-[#E4E0D8] p-6 space-y-3">
                  <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
                    {isAuthor ? 'Author Desk Permissions' : 'Editorial Role Permissions'}
                  </h2>
                  <p className="text-xs text-[#5C5852] leading-relaxed">
                    {isAuthor ? (
                      <>
                        You are signed in with the{' '}
                        <strong className="text-[#161513]">author</strong> role. You can write and
                        manage your own story drafts and upload article photography to{' '}
                        <code className="font-mono text-[#161513]">gnh-media</code>. Publishing,
                        scheduling, and featured story placement are handled by editors and
                        administrators.
                      </>
                    ) : (
                      <>
                        You are signed in with the{' '}
                        <strong className="text-[#161513]">editor</strong> role. You can manage
                        articles, publishing workflows, live Supabase categories, music releases,
                        artists, events, videos, charts, advertisements, and submissions.
                        Publication masthead settings and demo reset tools are restricted to
                        administrators.
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ARTICLES (SUPABASE public.articles) */}
        {tab === 'articles' && (
          <div className="space-y-5">
            {articleFeedback && (
              <div
                role="status"
                className={`flex items-center justify-between gap-4 px-4 py-3 border text-xs ${
                  articleFeedback.type === 'success'
                    ? 'bg-[#FAF8F4] border-[#161513] text-[#161513]'
                    : 'bg-[#FFF5F5] border-[#8B1E2D] text-[#8B1E2D]'
                }`}
              >
                <span>{articleFeedback.text}</span>
                <button
                  type="button"
                  onClick={() => setArticleFeedback(null)}
                  className="text-[11px] font-mono uppercase underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {supabaseArticlesState.error && (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
              >
                <span>
                  <strong className="font-semibold uppercase tracking-[0.08em]">
                    Supabase Articles Error:
                  </strong>{' '}
                  {supabaseArticlesState.error}
                </span>
                <button
                  type="button"
                  onClick={() => void supabaseArticlesState.retest()}
                  disabled={supabaseArticlesState.loading}
                  className="border border-[#8B1E2D] bg-white px-3 py-1.5 text-[11px] font-mono uppercase text-[#8B1E2D] hover:bg-[#8B1E2D] hover:text-white transition-colors shrink-0"
                >
                  {supabaseArticlesState.loading ? 'Retrying...' : 'Retry Load'}
                </button>
              </div>
            )}

            {supabaseArticlesState.schemaWarnings.length > 0 && (
              <div className="px-4 py-3 border border-[#D7B36A] bg-[#FAF8F4] text-xs text-[#43403B] flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#8B1E2D] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#161513]">Database Schema Notice:</strong> The
                  following optional columns were not found on{' '}
                  <code className="font-mono">public.articles</code>:{' '}
                  <code className="font-mono text-[#8B1E2D]">
                    {supabaseArticlesState.schemaWarnings.join(', ')}
                  </code>
                  . Core article saving continues cleanly without altering your schema.
                </span>
              </div>
            )}

            {composingArticle ? (
              <AdminArticleForm
                initial={editingArticle}
                categories={data.categories}
                authors={authorsDirectory}
                userRole={auth.role}
                defaultAuthorName={auth.profile?.fullName}
                defaultAuthorId={auth.profile?.authorId}
                saving={supabaseArticlesState.mutating}
                serverError={articleFormError}
                onSave={handleSaveArticle}
                onCancel={() => {
                  setComposingArticle(false);
                  setEditingArticle(undefined);
                  setArticleFormError(null);
                }}
              />
            ) : (
              <>
                {/* Newsroom Controls & Filter Bar */}
                <div className="bg-white border border-[#E4E0D8] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(['all', 'published', 'draft', 'scheduled', 'archived'] as const).map(
                        (st) => {
                          const count =
                            st === 'all'
                              ? data.articles.length
                              : data.articles.filter((a) => a.status === st).length;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStatusFilter(st)}
                              className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] border ${
                                statusFilter === st
                                  ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                                  : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                              }`}
                            >
                              {st} ({count})
                            </button>
                          );
                        },
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void supabaseArticlesState.retest()}
                        disabled={supabaseArticlesState.loading || supabaseArticlesState.mutating}
                        className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono uppercase hover:border-[#161513] disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            supabaseArticlesState.loading ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Refresh</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingArticle(undefined);
                          setArticleFormError(null);
                          setComposingArticle(true);
                        }}
                        className="inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAuthor ? 'New Draft' : 'Compose Story'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Search, Category, Author & Sort Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-3 border-t border-[#E4E0D8]">
                    <div className="lg:col-span-5 relative">
                      <Search className="w-3.5 h-3.5 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={articleSearch}
                        onChange={(e) => setArticleSearch(e.target.value)}
                        placeholder="Search headline, slug, excerpt, or author..."
                        className="w-full border border-[#E4E0D8] pl-9 pr-3 py-2 text-xs focus:border-[#161513] focus:outline-none"
                      />
                    </div>
                    <select
                      aria-label="Filter by category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="lg:col-span-3 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
                    >
                      <option value="all">All Categories</option>
                      {data.categories.map((cat) => (
                        <option key={cat.id} value={cat.slug}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by author"
                      value={authorFilter}
                      onChange={(e) => setAuthorFilter(e.target.value)}
                      className="lg:col-span-2 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
                    >
                      <option value="all">All Authors</option>
                      {authorFilterOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Sort articles"
                      value={articleSort}
                      onChange={(e) => setArticleSort(e.target.value as ArticleSortOption)}
                      className="lg:col-span-2 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
                    >
                      <option value="date_desc">Date: Newest</option>
                      <option value="date_asc">Date: Oldest</option>
                      <option value="views_desc">Most Viewed</option>
                      <option value="title_asc">Title: A–Z</option>
                    </select>
                  </div>
                </div>

                {/* Articles List */}
                <div className="bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
                  {supabaseArticlesState.loading ? (
                    <div className="p-8 text-center text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                      Loading newsroom articles from Supabase...
                    </div>
                  ) : filteredArticles.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#5C5852]">
                      No articles match the current search or filters.
                    </div>
                  ) : (
                    filteredArticles.map((article) => {
                      const canEdit = canStaffModifyArticle(
                        auth.role,
                        auth.user?.id,
                        auth.profile?.authorId,
                        article,
                      );
                      return (
                        <div
                          key={article.id}
                          className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            {article.featuredImage &&
                              !article.featuredImage.startsWith('artwork:') && (
                                <div className="w-24 h-16 shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] hidden sm:block">
                                  <img
                                    src={article.featuredImage}
                                    alt={article.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                            <div className="min-w-0">
                              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                                <span
                                  className={`font-semibold ${
                                    article.status === 'published'
                                      ? 'text-[#8B1E2D]'
                                      : 'text-[#161513]'
                                  }`}
                                >
                                  {article.status}
                                </span>{' '}
                                · {article.categoryName} · {article.authorName} ·{' '}
                                {article.status === 'scheduled' && article.scheduledAt
                                  ? `Scheduled ${formatEditorialDate(article.scheduledAt)}`
                                  : formatEditorialDate(article.publishedAt)}{' '}
                                · {article.viewCount ?? 0} views
                              </p>
                              <h3 className="mt-1 font-editorial text-xl font-bold text-[#161513]">
                                {article.title}
                              </h3>
                              <p className="text-[11px] font-mono text-[#5C5852] truncate">
                                /article/{article.slug}
                              </p>

                              {isEditorOrAdmin && (
                                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                                  <button
                                    type="button"
                                    disabled={supabaseArticlesState.mutating}
                                    onClick={() =>
                                      void handleToggleArticleFlag(article, {
                                        status:
                                          article.status === 'published' ? 'draft' : 'published',
                                      })
                                    }
                                    className={`px-2.5 py-1 border font-mono uppercase ${
                                      article.status === 'published'
                                        ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                                        : 'bg-white border-[#E4E0D8] text-[#161513] hover:border-[#8B1E2D]'
                                    }`}
                                  >
                                    {article.status === 'published' ? 'Published' : 'Publish'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={supabaseArticlesState.mutating}
                                    onClick={() =>
                                      void handleToggleArticleFlag(article, {
                                        isFeaturedLead: !article.isFeaturedLead,
                                      })
                                    }
                                    className={`px-2.5 py-1 border font-mono uppercase ${
                                      article.isFeaturedLead
                                        ? 'bg-[#161513] text-white border-[#161513]'
                                        : 'bg-[#FAF8F4] border-[#E4E0D8] text-[#5C5852]'
                                    }`}
                                  >
                                    Featured
                                  </button>
                                  <button
                                    type="button"
                                    disabled={supabaseArticlesState.mutating}
                                    onClick={() =>
                                      void handleToggleArticleFlag(article, {
                                        isBreaking: !article.isBreaking,
                                      })
                                    }
                                    className={`px-2.5 py-1 border font-mono uppercase ${
                                      article.isBreaking
                                        ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                                        : 'bg-[#FAF8F4] border-[#E4E0D8] text-[#5C5852]'
                                    }`}
                                  >
                                    Breaking
                                  </button>
                                  <button
                                    type="button"
                                    disabled={supabaseArticlesState.mutating}
                                    onClick={() =>
                                      void handleToggleArticleFlag(article, {
                                        isTrending: !(article.isTrending ?? article.isTopStory),
                                      })
                                    }
                                    className={`px-2.5 py-1 border font-mono uppercase ${
                                      article.isTrending || article.isTopStory
                                        ? 'bg-[#161513] text-white border-[#161513]'
                                        : 'bg-[#FAF8F4] border-[#E4E0D8] text-[#5C5852]'
                                    }`}
                                  >
                                    Trending
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {article.status === 'published' && (
                              <Link
                                to={`/article/${article.slug}`}
                                className="border border-[#E4E0D8] px-3 py-1.5 text-xs hover:border-[#161513]"
                              >
                                Preview
                              </Link>
                            )}
                            <button
                              type="button"
                              disabled={!canEdit || supabaseArticlesState.mutating}
                              title={
                                canEdit
                                  ? 'Edit story'
                                  : 'Authors can only edit their own unpublished drafts'
                              }
                              onClick={() => {
                                setEditingArticle(article);
                                setArticleFormError(null);
                                setComposingArticle(true);
                              }}
                              className="p-2 border border-[#E4E0D8] hover:border-[#161513] disabled:opacity-35 disabled:cursor-not-allowed"
                              aria-label={`Edit ${article.title}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteArticleId === article.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={supabaseArticlesState.mutating}
                                  onClick={() => void handleDeleteArticle(article)}
                                  aria-label={`Confirm delete ${article.title}`}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 border border-[#8B1E2D] bg-[#8B1E2D] text-white text-[10px] font-mono uppercase"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Confirm</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={supabaseArticlesState.mutating}
                                  onClick={() => setConfirmDeleteArticleId(null)}
                                  aria-label="Cancel delete"
                                  className="p-1.5 border border-[#E4E0D8] text-[#5C5852]"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={!canEdit || supabaseArticlesState.mutating}
                                title={
                                  canEdit
                                    ? 'Delete story'
                                    : 'Authors can only delete their own unpublished drafts'
                                }
                                onClick={() => setConfirmDeleteArticleId(article.id)}
                                className="p-2 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D] disabled:opacity-35 disabled:cursor-not-allowed"
                                aria-label={`Delete ${article.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'authors' && isEditorOrAdmin && <AdminAuthorsTab />}
        {tab === 'categories' && isEditorOrAdmin && <AdminCategoriesTab />}
        {tab === 'releases' && isEditorOrAdmin && <AdminReleasesTab />}
        {tab === 'artists' && isEditorOrAdmin && <AdminArtistsTab />}
        {tab === 'events' && isEditorOrAdmin && <AdminEventsTab />}
        {tab === 'videos' && isEditorOrAdmin && <AdminVideosAndChartsTab />}
        {tab === 'ads' && isEditorOrAdmin && <AdminAdsTab />}

        {/* SUBMISSIONS & SUBSCRIBERS */}
        {tab === 'submissions' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 bg-white border border-[#E4E0D8] p-6">
              <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
                Submitted Stories &amp; Releases ({data.submissions.length})
              </h2>
              <div className="divide-y divide-[#E4E0D8]">
                {data.submissions.map((sub) => (
                  <div key={sub.id} className="py-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                          {sub.submissionType} · {sub.country} · {sub.status}
                        </p>
                        <h3 className="font-editorial text-lg font-bold text-[#161513]">
                          {sub.title}
                        </h3>
                        <p className="text-xs text-[#5C5852]">
                          {sub.contactName} ({sub.contactEmail}) · {sub.organizationOrLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteSubmission(sub.id)}
                        className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D]"
                        aria-label="Delete submission"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#43403B] leading-relaxed">{sub.details}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleConvertSubmissionToDraft(sub.id)}
                        className="bg-[#161513] text-white px-3 py-1.5 text-[11px] font-mono uppercase hover:bg-[#8B1E2D]"
                      >
                        Convert to Draft Article
                      </button>
                      {(['Pending Review', 'Under Consideration', 'Approved', 'Rejected', 'Published'] as const).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateSubmissionStatus(sub.id, st)}
                            className={`px-2.5 py-1 border text-[11px] font-mono ${
                              sub.status === st
                                ? 'border-[#8B1E2D] text-[#8B1E2D]'
                                : 'border-[#E4E0D8] text-[#5C5852]'
                            }`}
                          >
                            {st}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E4E0D8] p-6">
              <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
                Newsletter Subscribers ({data.subscribers.length})
              </h2>
              <div className="divide-y divide-[#E4E0D8]">
                {data.subscribers.map((s) => (
                  <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#161513] truncate">{s.email}</p>
                      <p className="text-xs text-[#5C5852]">
                        {s.name || 'Reader'} · {formatEditorialDate(s.subscribedAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSubscriber(s.id)}
                      className="text-xs text-[#8B1E2D] hover:underline shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-12 bg-white border border-[#E4E0D8] p-6 mt-6">
              <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
                Contact Messages Inbox ({contactMessages.length})
              </h2>
              {contactMessagesLoading ? (
                <p className="py-4 text-xs font-mono text-[#5C5852]">Loading contact messages from public.contact_messages...</p>
              ) : contactMessages.length === 0 ? (
                <p className="py-4 text-xs text-[#5C5852]">No contact messages found in public.contact_messages.</p>
              ) : (
                <div className="divide-y divide-[#E4E0D8]">
                  {contactMessages.map((msg) => (
                    <div key={msg.id} className="py-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                            {msg.subject} · Status: {msg.status} · {formatEditorialDate(msg.submittedAt)}
                          </p>
                          <h3 className="font-editorial text-lg font-bold text-[#161513]">
                            {msg.fullName} ({msg.email}) {msg.phone ? `· ${msg.phone}` : ''}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteContactMessage(msg.id)}
                          className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D]"
                          aria-label="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-[#43403B] leading-relaxed">{msg.message}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(['New', 'Read', 'Resolved'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => void handleUpdateContactStatus(msg.id, st)}
                            className={`px-2.5 py-1 border text-[11px] font-mono ${
                              msg.status === st
                                ? 'border-[#8B1E2D] text-[#8B1E2D] font-bold'
                                : 'border-[#E4E0D8] text-[#5C5852]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

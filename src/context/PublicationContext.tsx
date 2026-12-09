import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { contentRepository, slugify } from '../services/contentRepository';
import {
  useSupabaseCategories,
  UseSupabaseCategoriesState,
} from '../hooks/useSupabaseCategories';
import {
  useSupabaseAds,
  UseSupabaseAdsState,
} from '../hooks/useSupabaseAds';
import {
  useSupabaseArticles,
  UseSupabaseArticlesState,
} from '../hooks/useSupabaseArticles';
import {
  useSupabaseMusic,
  UseSupabaseMusicState,
} from '../hooks/useSupabaseMusic';
import {
  useSupabaseEvents,
  UseSupabaseEventsState,
} from '../hooks/useSupabaseEvents';
import {
  useSupabaseArtists,
  UseSupabaseArtistsState,
} from '../hooks/useSupabaseArtists';
import {
  useSupabaseAuthors,
  UseSupabaseAuthorsState,
} from '../hooks/useSupabaseAuthors';
import {
  useSupabaseVideos,
  UseSupabaseVideosState,
} from '../hooks/useSupabaseVideos';
import { buildFallbackAuthorsFromArticles } from '../services/supabaseAuthorsService';
import { isPastEvent } from '../services/supabaseEventsService';
import {
  AdCampaign,
  AdEnquiry,
  Article,
  ArtistProfile,
  AuthorProfile,
  CategoryItem,
  ChartEntry,
  GospelEvent,
  MusicRelease,
  NewsletterSubscriber,
  PublicationSettings,
  PublicationSnapshot,
  StorySubmission,
  VideoEntry,
} from '../types';

interface PublicationContextValue {
  data: PublicationSnapshot;
  supabaseCategoriesState: UseSupabaseCategoriesState;
  supabaseAdsState: UseSupabaseAdsState;
  supabaseArticlesState: UseSupabaseArticlesState;
  supabaseMusicState: UseSupabaseMusicState;
  supabaseEventsState: UseSupabaseEventsState;
  supabaseArtistsState: UseSupabaseArtistsState;
  supabaseAuthorsState: UseSupabaseAuthorsState;
  supabaseVideosState: UseSupabaseVideosState;
  authorsDirectory: AuthorProfile[];
  publishedArticles: Article[];
  publishedReleases: MusicRelease[];
  publishedVideos: VideoEntry[];
  publicEvents: GospelEvent[];
  upcomingEvents: GospelEvent[];
  pastEvents: GospelEvent[];
  breakingArticles: Article[];
  leadArticle: Article | undefined;
  secondaryFeatured: Article[];
  topStories: Article[];
  upsertArticle: (article: Omit<Article, 'id' | 'slug'> & { id?: string; slug?: string }) => Article;
  deleteArticle: (id: string) => void;
  upsertCategory: (cat: Omit<CategoryItem, 'id' | 'slug'> & { id?: string; slug?: string }) => void;
  deleteCategory: (id: string) => void;
  upsertArtist: (artist: Omit<ArtistProfile, 'id' | 'slug'> & { id?: string; slug?: string }) => void;
  deleteArtist: (id: string) => void;
  upsertEvent: (event: Omit<GospelEvent, 'id' | 'slug'> & { id?: string; slug?: string }) => void;
  deleteEvent: (id: string) => void;
  upsertRelease: (release: Omit<MusicRelease, 'id' | 'slug'> & { id?: string; slug?: string }) => void;
  deleteRelease: (id: string) => void;
  upsertVideo: (video: Omit<VideoEntry, 'id' | 'slug'> & { id?: string; slug?: string }) => void;
  deleteVideo: (id: string) => void;
  upsertChartEntry: (entry: Omit<ChartEntry, 'id'> & { id?: string }) => void;
  deleteChartEntry: (id: string) => void;
  upsertAd: (ad: Omit<AdCampaign, 'id'> & { id?: string }) => void;
  deleteAd: (id: string) => void;
  addSubmission: (
    sub: Omit<StorySubmission, 'id' | 'status' | 'submittedAt'>,
  ) => StorySubmission;
  updateSubmissionStatus: (id: string, status: StorySubmission['status']) => void;
  deleteSubmission: (id: string) => void;
  addAdEnquiry: (
    enquiry: Omit<AdEnquiry, 'id' | 'status' | 'submittedAt'>,
  ) => AdEnquiry;
  updateAdEnquiryStatus: (id: string, status: AdEnquiry['status']) => void;
  subscribeNewsletter: (email: string, name?: string) => { alreadySubscribed: boolean };
  removeSubscriber: (id: string) => void;
  updateSettings: (settings: PublicationSettings) => void;
  resetDemoData: () => void;
}

const PublicationContext = createContext<PublicationContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const PublicationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PublicationSnapshot>(() => contentRepository.loadSnapshot());
  const supabaseCategoriesState = useSupabaseCategories();
  const supabaseAdsState = useSupabaseAds();
  const supabaseArticlesState = useSupabaseArticles(
    supabaseCategoriesState.status === 'connected'
      ? supabaseCategoriesState.categories
      : [],
  );
  const supabaseMusicState = useSupabaseMusic();
  const supabaseEventsState = useSupabaseEvents();
  const supabaseArtistsState = useSupabaseArtists();
  const supabaseAuthorsState = useSupabaseAuthors();
  const supabaseVideosState = useSupabaseVideos();

  useEffect(() => {
    contentRepository.saveSnapshot(data);
  }, [data]);

  useEffect(() => {
    if (supabaseCategoriesState.status === 'connected') {
      setData((prev) => ({
        ...prev,
        categories: supabaseCategoriesState.categories,
      }));
      void supabaseArticlesState.retest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseCategoriesState.status, supabaseCategoriesState.categories]);

  useEffect(() => {
    if (supabaseAdsState.status === 'connected') {
      setData((prev) => ({
        ...prev,
        ads: supabaseAdsState.ads,
      }));
    } else if (supabaseAdsState.status === 'error') {
      setData((prev) => ({
        ...prev,
        ads: [],
      }));
    }
  }, [supabaseAdsState.status, supabaseAdsState.ads]);

  useEffect(() => {
    if (supabaseArticlesState.status === 'connected') {
      setData((prev) => ({
        ...prev,
        articles: supabaseArticlesState.articles,
      }));
    }
  }, [supabaseArticlesState.status, supabaseArticlesState.articles]);

  useEffect(() => {
    if (supabaseMusicState.status === 'connected') {
      setData((prev) => ({
        ...prev,
        releases: supabaseMusicState.releases,
      }));
    }
  }, [supabaseMusicState.status, supabaseMusicState.releases]);

  useEffect(() => {
    if (supabaseArtistsState.status === 'connected') {
      setData((prev) => ({
        ...prev,
        artists: supabaseArtistsState.artists,
      }));
    }
  }, [supabaseArtistsState.status, supabaseArtistsState.artists]);

  useEffect(() => {
    if (supabaseEventsState.status === 'connected') {
      setData((prev) => ({
        ...prev,
        events: supabaseEventsState.events,
      }));
    }
  }, [supabaseEventsState.status, supabaseEventsState.events]);

  useEffect(() => {
    if (supabaseVideosState.status === 'connected') {
      setData((prev) => ({
        ...prev,
        videos: supabaseVideosState.videos,
      }));
    }
  }, [supabaseVideosState.status, supabaseVideosState.videos]);

  const publishedArticles = useMemo(() => {
    return [...data.articles]
      .filter((a) => a.status === 'published')
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }, [data.articles]);

  const authorsDirectory = useMemo(() => {
    if (supabaseAuthorsState.status === 'connected') {
      return supabaseAuthorsState.authors;
    }
    return buildFallbackAuthorsFromArticles(data.articles);
  }, [supabaseAuthorsState.status, supabaseAuthorsState.authors, data.articles]);

  const publishedReleases = useMemo(() => {
    return [...data.releases]
      .filter((r) => r.status !== 'draft')
      .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());
  }, [data.releases]);

  const publishedVideos = useMemo(() => {
    return [...data.videos]
      .filter((v) => v.status !== 'draft')
      .sort(
        (a, b) =>
          (new Date(b.publishedAt).getTime() || 0) - (new Date(a.publishedAt).getTime() || 0),
      );
  }, [data.videos]);

  const publicEvents = useMemo(() => {
    return [...data.events]
      .filter((e) => e.status !== 'draft')
      .sort((a, b) => (new Date(a.date).getTime() || 0) - (new Date(b.date).getTime() || 0));
  }, [data.events]);

  const upcomingEvents = useMemo(() => {
    return publicEvents
      .filter((e) => !isPastEvent(e))
      .sort((a, b) => (new Date(a.date).getTime() || 0) - (new Date(b.date).getTime() || 0));
  }, [publicEvents]);

  const pastEvents = useMemo(() => {
    return publicEvents
      .filter((e) => isPastEvent(e))
      .sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0));
  }, [publicEvents]);

  const breakingArticles = useMemo(
    () => publishedArticles.filter((a) => a.isBreaking),
    [publishedArticles],
  );

  const leadArticle = useMemo(
    () => publishedArticles.find((a) => a.isFeaturedLead) || publishedArticles[0],
    [publishedArticles],
  );

  const secondaryFeatured = useMemo(() => {
    const flagged = publishedArticles.filter(
      (a) => a.isFeaturedSecondary && a.id !== leadArticle?.id,
    );
    if (flagged.length >= 2) return flagged.slice(0, 2);
    const fill = publishedArticles.filter(
      (a) => a.id !== leadArticle?.id && !flagged.some((f) => f.id === a.id),
    );
    return [...flagged, ...fill].slice(0, 2);
  }, [publishedArticles, leadArticle]);

  const topStories = useMemo(() => {
    const flagged = publishedArticles.filter((a) => a.isTopStory || a.isTrending);
    return flagged.length > 0 ? flagged : publishedArticles.slice(0, 5);
  }, [publishedArticles]);

  const upsertArticle = useCallback(
    (input: Omit<Article, 'id' | 'slug'> & { id?: string; slug?: string }): Article => {
      const id = input.id || makeId('art');
      const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.title) || id;
      const saved: Article = {
        ...input,
        id,
        slug,
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => {
        const exists = prev.articles.some((a) => a.id === id);
        let nextArticles = exists
          ? prev.articles.map((a) => (a.id === id ? saved : a))
          : [saved, ...prev.articles];

        // Ensure only one lead featured story if flagged
        if (saved.isFeaturedLead) {
          nextArticles = nextArticles.map((a) =>
            a.id === saved.id ? a : { ...a, isFeaturedLead: false },
          );
        }
        return { ...prev, articles: nextArticles };
      });
      return saved;
    },
    [],
  );

  const deleteArticle = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== id),
    }));
  }, []);

  const upsertCategory = useCallback(
    (input: Omit<CategoryItem, 'id' | 'slug'> & { id?: string; slug?: string }) => {
      const id = input.id || makeId('cat');
      const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.name) || id;
      const saved: CategoryItem = { ...input, id, slug };
      setData((prev) => {
        const exists = prev.categories.some((c) => c.id === id);
        return {
          ...prev,
          categories: exists
            ? prev.categories.map((c) => (c.id === id ? saved : c))
            : [...prev.categories, saved],
        };
      });
    },
    [],
  );

  const deleteCategory = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  }, []);

  const upsertArtist = useCallback(
    (input: Omit<ArtistProfile, 'id' | 'slug'> & { id?: string; slug?: string }) => {
      const id = input.id || makeId('artst');
      const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.name) || id;
      const saved: ArtistProfile = { ...input, id, slug };
      setData((prev) => {
        const exists = prev.artists.some((a) => a.id === id);
        return {
          ...prev,
          artists: exists
            ? prev.artists.map((a) => (a.id === id ? saved : a))
            : [saved, ...prev.artists],
        };
      });
    },
    [],
  );

  const deleteArtist = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      artists: prev.artists.filter((a) => a.id !== id),
    }));
  }, []);

  const upsertEvent = useCallback(
    (input: Omit<GospelEvent, 'id' | 'slug'> & { id?: string; slug?: string }) => {
      const id = input.id || makeId('evt');
      const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.title) || id;
      const saved: GospelEvent = { ...input, id, slug };
      setData((prev) => {
        const exists = prev.events.some((e) => e.id === id);
        return {
          ...prev,
          events: exists
            ? prev.events.map((e) => (e.id === id ? saved : e))
            : [saved, ...prev.events],
        };
      });
    },
    [],
  );

  const deleteEvent = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
    }));
  }, []);

  const upsertRelease = useCallback(
    (input: Omit<MusicRelease, 'id' | 'slug'> & { id?: string; slug?: string }) => {
      const id = input.id || makeId('rel');
      const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.title) || id;
      const saved: MusicRelease = { ...input, id, slug };
      setData((prev) => {
        const exists = prev.releases.some((r) => r.id === id);
        return {
          ...prev,
          releases: exists
            ? prev.releases.map((r) => (r.id === id ? saved : r))
            : [saved, ...prev.releases],
        };
      });
    },
    [],
  );

  const deleteRelease = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      releases: prev.releases.filter((r) => r.id !== id),
    }));
  }, []);

  const upsertVideo = useCallback(
    (input: Omit<VideoEntry, 'id' | 'slug'> & { id?: string; slug?: string }) => {
      const id = input.id || makeId('vid');
      const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.title) || id;
      const saved: VideoEntry = { ...input, id, slug };
      setData((prev) => {
        const exists = prev.videos.some((v) => v.id === id);
        return {
          ...prev,
          videos: exists
            ? prev.videos.map((v) => (v.id === id ? saved : v))
            : [saved, ...prev.videos],
        };
      });
    },
    [],
  );

  const deleteVideo = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      videos: prev.videos.filter((v) => v.id !== id),
    }));
  }, []);

  const upsertChartEntry = useCallback(
    (input: Omit<ChartEntry, 'id'> & { id?: string }) => {
      const id = input.id || makeId('cht');
      const saved: ChartEntry = { ...input, id };
      setData((prev) => {
        const exists = prev.charts.some((c) => c.id === id);
        return {
          ...prev,
          charts: exists
            ? prev.charts.map((c) => (c.id === id ? saved : c))
            : [...prev.charts, saved],
        };
      });
    },
    [],
  );

  const deleteChartEntry = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      charts: prev.charts.filter((c) => c.id !== id),
    }));
  }, []);

  const upsertAd = useCallback((input: Omit<AdCampaign, 'id'> & { id?: string }) => {
    const id = input.id || makeId('ad');
    const saved: AdCampaign = { ...input, id };
    setData((prev) => {
      const exists = prev.ads.some((a) => a.id === id);
      return {
        ...prev,
        ads: exists ? prev.ads.map((a) => (a.id === id ? saved : a)) : [saved, ...prev.ads],
      };
    });
  }, []);

  const deleteAd = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      ads: prev.ads.filter((a) => a.id !== id),
    }));
  }, []);

  const addSubmission = useCallback(
    (sub: Omit<StorySubmission, 'id' | 'status' | 'submittedAt'>): StorySubmission => {
      const created: StorySubmission = {
        ...sub,
        id: makeId('sub'),
        status: 'Pending Review',
        submittedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        submissions: [created, ...prev.submissions],
      }));
      return created;
    },
    [],
  );

  const updateSubmissionStatus = useCallback(
    (id: string, status: StorySubmission['status']) => {
      setData((prev) => ({
        ...prev,
        submissions: prev.submissions.map((s) => (s.id === id ? { ...s, status } : s)),
      }));
    },
    [],
  );

  const deleteSubmission = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      submissions: prev.submissions.filter((s) => s.id !== id),
    }));
  }, []);

  const addAdEnquiry = useCallback(
    (enquiry: Omit<AdEnquiry, 'id' | 'status' | 'submittedAt'>): AdEnquiry => {
      const created: AdEnquiry = {
        ...enquiry,
        id: makeId('enq'),
        status: 'New',
        submittedAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        adEnquiries: [created, ...prev.adEnquiries],
      }));
      return created;
    },
    [],
  );

  const updateAdEnquiryStatus = useCallback((id: string, status: AdEnquiry['status']) => {
    setData((prev) => ({
      ...prev,
      adEnquiries: prev.adEnquiries.map((e) => (e.id === id ? { ...e, status } : e)),
    }));
  }, []);

  const subscribeNewsletter = useCallback(
    (email: string, name?: string) => {
      const normalized = email.trim().toLowerCase();
      const exists = data.subscribers.some(
        (s) => s.email.toLowerCase() === normalized && s.status === 'Active',
      );
      if (exists) {
        return { alreadySubscribed: true };
      }
      const next: NewsletterSubscriber = {
        id: makeId('subsc'),
        email: normalized,
        name: name?.trim() || undefined,
        subscribedAt: new Date().toISOString(),
        status: 'Active',
      };
      setData((prev) => ({
        ...prev,
        subscribers: [next, ...prev.subscribers.filter((s) => s.email.toLowerCase() !== normalized)],
      }));
      return { alreadySubscribed: false };
    },
    [data.subscribers],
  );

  const removeSubscriber = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      subscribers: prev.subscribers.filter((s) => s.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((settings: PublicationSettings) => {
    setData((prev) => ({ ...prev, settings }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = contentRepository.resetToDemo();
    setData(fresh);
  }, []);

  const value = useMemo<PublicationContextValue>(
    () => ({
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
      publishedArticles,
      publishedReleases,
      publishedVideos,
      publicEvents,
      upcomingEvents,
      pastEvents,
      breakingArticles,
      leadArticle,
      secondaryFeatured,
      topStories,
      upsertArticle,
      deleteArticle,
      upsertCategory,
      deleteCategory,
      upsertArtist,
      deleteArtist,
      upsertEvent,
      deleteEvent,
      upsertRelease,
      deleteRelease,
      upsertVideo,
      deleteVideo,
      upsertChartEntry,
      deleteChartEntry,
      upsertAd,
      deleteAd,
      addSubmission,
      updateSubmissionStatus,
      deleteSubmission,
      addAdEnquiry,
      updateAdEnquiryStatus,
      subscribeNewsletter,
      removeSubscriber,
      updateSettings,
      resetDemoData,
    }),
    [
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
      publishedArticles,
      publishedReleases,
      publishedVideos,
      publicEvents,
      upcomingEvents,
      pastEvents,
      breakingArticles,
      leadArticle,
      secondaryFeatured,
      topStories,
      upsertArticle,
      deleteArticle,
      upsertCategory,
      deleteCategory,
      upsertArtist,
      deleteArtist,
      upsertEvent,
      deleteEvent,
      upsertRelease,
      deleteRelease,
      upsertVideo,
      deleteVideo,
      upsertChartEntry,
      deleteChartEntry,
      upsertAd,
      deleteAd,
      addSubmission,
      updateSubmissionStatus,
      deleteSubmission,
      addAdEnquiry,
      updateAdEnquiryStatus,
      subscribeNewsletter,
      removeSubscriber,
      updateSettings,
      resetDemoData,
    ],
  );

  return <PublicationContext.Provider value={value}>{children}</PublicationContext.Provider>;
};

export function usePublication(): PublicationContextValue {
  const ctx = useContext(PublicationContext);
  if (!ctx) {
    throw new Error('usePublication must be used inside PublicationProvider');
  }
  return ctx;
}

import { DEMO_PUBLICATION_DATA } from '../data/demoPublicationData';
import { PublicationSnapshot } from '../types';

const STORAGE_KEY = 'gnh_publication_v2';

function cloneDemoData(): PublicationSnapshot {
  return JSON.parse(JSON.stringify(DEMO_PUBLICATION_DATA)) as PublicationSnapshot;
}

/**
 * Frontend content repository backed by localStorage for demonstration & editorial preview.
 * Replace these methods with Supabase queries/mutations when connecting your backend project.
 */
export const contentRepository = {
  loadSnapshot(): PublicationSnapshot {
    if (typeof window === 'undefined') {
      return cloneDemoData();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = cloneDemoData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw) as Partial<PublicationSnapshot>;
      const fallback = cloneDemoData();
      return {
        articles: Array.isArray(parsed.articles) ? parsed.articles : fallback.articles,
        categories: Array.isArray(parsed.categories) ? parsed.categories : fallback.categories,
        releases: Array.isArray(parsed.releases) ? parsed.releases : fallback.releases,
        artists: Array.isArray(parsed.artists) ? parsed.artists : fallback.artists,
        events: Array.isArray(parsed.events) ? parsed.events : fallback.events,
        videos: Array.isArray(parsed.videos) ? parsed.videos : fallback.videos,
        charts: Array.isArray(parsed.charts) ? parsed.charts : fallback.charts,
        ads: Array.isArray(parsed.ads) ? parsed.ads : fallback.ads,
        submissions: Array.isArray(parsed.submissions) ? parsed.submissions : fallback.submissions,
        adEnquiries: Array.isArray(parsed.adEnquiries) ? parsed.adEnquiries : fallback.adEnquiries,
        subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : fallback.subscribers,
        settings: parsed.settings ? { ...fallback.settings, ...parsed.settings } : fallback.settings,
      };
    } catch {
      return cloneDemoData();
    }
  },

  saveSnapshot(snapshot: PublicationSnapshot): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  },

  resetToDemo(): PublicationSnapshot {
    const fresh = cloneDemoData();
    this.saveSnapshot(fresh);
    return fresh;
  },
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function formatEditorialDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMastheadDate(): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match && match[1]) return match[1];
  }
  return null;
}

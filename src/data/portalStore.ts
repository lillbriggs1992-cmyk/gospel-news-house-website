import { INITIAL_STATE, type PortalState } from './seedData.ts';

const STORAGE_KEY = 'gnh_portal_state_v1';

export function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return base || `item-${Date.now()}`;
}

export function isSafeMediaUrl(value: string): boolean {
  const str = value.trim();
  if (!str) return true;
  if (
    str.startsWith('/assets/') ||
    str.startsWith('/src/assets/') ||
    str.startsWith('artwork:') ||
    str.startsWith('gnh-session:') ||
    str.startsWith('blob:') ||
    str.startsWith('data:image/')
  ) {
    return true;
  }
  try {
    const parsed = new URL(str);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function loadPortalState(): PortalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneInitial();
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    return {
      posts: Array.isArray(parsed.posts) ? parsed.posts : cloneInitial().posts,
      songs: Array.isArray(parsed.songs) ? parsed.songs : cloneInitial().songs,
      videos: Array.isArray(parsed.videos) ? parsed.videos : cloneInitial().videos,
      lyrics: Array.isArray(parsed.lyrics) ? parsed.lyrics : cloneInitial().lyrics,
      charts: Array.isArray(parsed.charts) ? parsed.charts : cloneInitial().charts,
      artists: Array.isArray(parsed.artists) ? parsed.artists : cloneInitial().artists,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : cloneInitial().submissions,
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      settings: parsed.settings ? { ...INITIAL_STATE.settings, ...parsed.settings } : cloneInitial().settings,
    };
  } catch {
    return cloneInitial();
  }
}

export function savePortalState(state: PortalState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota overflow if large media data URLs were attached
  }
}

export function resetPortalState(): PortalState {
  const fresh = cloneInitial();
  savePortalState(fresh);
  return fresh;
}

export function cloneInitial(): PortalState {
  return JSON.parse(JSON.stringify(INITIAL_STATE)) as PortalState;
}

export async function readLocalMediaFile(file: File): Promise<string> {
  if (file.type.startsWith('image/') && file.size <= 1_500_000) {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }
  return URL.createObjectURL(file);
}

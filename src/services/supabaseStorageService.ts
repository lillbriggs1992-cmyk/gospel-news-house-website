import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { verifyStaffProfile } from './supabaseAuthService';

export const GNH_MEDIA_BUCKET = 'gnh-media';
export const MAX_MEDIA_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export type MediaFolder =
  | 'articles'
  | 'categories'
  | 'authors'
  | 'artists'
  | 'music'
  | 'music-releases'
  | 'events'
  | 'videos'
  | 'advertisements';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

const uploadedHashUrlCache = new Map<string, string>();

export interface MediaUploadResult {
  publicUrl: string | null;
  storagePath: string | null;
  deduplicated: boolean;
  error: string | null;
}

export function validateImageFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mime = file.type.toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime) && !ALLOWED_EXTENSIONS.has(ext)) {
    return 'Unsupported image format. Please select a JPG, JPEG, PNG, or WebP file.';
  }
  if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
    return 'Unsupported image format. Please select a JPG, JPEG, PNG, or WebP file.';
  }
  if (file.size <= 0) {
    return 'The selected image file is empty.';
  }
  if (file.size > MAX_MEDIA_SIZE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image size (${mb} MB) exceeds the 5 MB upload limit.`;
  }
  return null;
}

async function computeFileHash(file: File): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const bytes = Array.from(new Uint8Array(digest));
    return bytes
      .slice(0, 10)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${file.size.toString(36)}-${file.lastModified.toString(36)}`;
}

function sanitizeBaseName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  const clean = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return clean || 'media';
}

function resolveExtension(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ALLOWED_EXTENSIONS.has(ext)) return ext === 'jpeg' ? 'jpg' : ext;
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

async function ensureAuthorizedMediaStaff(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) {
    return (
      supabaseConfigError ??
      'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.'
    );
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session?.user) {
    return 'Authentication required: sign in as an admin or editor to upload or remove media.';
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized) {
    return (
      verification.error ??
      'Only authenticated admin and editor accounts can upload, replace, or delete media.'
    );
  }

  return null;
}

export function extractGnhMediaPath(url: string): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${GNH_MEDIA_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.slice(idx + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function uploadMediaImage(
  file: File,
  folder: MediaFolder,
  onProgress?: (percent: number) => void,
): Promise<MediaUploadResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    return { publicUrl: null, storagePath: null, deduplicated: false, error: validationError };
  }

  onProgress?.(15);

  const authError = await ensureAuthorizedMediaStaff();
  if (authError || !supabase) {
    return {
      publicUrl: null,
      storagePath: null,
      deduplicated: false,
      error: authError ?? 'Supabase client unavailable.',
    };
  }

  try {
    onProgress?.(35);
    const hash = await computeFileHash(file);
    const cacheKey = `${folder}:${hash}`;
    const cachedUrl = uploadedHashUrlCache.get(cacheKey);
    if (cachedUrl) {
      onProgress?.(100);
      return {
        publicUrl: cachedUrl,
        storagePath: extractGnhMediaPath(cachedUrl),
        deduplicated: true,
        error: null,
      };
    }

    const ext = resolveExtension(file);
    const baseName = sanitizeBaseName(file.name);
    const objectName = `${hash}-${baseName}.${ext}`;
    const storagePath = `${folder}/${objectName}`;

    onProgress?.(55);

    // Check if an identical content-hashed file already exists in this folder
    const { data: existingFiles } = await supabase.storage
      .from(GNH_MEDIA_BUCKET)
      .list(folder, { limit: 10, search: `${hash}-` });

    const existingMatch = Array.isArray(existingFiles)
      ? existingFiles.find((item) => item.name.startsWith(`${hash}-`))
      : undefined;

    if (existingMatch) {
      const existingPath = `${folder}/${existingMatch.name}`;
      const { data: urlData } = supabase.storage
        .from(GNH_MEDIA_BUCKET)
        .getPublicUrl(existingPath);

      uploadedHashUrlCache.set(cacheKey, urlData.publicUrl);
      onProgress?.(100);
      return {
        publicUrl: urlData.publicUrl,
        storagePath: existingPath,
        deduplicated: true,
        error: null,
      };
    }

    onProgress?.(75);

    const { error: uploadError } = await supabase.storage
      .from(GNH_MEDIA_BUCKET)
      .upload(storagePath, file, {
        contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      // Handle race condition where identical hashed object already exists
      if (uploadError.message?.toLowerCase().includes('already exists')) {
        const { data: urlData } = supabase.storage
          .from(GNH_MEDIA_BUCKET)
          .getPublicUrl(storagePath);
        uploadedHashUrlCache.set(cacheKey, urlData.publicUrl);
        onProgress?.(100);
        return {
          publicUrl: urlData.publicUrl,
          storagePath,
          deduplicated: true,
          error: null,
        };
      }
      return {
        publicUrl: null,
        storagePath: null,
        deduplicated: false,
        error: uploadError.message || 'Upload to gnh-media storage failed.',
      };
    }

    const { data: publicData } = supabase.storage
      .from(GNH_MEDIA_BUCKET)
      .getPublicUrl(storagePath);

    uploadedHashUrlCache.set(cacheKey, publicData.publicUrl);
    onProgress?.(100);

    return {
      publicUrl: publicData.publicUrl,
      storagePath,
      deduplicated: false,
      error: null,
    };
  } catch (err) {
    return {
      publicUrl: null,
      storagePath: null,
      deduplicated: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while uploading image to Supabase Storage.',
    };
  }
}

export async function deleteMediaImageByUrl(
  url: string,
): Promise<{ removedFromStorage: boolean; error: string | null }> {
  const storagePath = extractGnhMediaPath(url);
  if (!storagePath) {
    return { removedFromStorage: false, error: null };
  }

  const authError = await ensureAuthorizedMediaStaff();
  if (authError || !supabase) {
    return {
      removedFromStorage: false,
      error: authError ?? 'Supabase client unavailable.',
    };
  }

  try {
    const { error } = await supabase.storage.from(GNH_MEDIA_BUCKET).remove([storagePath]);
    if (error) {
      return {
        removedFromStorage: false,
        error: error.message || 'Unable to remove image from gnh-media storage.',
      };
    }

    for (const [key, cachedUrl] of uploadedHashUrlCache.entries()) {
      if (cachedUrl === url) {
        uploadedHashUrlCache.delete(key);
      }
    }

    return { removedFromStorage: true, error: null };
  } catch (err) {
    return {
      removedFromStorage: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while deleting image from Supabase Storage.',
    };
  }
}

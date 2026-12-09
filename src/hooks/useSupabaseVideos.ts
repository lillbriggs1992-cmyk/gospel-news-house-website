import { useCallback, useEffect, useState } from 'react';
import { VideoEntry, VideoStatus } from '../types';
import { SupabaseConnectionStatus } from '../services/supabaseCategoriesService';
import {
  VideoMutationInput,
  VideosConnectionResult,
  VideosSchemaHints,
  createVideoInSupabase,
  deleteVideoInSupabase,
  patchVideoFlagsInSupabase,
  testAndFetchVideos,
  updateVideoInSupabase,
} from '../services/supabaseVideosService';

export interface VideoMutationOutcome {
  ok: boolean;
  video?: VideoEntry;
  error?: string;
  warning?: string;
}

export interface UseSupabaseVideosState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  schemaWarnings: string[];
  videos: VideoEntry[];
  testedAt: string | null;
  retest: () => Promise<VideosConnectionResult>;
  createVideo: (input: VideoMutationInput) => Promise<VideoMutationOutcome>;
  updateVideo: (
    id: string,
    input: VideoMutationInput,
    previousThumbnailUrl?: string,
  ) => Promise<VideoMutationOutcome>;
  patchVideoFlags: (
    id: string,
    patch: { status?: VideoStatus; featured?: boolean },
  ) => Promise<VideoMutationOutcome>;
  deleteVideo: (video: VideoEntry) => Promise<{ ok: boolean; error?: string }>;
}

const EMPTY_HINTS: VideosSchemaHints = {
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

export function useSupabaseVideos(): UseSupabaseVideosState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaWarnings, setSchemaWarnings] = useState<string[]>([]);
  const [videos, setVideos] = useState<VideoEntry[]>([]);
  const [schemaHints, setSchemaHints] = useState<VideosSchemaHints>(EMPTY_HINTS);
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const retest = useCallback(async () => {
    setLoading(true);
    const result = await testAndFetchVideos();
    setStatus(result.status);
    setError(result.error);
    setSchemaWarnings(result.schemaWarnings);
    setVideos(result.videos);
    setSchemaHints(result.schemaHints);
    setTestedAt(result.testedAt);
    setLoading(false);
    return result;
  }, []);

  useEffect(() => {
    void retest();
  }, [retest]);

  const sortByDate = (items: VideoEntry[]) =>
    [...items].sort(
      (a, b) =>
        (new Date(b.publishedAt).getTime() || 0) - (new Date(a.publishedAt).getTime() || 0),
    );

  const createVideo = useCallback(
    async (input: VideoMutationInput): Promise<VideoMutationOutcome> => {
      setMutating(true);
      try {
        const res = await createVideoInSupabase(input, schemaHints);
        if (res.ok && res.video) {
          setVideos((prev) =>
            sortByDate([...prev.filter((v) => v.id !== res.video!.id), res.video!]),
          );
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [schemaHints],
  );

  const updateVideo = useCallback(
    async (
      id: string,
      input: VideoMutationInput,
      previousThumbnailUrl?: string,
    ): Promise<VideoMutationOutcome> => {
      setMutating(true);
      try {
        const res = await updateVideoInSupabase(
          id,
          input,
          schemaHints,
          previousThumbnailUrl,
          videos,
        );
        if (res.ok && res.video) {
          setVideos((prev) =>
            sortByDate(prev.map((v) => (v.id === id ? res.video! : v))),
          );
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [schemaHints, videos],
  );

  const patchVideoFlags = useCallback(
    async (
      id: string,
      patch: { status?: VideoStatus; featured?: boolean },
    ): Promise<VideoMutationOutcome> => {
      setMutating(true);
      try {
        const res = await patchVideoFlagsInSupabase(id, patch, schemaHints);
        if (res.ok && res.video) {
          setVideos((prev) => prev.map((v) => (v.id === id ? res.video! : v)));
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [schemaHints],
  );

  const deleteVideo = useCallback(
    async (video: VideoEntry): Promise<{ ok: boolean; error?: string }> => {
      setMutating(true);
      try {
        const res = await deleteVideoInSupabase(video, videos);
        if (res.ok) {
          setVideos((prev) => prev.filter((v) => v.id !== video.id));
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [videos],
  );

  return {
    status,
    loading,
    mutating,
    error,
    schemaWarnings,
    videos,
    testedAt,
    retest,
    createVideo,
    updateVideo,
    patchVideoFlags,
    deleteVideo,
  };
}

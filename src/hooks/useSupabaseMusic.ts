import { useCallback, useEffect, useState } from 'react';
import { ArtistProfile, MusicRelease, ReleaseStatus } from '../types';
import {
  createReleaseInSupabase,
  deleteReleaseInSupabase,
  MusicConnectionResult,
  MusicReleaseMutationInput,
  MusicSchemaHints,
  quickCreateArtistInSupabase,
  QuickArtistInput,
  testAndFetchMusicReleases,
  toggleReleaseFlagsInSupabase,
  updateReleaseInSupabase,
} from '../services/supabaseMusicService';
import { SupabaseConnectionStatus } from '../services/supabaseCategoriesService';

export interface MusicMutationOutcome {
  ok: boolean;
  release?: MusicRelease;
  error?: string;
  warning?: string;
}

export interface QuickArtistOutcome {
  ok: boolean;
  artist?: ArtistProfile;
  error?: string;
}

export interface UseSupabaseMusicState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  schemaWarnings: string[];
  releases: MusicRelease[];
  artists: ArtistProfile[];
  testedAt: string | null;
  retest: () => Promise<MusicConnectionResult>;
  createRelease: (input: MusicReleaseMutationInput) => Promise<MusicMutationOutcome>;
  updateRelease: (
    id: string,
    input: MusicReleaseMutationInput,
    previousCoverUrl?: string,
  ) => Promise<MusicMutationOutcome>;
  toggleReleaseFlags: (
    id: string,
    patch: { status?: ReleaseStatus; featured?: boolean },
  ) => Promise<MusicMutationOutcome>;
  deleteRelease: (release: MusicRelease) => Promise<{ ok: boolean; error?: string }>;
  quickCreateArtist: (input: QuickArtistInput) => Promise<QuickArtistOutcome>;
}

const EMPTY_HINTS: MusicSchemaHints = {
  detectedFromRows: false,
  columns: [],
  artistIdColumn: 'artist_id',
  artistNameColumn: 'artist_name',
  artistSlugColumn: 'artist_slug',
  releaseTypeColumn: 'release_type',
  releaseDateColumn: 'release_date',
  coverImageColumn: 'cover_image',
  bannerImageColumn: 'banner_image',
  genreColumn: 'genre',
  countryColumn: 'country',
  labelColumn: 'label',
  summaryColumn: 'description',
  verdictColumn: 'review_verdict',
  streamingLinksColumn: 'streaming_links',
  statusColumn: 'status',
  featuredColumn: 'is_featured',
  publishedAtColumn: 'published_at',
  updatedAtColumn: 'updated_at',
};

export function useSupabaseMusic(): UseSupabaseMusicState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaWarnings, setSchemaWarnings] = useState<string[]>([]);
  const [releases, setReleases] = useState<MusicRelease[]>([]);
  const [artists, setArtists] = useState<ArtistProfile[]>([]);
  const [schemaHints, setSchemaHints] = useState<MusicSchemaHints>(EMPTY_HINTS);
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const retest = useCallback(async () => {
    setLoading(true);
    const result = await testAndFetchMusicReleases();
    setStatus(result.status);
    setError(result.error);
    setSchemaWarnings(result.schemaWarnings);
    setReleases(result.releases);
    setArtists(result.artists);
    setSchemaHints(result.schemaHints);
    setTestedAt(result.testedAt);
    setLoading(false);
    return result;
  }, []);

  useEffect(() => {
    void retest();
  }, [retest]);

  const createRelease = useCallback(
    async (input: MusicReleaseMutationInput): Promise<MusicMutationOutcome> => {
      setMutating(true);
      try {
        const res = await createReleaseInSupabase(input, schemaHints, artists);
        if (res.ok && res.release) {
          setReleases((prev) =>
            [res.release!, ...prev.filter((r) => r.id !== res.release!.id)].sort(
              (a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime(),
            ),
          );
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [schemaHints, artists],
  );

  const updateRelease = useCallback(
    async (
      id: string,
      input: MusicReleaseMutationInput,
      previousCoverUrl?: string,
    ): Promise<MusicMutationOutcome> => {
      setMutating(true);
      try {
        const res = await updateReleaseInSupabase(
          id,
          input,
          schemaHints,
          artists,
          previousCoverUrl,
          releases,
        );
        if (res.ok && res.release) {
          setReleases((prev) =>
            prev
              .map((r) => (r.id === id ? res.release! : r))
              .sort(
                (a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime(),
              ),
          );
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [schemaHints, artists, releases],
  );

  const toggleReleaseFlags = useCallback(
    async (
      id: string,
      patch: { status?: ReleaseStatus; featured?: boolean },
    ): Promise<MusicMutationOutcome> => {
      setMutating(true);
      try {
        const res = await toggleReleaseFlagsInSupabase(id, patch, schemaHints, artists);
        if (res.ok && res.release) {
          setReleases((prev) => prev.map((r) => (r.id === id ? res.release! : r)));
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [schemaHints, artists],
  );

  const deleteRelease = useCallback(
    async (release: MusicRelease): Promise<{ ok: boolean; error?: string }> => {
      setMutating(true);
      try {
        const res = await deleteReleaseInSupabase(release, releases);
        if (res.ok) {
          setReleases((prev) => prev.filter((r) => r.id !== release.id));
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [releases],
  );

  const quickCreateArtist = useCallback(
    async (input: QuickArtistInput): Promise<QuickArtistOutcome> => {
      setMutating(true);
      try {
        const res = await quickCreateArtistInSupabase(input);
        if (res.ok && res.artist) {
          setArtists((prev) =>
            [...prev.filter((a) => a.id !== res.artist!.id), res.artist!].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
          );
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [],
  );

  return {
    status,
    loading,
    mutating,
    error,
    schemaWarnings,
    releases,
    artists,
    testedAt,
    retest,
    createRelease,
    updateRelease,
    toggleReleaseFlags,
    deleteRelease,
    quickCreateArtist,
  };
}

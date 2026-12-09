import { useCallback, useEffect, useState } from 'react';
import { ArtistProfile } from '../types';
import {
  ArtistMutationInput,
  ArtistsConnectionResult,
  ArtistsSchemaHints,
  createArtistInSupabase,
  deleteArtistInSupabase,
  testAndFetchArtists,
  toggleArtistFlagsInSupabase,
  updateArtistInSupabase,
} from '../services/supabaseArtistsService';
import { SupabaseConnectionStatus } from '../services/supabaseCategoriesService';

export interface ArtistMutationOutcome {
  ok: boolean;
  artist?: ArtistProfile;
  error?: string;
  warning?: string;
}

export interface UseSupabaseArtistsState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  schemaWarnings: string[];
  artists: ArtistProfile[];
  testedAt: string | null;
  retest: () => Promise<ArtistsConnectionResult>;
  createArtist: (input: ArtistMutationInput) => Promise<ArtistMutationOutcome>;
  updateArtist: (
    id: string,
    input: ArtistMutationInput,
    previousProfileImageUrl?: string,
    previousCoverImageUrl?: string,
  ) => Promise<ArtistMutationOutcome>;
  toggleArtistFlags: (
    id: string,
    patch: { featuredSpotlight?: boolean; verified?: boolean },
  ) => Promise<ArtistMutationOutcome>;
  deleteArtist: (artist: ArtistProfile) => Promise<{ ok: boolean; error?: string }>;
}

const EMPTY_HINTS: ArtistsSchemaHints = {
  detectedFromRows: false,
  columns: [],
  cityColumn: 'city',
  regionColumn: 'region',
  genresColumn: 'genres',
  profileImageColumn: 'profile_image',
  coverImageColumn: 'cover_image',
  bioColumn: 'short_bio',
  fullBioColumn: 'full_bio',
  labelColumn: 'ministry_or_label',
  socialLinksColumn: 'social_links',
  websiteColumn: 'website',
  featuredColumn: 'is_featured',
  verifiedColumn: 'is_verified',
  updatedAtColumn: 'updated_at',
};

export function useSupabaseArtists(): UseSupabaseArtistsState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaWarnings, setSchemaWarnings] = useState<string[]>([]);
  const [artists, setArtists] = useState<ArtistProfile[]>([]);
  const [schemaHints, setSchemaHints] = useState<ArtistsSchemaHints>(EMPTY_HINTS);
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const retest = useCallback(async () => {
    setLoading(true);
    const result = await testAndFetchArtists();
    setStatus(result.status);
    setError(result.error);
    setSchemaWarnings(result.schemaWarnings);
    setArtists(result.artists);
    setSchemaHints(result.schemaHints);
    setTestedAt(result.testedAt);
    setLoading(false);
    return result;
  }, []);

  useEffect(() => {
    void retest();
  }, [retest]);

  const createArtist = useCallback(
    async (input: ArtistMutationInput): Promise<ArtistMutationOutcome> => {
      setMutating(true);
      try {
        const res = await createArtistInSupabase(input, schemaHints);
        if (res.ok && res.artist) {
          setArtists((prev) =>
            [...prev.filter((a) => a.id !== res.artist!.id), res.artist!].sort((a, b) =>
              a.name.localeCompare(b.name),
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
    [schemaHints],
  );

  const updateArtist = useCallback(
    async (
      id: string,
      input: ArtistMutationInput,
      previousProfileImageUrl?: string,
      previousCoverImageUrl?: string,
    ): Promise<ArtistMutationOutcome> => {
      setMutating(true);
      try {
        const res = await updateArtistInSupabase(
          id,
          input,
          schemaHints,
          previousProfileImageUrl,
          previousCoverImageUrl,
          artists,
        );
        if (res.ok && res.artist) {
          setArtists((prev) =>
            prev
              .map((a) => (a.id === id ? res.artist! : a))
              .sort((a, b) => a.name.localeCompare(b.name)),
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

  const toggleArtistFlags = useCallback(
    async (
      id: string,
      patch: { featuredSpotlight?: boolean; verified?: boolean },
    ): Promise<ArtistMutationOutcome> => {
      setMutating(true);
      try {
        const res = await toggleArtistFlagsInSupabase(id, patch, schemaHints);
        if (res.ok && res.artist) {
          setArtists((prev) => prev.map((a) => (a.id === id ? res.artist! : a)));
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

  const deleteArtist = useCallback(
    async (artist: ArtistProfile): Promise<{ ok: boolean; error?: string }> => {
      setMutating(true);
      try {
        const res = await deleteArtistInSupabase(artist, artists);
        if (res.ok) {
          setArtists((prev) => prev.filter((a) => a.id !== artist.id));
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [artists],
  );

  return {
    status,
    loading,
    mutating,
    error,
    schemaWarnings,
    artists,
    testedAt,
    retest,
    createArtist,
    updateArtist,
    toggleArtistFlags,
    deleteArtist,
  };
}

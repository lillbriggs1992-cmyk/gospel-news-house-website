import { useCallback, useEffect, useState } from 'react';
import { AuthorProfile } from '../types';
import {
  AuthorMutationInput,
  AuthorsConnectionResult,
  AuthorsSchemaHints,
  StaffProfileOption,
  createAuthorInSupabase,
  testAndFetchAuthorsAndProfiles,
  toggleAuthorActiveInSupabase,
  updateAuthorInSupabase,
} from '../services/supabaseAuthorsService';
import { SupabaseConnectionStatus } from '../services/supabaseCategoriesService';

export interface AuthorMutationOutcome {
  ok: boolean;
  author?: AuthorProfile;
  error?: string;
  warning?: string;
}

export interface UseSupabaseAuthorsState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  schemaWarnings: string[];
  authors: AuthorProfile[];
  staffProfiles: StaffProfileOption[];
  testedAt: string | null;
  retest: () => Promise<AuthorsConnectionResult>;
  createAuthor: (input: AuthorMutationInput) => Promise<AuthorMutationOutcome>;
  updateAuthor: (
    id: string,
    input: AuthorMutationInput,
    previousPhotoUrl?: string,
  ) => Promise<AuthorMutationOutcome>;
  toggleAuthorActive: (id: string, isActive: boolean) => Promise<AuthorMutationOutcome>;
}

const EMPTY_HINTS: AuthorsSchemaHints = {
  detectedFromRows: false,
  columns: [],
  nameColumn: 'name',
  slugColumn: 'slug',
  roleColumn: 'role',
  bioColumn: 'bio',
  countryColumn: 'country',
  photoUrlColumn: 'photo_url',
  profileIdColumn: 'profile_id',
  socialLinksColumn: 'social_links',
  isActiveColumn: 'is_active',
  updatedAtColumn: 'updated_at',
};

export function useSupabaseAuthors(): UseSupabaseAuthorsState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaWarnings, setSchemaWarnings] = useState<string[]>([]);
  const [authors, setAuthors] = useState<AuthorProfile[]>([]);
  const [staffProfiles, setStaffProfiles] = useState<StaffProfileOption[]>([]);
  const [schemaHints, setSchemaHints] = useState<AuthorsSchemaHints>(EMPTY_HINTS);
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const retest = useCallback(async () => {
    setLoading(true);
    const result = await testAndFetchAuthorsAndProfiles();
    setStatus(result.status);
    setError(result.error);
    setSchemaWarnings(result.schemaWarnings);
    setAuthors(result.authors);
    setStaffProfiles(result.staffProfiles);
    setSchemaHints(result.schemaHints);
    setTestedAt(result.testedAt);
    setLoading(false);
    return result;
  }, []);

  useEffect(() => {
    void retest();
  }, [retest]);

  const createAuthor = useCallback(
    async (input: AuthorMutationInput): Promise<AuthorMutationOutcome> => {
      setMutating(true);
      try {
        const res = await createAuthorInSupabase(input, schemaHints);
        if (res.ok && res.author) {
          setAuthors((prev) =>
            [...prev.filter((a) => a.id !== res.author!.id), res.author!].sort((a, b) =>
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

  const updateAuthor = useCallback(
    async (
      id: string,
      input: AuthorMutationInput,
      previousPhotoUrl?: string,
    ): Promise<AuthorMutationOutcome> => {
      setMutating(true);
      try {
        const res = await updateAuthorInSupabase(
          id,
          input,
          schemaHints,
          previousPhotoUrl,
          authors,
        );
        if (res.ok && res.author) {
          setAuthors((prev) =>
            prev
              .map((a) => (a.id === id ? res.author! : a))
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
    [schemaHints, authors],
  );

  const toggleAuthorActive = useCallback(
    async (id: string, isActive: boolean): Promise<AuthorMutationOutcome> => {
      setMutating(true);
      try {
        const res = await toggleAuthorActiveInSupabase(id, isActive, schemaHints);
        if (res.ok && res.author) {
          setAuthors((prev) => prev.map((a) => (a.id === id ? res.author! : a)));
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

  return {
    status,
    loading,
    mutating,
    error,
    schemaWarnings,
    authors,
    staffProfiles,
    testedAt,
    retest,
    createAuthor,
    updateAuthor,
    toggleAuthorActive,
  };
}

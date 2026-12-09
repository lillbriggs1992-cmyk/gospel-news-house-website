import { useCallback, useEffect, useState } from 'react';
import {
  AdMutationInput,
  AdsConnectionResult,
  AdsSchemaHints,
  createAdInSupabase,
  deleteAdInSupabase,
  testSupabaseAdsRead,
  toggleAdActiveInSupabase,
  updateAdInSupabase,
} from '../services/supabaseAdsService';
import { SupabaseConnectionStatus } from '../services/supabaseCategoriesService';
import { deleteMediaImageByUrl } from '../services/supabaseStorageService';
import { AdCampaign } from '../types';

export interface UseSupabaseAdsState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  ads: AdCampaign[];
  schemaHints: AdsSchemaHints;
  testedAt: string | null;
  retest: () => Promise<AdsConnectionResult>;
  createAd: (input: AdMutationInput) => Promise<{ ok: boolean; error: string | null }>;
  updateAd: (
    id: string,
    input: AdMutationInput,
  ) => Promise<{ ok: boolean; error: string | null }>;
  toggleAdActive: (
    id: string,
    nextActive: boolean,
  ) => Promise<{ ok: boolean; error: string | null }>;
  deleteAd: (id: string) => Promise<{ ok: boolean; error: string | null }>;
}

const INITIAL_HINTS: AdsSchemaHints = {
  columns: [],
  nameColumn: 'name',
  advertiserColumn: 'advertiser',
  emailColumn: 'advertiser_email',
  slotColumn: 'placement',
  headlineColumn: 'headline',
  copyColumn: 'copy',
  ctaColumn: 'cta_label',
  targetUrlColumn: 'target_url',
  imageColumn: 'image_url',
  startDateColumn: 'start_date',
  endDateColumn: 'end_date',
  activeColumn: 'is_active',
  hasStatus: true,
  hasImpressions: true,
  hasClicks: true,
};

export function useSupabaseAds(): UseSupabaseAdsState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [ads, setAds] = useState<AdCampaign[]>([]);
  const [schemaHints, setSchemaHints] = useState<AdsSchemaHints>(INITIAL_HINTS);
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const runReadTest = useCallback(async (): Promise<AdsConnectionResult> => {
    setLoading(true);
    setStatus('loading');
    setError(null);

    const result = await testSupabaseAdsRead();

    setStatus(result.status);
    setAds(result.ads);
    setSchemaHints(result.schemaHints);
    setError(result.error);
    setTestedAt(result.testedAt);
    setLoading(false);

    return result;
  }, []);

  useEffect(() => {
    let active = true;

    const execute = async () => {
      const result = await testSupabaseAdsRead();
      if (!active) return;

      setStatus(result.status);
      setAds(result.ads);
      setSchemaHints(result.schemaHints);
      setError(result.error);
      setTestedAt(result.testedAt);
      setLoading(false);
    };

    void execute();

    return () => {
      active = false;
    };
  }, []);

  const createAd = useCallback(
    async (input: AdMutationInput) => {
      setMutating(true);
      const res = await createAdInSupabase(input, schemaHints);
      if (res.error || !res.ad) {
        setMutating(false);
        return { ok: false, error: res.error ?? 'Failed to create advertisement.' };
      }
      setAds((prev) => [res.ad!, ...prev]);
      setMutating(false);
      return { ok: true, error: null };
    },
    [schemaHints],
  );

  const updateAd = useCallback(
    async (id: string, input: AdMutationInput) => {
      setMutating(true);
      const previous = ads.find((item) => item.id === id);
      const res = await updateAdInSupabase(id, input, schemaHints);
      if (res.error || !res.ad) {
        setMutating(false);
        return { ok: false, error: res.error ?? 'Failed to update advertisement.' };
      }

      // Clean up replaced image in gnh-media if no other ad references it
      const oldImage = previous?.imageUrl;
      const newImage = res.ad.imageUrl;
      if (oldImage && oldImage !== newImage) {
        const stillReferenced = ads.some((item) => item.id !== id && item.imageUrl === oldImage);
        if (!stillReferenced) {
          void deleteMediaImageByUrl(oldImage);
        }
      }

      setAds((prev) => prev.map((item) => (item.id === id ? res.ad! : item)));
      setMutating(false);
      return { ok: true, error: null };
    },
    [ads, schemaHints],
  );

  const toggleAdActive = useCallback(
    async (id: string, nextActive: boolean) => {
      setMutating(true);
      const res = await toggleAdActiveInSupabase(id, nextActive, schemaHints);
      if (res.error || !res.ad) {
        setMutating(false);
        return { ok: false, error: res.error ?? 'Failed to update advertisement status.' };
      }
      setAds((prev) => prev.map((item) => (item.id === id ? res.ad! : item)));
      setMutating(false);
      return { ok: true, error: null };
    },
    [schemaHints],
  );

  const deleteAd = useCallback(
    async (id: string) => {
      setMutating(true);
      const target = ads.find((item) => item.id === id);
      const res = await deleteAdInSupabase(id);
      if (res.error) {
        setMutating(false);
        return { ok: false, error: res.error };
      }

      if (target?.imageUrl) {
        const stillReferenced = ads.some(
          (item) => item.id !== id && item.imageUrl === target.imageUrl,
        );
        if (!stillReferenced) {
          void deleteMediaImageByUrl(target.imageUrl);
        }
      }

      setAds((prev) => prev.filter((item) => item.id !== id));
      setMutating(false);
      return { ok: true, error: null };
    },
    [ads],
  );

  return {
    status,
    loading,
    mutating,
    error,
    ads,
    schemaHints,
    testedAt,
    retest: runReadTest,
    createAd,
    updateAd,
    toggleAdActive,
    deleteAd,
  };
}

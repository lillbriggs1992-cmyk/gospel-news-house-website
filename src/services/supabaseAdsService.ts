import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { AdCampaign, AdSlotLocation } from '../types';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';

export type AdStatusValue = 'pending' | 'active' | 'paused' | 'scheduled' | 'ended';

export interface SupabaseAdRecord {
  id: string;
  advertiser_name: string;
  campaign_name: string;
  image_url?: string | null;
  destination_url?: string | null;
  placement: string;
  start_date?: string | null;
  end_date?: string | null;
  status: string;
  impressions?: number | string | null;
  clicks?: number | string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AdsSchemaHints {
  columns: string[];
  nameColumn: 'campaign_name';
  advertiserColumn: 'advertiser_name';
  emailColumn: 'contact_email';
  phoneColumn: 'contact_phone';
  slotColumn: 'placement';
  targetUrlColumn: 'destination_url';
  imageColumn: 'image_url';
  startDateColumn: 'start_date';
  endDateColumn: 'end_date';
  hasStatus: true;
  hasImpressions: true;
  hasClicks: true;
}

export interface AdsConnectionResult {
  status: SupabaseConnectionStatus;
  ads: AdCampaign[];
  rawRows: SupabaseAdRecord[];
  schemaHints: AdsSchemaHints;
  error: string | null;
  testedAt: string;
}

export interface AdMutationInput {
  name: string;
  advertiser: string;
  advertiserEmail?: string;
  advertiserPhone?: string;
  slot: AdSlotLocation;
  targetUrl?: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  active: boolean;
}

export const DEFAULT_ADS_SCHEMA_HINTS: AdsSchemaHints = {
  columns: [
    'id',
    'advertiser_name',
    'campaign_name',
    'image_url',
    'destination_url',
    'placement',
    'start_date',
    'end_date',
    'status',
    'impressions',
    'clicks',
    'contact_email',
    'contact_phone',
    'created_at',
    'updated_at',
  ],
  nameColumn: 'campaign_name',
  advertiserColumn: 'advertiser_name',
  emailColumn: 'contact_email',
  phoneColumn: 'contact_phone',
  slotColumn: 'placement',
  targetUrlColumn: 'destination_url',
  imageColumn: 'image_url',
  startDateColumn: 'start_date',
  endDateColumn: 'end_date',
  hasStatus: true,
  hasImpressions: true,
  hasClicks: true,
};

export const AD_PLACEMENT_OPTIONS: { value: AdSlotLocation; label: string }[] = [
  { value: 'header', label: 'Header' },
  { value: 'home_editorial', label: 'Homepage' },
  { value: 'sidebar', label: 'Sidebar' },
  { value: 'in_article', label: 'In-article' },
  { value: 'footer', label: 'Footer' },
];

export const AD_STATUS_OPTIONS: { value: AdStatusValue; label: string }[] = [
  { value: 'pending', label: 'Status: Pending' },
  { value: 'active', label: 'Status: Active' },
  { value: 'paused', label: 'Status: Paused' },
  { value: 'scheduled', label: 'Status: Scheduled' },
  { value: 'ended', label: 'Status: Ended' },
];

export function formatAdPlacementLabel(slot: AdSlotLocation): string {
  return AD_PLACEMENT_OPTIONS.find((opt) => opt.value === slot)?.label ?? slot;
}

export function normalizeAdSlot(raw: unknown): AdSlotLocation {
  if (typeof raw !== 'string') return 'header';
  const normalized = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (normalized === 'header' || normalized === 'top_banner') return 'header';
  if (
    normalized === 'home_editorial' ||
    normalized === 'homepage' ||
    normalized === 'home' ||
    normalized === 'homepage_banner'
  ) {
    return 'home_editorial';
  }
  if (normalized === 'sidebar' || normalized === 'side_banner') return 'sidebar';
  if (
    normalized === 'in_article' ||
    normalized === 'inarticle' ||
    normalized === 'article'
  ) {
    return 'in_article';
  }
  if (normalized === 'footer' || normalized === 'bottom_banner') return 'footer';
  return 'header';
}

export function isValidAdTargetUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return /^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed);
  }
}

export function sanitizeAdTargetUrl(raw: string | undefined | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '/advertise';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    if (/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
  }
  return '/advertise';
}

function normalizeDestinationUrlForDb(raw: string | undefined | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    if (/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
  }
  return null;
}

function firstNonEmptyString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

function normalizeDateInputValue(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return undefined;
}

function toTimestamptzOrNull(raw: string | undefined, endOfDay = false): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return endOfDay ? `${trimmed}T23:59:59.999Z` : `${trimmed}T00:00:00.000Z`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return null;
}

function toNonNegativeInt(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return Math.trunc(raw);
  }
  if (typeof raw === 'string' && raw.trim()) {
    const parsed = Number(raw.trim());
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.trunc(parsed);
    }
  }
  return 0;
}

function normalizeAdStatus(raw: unknown, fallbackActive: boolean): string {
  const cleaned = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (cleaned) return cleaned;
  return fallbackActive ? 'active' : 'pending';
}

export function isAdStatusActive(status: string): boolean {
  return ['active', 'live', 'published', 'enabled'].includes(status.trim().toLowerCase());
}

export function mapRowToAdCampaign(row: SupabaseAdRecord): AdCampaign {
  const slot = normalizeAdSlot(row.placement);
  const advertiser = firstNonEmptyString(row.advertiser_name) || 'GNH Sponsor';
  const campaignName =
    firstNonEmptyString(row.campaign_name) ||
    `${formatAdPlacementLabel(slot)} — ${advertiser}`;
  const destinationUrl = firstNonEmptyString(row.destination_url);
  const targetUrl = destinationUrl ? sanitizeAdTargetUrl(destinationUrl) : '';
  const imageUrl = firstNonEmptyString(row.image_url) || undefined;
  const advertiserEmail = firstNonEmptyString(row.contact_email) || undefined;
  const advertiserPhone = firstNonEmptyString(row.contact_phone) || undefined;
  const startDate = normalizeDateInputValue(row.start_date);
  const endDate = normalizeDateInputValue(row.end_date);
  const impressions = toNonNegativeInt(row.impressions);
  const clicks = toNonNegativeInt(row.clicks);
  const statusText = firstNonEmptyString(row.status).toLowerCase() || 'pending';
  const active = isAdStatusActive(statusText);

  return {
    id: String(row.id),
    name: campaignName,
    advertiser,
    advertiserEmail,
    advertiserPhone,
    slot,
    headline: campaignName,
    copy: '',
    ctaLabel: 'Learn More',
    targetUrl,
    imageUrl,
    startDate,
    endDate,
    impressions,
    clicks,
    status: statusText,
    active,
    createdAt: row.created_at ?? undefined,
    updatedAt: row.updated_at ?? undefined,
  };
}

export async function testSupabaseAdsRead(): Promise<AdsConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      ads: [],
      rawRows: [],
      schemaHints: DEFAULT_ADS_SCHEMA_HINTS,
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase
      .from('advertisements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      return {
        status: 'error',
        ads: [],
        rawRows: [],
        schemaHints: DEFAULT_ADS_SCHEMA_HINTS,
        error: error.message || 'Failed to load advertisements from Supabase.',
        testedAt,
      };
    }

    const rawRows = Array.isArray(data) ? (data as SupabaseAdRecord[]) : [];
    const ads = rawRows.map(mapRowToAdCampaign);

    return {
      status: 'connected',
      ads,
      rawRows,
      schemaHints: DEFAULT_ADS_SCHEMA_HINTS,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      ads: [],
      rawRows: [],
      schemaHints: DEFAULT_ADS_SCHEMA_HINTS,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while loading Supabase advertisements.',
      testedAt,
    };
  }
}

async function ensureAuthorizedAdStaff(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) {
    return (
      supabaseConfigError ??
      'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.'
    );
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) {
    return 'Authentication required: sign in as an administrator or editor to manage advertisements.';
  }

  const verification = await verifyStaffProfile(data.session.user);
  if (!verification.authorized) {
    return (
      verification.error ??
      'Only authenticated administrator and editor accounts can manage advertisements.'
    );
  }

  return null;
}

export interface SupabaseAdWritePayload {
  advertiser_name: string;
  campaign_name: string;
  image_url: string | null;
  destination_url: string | null;
  placement: AdSlotLocation;
  start_date: string | null;
  end_date: string | null;
  status: string;
  contact_email: string | null;
  contact_phone: string | null;
}

export function buildAdPayload(input: AdMutationInput): SupabaseAdWritePayload {
  const advertiserName = input.advertiser.trim();
  const campaignName = input.name.trim();
  const placement = normalizeAdSlot(input.slot);
  const status = normalizeAdStatus(
    input.active
      ? input.status?.trim().toLowerCase() === 'paused' ||
        input.status?.trim().toLowerCase() === 'pending'
        ? 'active'
        : input.status
      : input.status?.trim().toLowerCase() === 'active'
        ? 'paused'
        : input.status || 'paused',
    input.active,
  );

  return {
    advertiser_name: advertiserName,
    campaign_name: campaignName,
    image_url: input.imageUrl?.trim() || null,
    destination_url: normalizeDestinationUrlForDb(input.targetUrl),
    placement,
    start_date: toTimestamptzOrNull(input.startDate, false),
    end_date: toTimestamptzOrNull(input.endDate, true),
    status,
    contact_email: input.advertiserEmail?.trim() || null,
    contact_phone: input.advertiserPhone?.trim() || null,
  };
}

function validateAdInput(input: AdMutationInput): string | null {
  if (!input.advertiser.trim()) {
    return 'Advertiser name is required.';
  }
  if (!input.name.trim()) {
    return 'Campaign name is required.';
  }
  if (!input.slot) {
    return 'Placement is required.';
  }
  if (input.targetUrl?.trim() && !isValidAdTargetUrlInput(input.targetUrl)) {
    return 'Destination URL must be a valid https://, http://, or relative /path link.';
  }
  if (input.startDate?.trim() && input.endDate?.trim() && input.endDate < input.startDate) {
    return 'Campaign end date cannot be earlier than the start date.';
  }
  return null;
}

export async function createAdInSupabase(
  input: AdMutationInput,
  _hints?: AdsSchemaHints,
): Promise<{ ad: AdCampaign | null; error: string | null }> {
  const authError = await ensureAuthorizedAdStaff();
  if (authError || !supabase) {
    return { ad: null, error: authError ?? 'Supabase client unavailable.' };
  }

  const validationError = validateAdInput(input);
  if (validationError) {
    return { ad: null, error: validationError };
  }

  try {
    const payload = buildAdPayload(input);

    const { data, error } = await supabase
      .from('advertisements')
      .insert(payload)
      .select('*')
      .single();

    if (error || !data) {
      return {
        ad: null,
        error: error?.message || 'Unable to create advertisement in Supabase.',
      };
    }

    return { ad: mapRowToAdCampaign(data as SupabaseAdRecord), error: null };
  } catch (err) {
    return {
      ad: null,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while creating advertisement.',
    };
  }
}

export async function updateAdInSupabase(
  id: string,
  input: AdMutationInput,
  _hints?: AdsSchemaHints,
): Promise<{ ad: AdCampaign | null; error: string | null }> {
  const authError = await ensureAuthorizedAdStaff();
  if (authError || !supabase) {
    return { ad: null, error: authError ?? 'Supabase client unavailable.' };
  }

  const validationError = validateAdInput(input);
  if (validationError) {
    return { ad: null, error: validationError };
  }

  try {
    const payload = buildAdPayload(input);

    const { data, error } = await supabase
      .from('advertisements')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      return {
        ad: null,
        error: error?.message || 'Unable to update advertisement in Supabase.',
      };
    }

    return { ad: mapRowToAdCampaign(data as SupabaseAdRecord), error: null };
  } catch (err) {
    return {
      ad: null,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while updating advertisement.',
    };
  }
}

export async function toggleAdActiveInSupabase(
  id: string,
  nextActive: boolean,
  _hints?: AdsSchemaHints,
): Promise<{ ad: AdCampaign | null; error: string | null }> {
  const authError = await ensureAuthorizedAdStaff();
  if (authError || !supabase) {
    return { ad: null, error: authError ?? 'Supabase client unavailable.' };
  }

  try {
    const { data, error } = await supabase
      .from('advertisements')
      .update({ status: nextActive ? 'active' : 'paused' })
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      return {
        ad: null,
        error: error?.message || 'Unable to update advertisement status.',
      };
    }

    return { ad: mapRowToAdCampaign(data as SupabaseAdRecord), error: null };
  } catch (err) {
    return {
      ad: null,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while toggling advertisement status.',
    };
  }
}

export async function deleteAdInSupabase(id: string): Promise<{ error: string | null }> {
  const authError = await ensureAuthorizedAdStaff();
  if (authError || !supabase) {
    return { error: authError ?? 'Supabase client unavailable.' };
  }

  try {
    const { error } = await supabase.from('advertisements').delete().eq('id', id);
    if (error) {
      return { error: error.message || 'Unable to delete advertisement.' };
    }
    return { error: null };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while deleting advertisement.',
    };
  }
}

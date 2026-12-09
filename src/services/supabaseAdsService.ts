import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { AdCampaign, AdSlotLocation } from '../types';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';

export interface SupabaseAdRecord {
  id: string;
  name?: string | null;
  title?: string | null;
  campaign_name?: string | null;
  advertiser?: string | null;
  advertiser_name?: string | null;
  client_name?: string | null;
  sponsor?: string | null;
  advertiser_email?: string | null;
  contact_email?: string | null;
  slot?: string | null;
  placement?: string | null;
  location?: string | null;
  position?: string | null;
  headline?: string | null;
  copy?: string | null;
  description?: string | null;
  body?: string | null;
  cta_label?: string | null;
  cta_text?: string | null;
  button_label?: string | null;
  target_url?: string | null;
  destination_url?: string | null;
  link_url?: string | null;
  url?: string | null;
  image_url?: string | null;
  start_date?: string | null;
  starts_at?: string | null;
  end_date?: string | null;
  ends_at?: string | null;
  impressions?: number | null;
  clicks?: number | null;
  status?: string | null;
  is_active?: boolean | null;
  active?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface AdsSchemaHints {
  columns: string[];
  nameColumn: 'name' | 'title' | 'campaign_name' | null;
  advertiserColumn: 'advertiser' | 'advertiser_name' | 'client_name' | 'sponsor' | null;
  emailColumn: 'advertiser_email' | 'contact_email' | null;
  slotColumn: 'placement' | 'slot' | 'location' | 'position';
  headlineColumn: 'headline' | 'title' | null;
  copyColumn: 'copy' | 'description' | 'body' | null;
  ctaColumn: 'cta_label' | 'cta_text' | 'button_label' | null;
  targetUrlColumn: 'target_url' | 'destination_url' | 'link_url' | 'url';
  imageColumn: 'image_url';
  startDateColumn: 'start_date' | 'starts_at' | null;
  endDateColumn: 'end_date' | 'ends_at' | null;
  activeColumn: 'is_active' | 'active' | null;
  hasStatus: boolean;
  hasImpressions: boolean;
  hasClicks: boolean;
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
  name?: string;
  advertiser: string;
  advertiserEmail?: string;
  slot: AdSlotLocation;
  headline: string;
  copy?: string;
  ctaLabel?: string;
  targetUrl: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  active: boolean;
}

const DEFAULT_SCHEMA_HINTS: AdsSchemaHints = {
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

export const AD_PLACEMENT_OPTIONS: { value: AdSlotLocation; label: string }[] = [
  { value: 'header', label: 'Header' },
  { value: 'home_editorial', label: 'Homepage' },
  { value: 'sidebar', label: 'Sidebar' },
  { value: 'in_article', label: 'In-article' },
  { value: 'footer', label: 'Footer' },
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
    // Allow plain domain inputs only if user typed e.g. "example.com" -> normalize to https://
    if (/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
  }
  return '/advertise';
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

export function detectAdsSchemaHints(rows: SupabaseAdRecord[]): AdsSchemaHints {
  const sample = rows[0];
  if (!sample) {
    return DEFAULT_SCHEMA_HINTS;
  }

  const columns = Object.keys(sample);
  const has = (col: string) => col in sample;

  const nameColumn: AdsSchemaHints['nameColumn'] = has('name')
    ? 'name'
    : has('campaign_name')
      ? 'campaign_name'
      : has('title')
        ? 'title'
        : null;

  const advertiserColumn: AdsSchemaHints['advertiserColumn'] = has('advertiser')
    ? 'advertiser'
    : has('advertiser_name')
      ? 'advertiser_name'
      : has('client_name')
        ? 'client_name'
        : has('sponsor')
          ? 'sponsor'
          : null;

  const emailColumn: AdsSchemaHints['emailColumn'] = has('advertiser_email')
    ? 'advertiser_email'
    : has('contact_email')
      ? 'contact_email'
      : null;

  const slotColumn: AdsSchemaHints['slotColumn'] = has('placement')
    ? 'placement'
    : has('slot')
      ? 'slot'
      : has('location')
        ? 'location'
        : has('position')
          ? 'position'
          : 'placement';

  const headlineColumn: AdsSchemaHints['headlineColumn'] = has('headline')
    ? 'headline'
    : has('title') && nameColumn !== 'title'
      ? 'title'
      : null;

  const copyColumn: AdsSchemaHints['copyColumn'] = has('copy')
    ? 'copy'
    : has('description')
      ? 'description'
      : has('body')
        ? 'body'
        : null;

  const ctaColumn: AdsSchemaHints['ctaColumn'] = has('cta_label')
    ? 'cta_label'
    : has('cta_text')
      ? 'cta_text'
      : has('button_label')
        ? 'button_label'
        : null;

  const targetUrlColumn: AdsSchemaHints['targetUrlColumn'] = has('target_url')
    ? 'target_url'
    : has('destination_url')
      ? 'destination_url'
      : has('link_url')
        ? 'link_url'
        : has('url')
          ? 'url'
          : 'target_url';

  const startDateColumn: AdsSchemaHints['startDateColumn'] = has('start_date')
    ? 'start_date'
    : has('starts_at')
      ? 'starts_at'
      : null;

  const endDateColumn: AdsSchemaHints['endDateColumn'] = has('end_date')
    ? 'end_date'
    : has('ends_at')
      ? 'ends_at'
      : null;

  const activeColumn: AdsSchemaHints['activeColumn'] = has('is_active')
    ? 'is_active'
    : has('active')
      ? 'active'
      : null;

  return {
    columns,
    nameColumn,
    advertiserColumn,
    emailColumn,
    slotColumn,
    headlineColumn,
    copyColumn,
    ctaColumn,
    targetUrlColumn,
    imageColumn: 'image_url',
    startDateColumn,
    endDateColumn,
    activeColumn,
    hasStatus: has('status'),
    hasImpressions: has('impressions'),
    hasClicks: has('clicks'),
  };
}

export function mapRowToAdCampaign(row: SupabaseAdRecord): AdCampaign {
  const slot = normalizeAdSlot(
    firstNonEmptyString(row.placement, row.slot, row.location, row.position),
  );
  const advertiser =
    firstNonEmptyString(row.advertiser, row.advertiser_name, row.client_name, row.sponsor) ||
    'GNH Sponsor';
  const name =
    firstNonEmptyString(row.name, row.campaign_name, row.title) ||
    `${formatAdPlacementLabel(slot)} — ${advertiser}`;
  const headline =
    firstNonEmptyString(row.headline, row.title, row.name, row.campaign_name) || name;
  const copy = firstNonEmptyString(row.copy, row.description, row.body);
  const ctaLabel =
    firstNonEmptyString(row.cta_label, row.cta_text, row.button_label) || 'Learn More';
  const targetUrl = sanitizeAdTargetUrl(
    firstNonEmptyString(row.target_url, row.destination_url, row.link_url, row.url),
  );
  const imageUrl = firstNonEmptyString(row.image_url) || undefined;
  const advertiserEmail = firstNonEmptyString(row.advertiser_email, row.contact_email) || undefined;
  const startDate = normalizeDateInputValue(row.start_date ?? row.starts_at);
  const endDate = normalizeDateInputValue(row.end_date ?? row.ends_at);
  const impressions =
    typeof row.impressions === 'number' && Number.isFinite(row.impressions)
      ? row.impressions
      : 0;
  const clicks =
    typeof row.clicks === 'number' && Number.isFinite(row.clicks) ? row.clicks : 0;

  const statusText = typeof row.status === 'string' && row.status.trim() ? row.status.trim() : '';
  const active =
    typeof row.is_active === 'boolean'
      ? row.is_active
      : typeof row.active === 'boolean'
        ? row.active
        : statusText
          ? ['active', 'live', 'published', 'enabled'].includes(statusText.toLowerCase())
          : true;

  return {
    id: String(row.id),
    name,
    advertiser,
    advertiserEmail,
    slot,
    headline,
    copy,
    ctaLabel,
    targetUrl,
    imageUrl,
    startDate,
    endDate,
    impressions,
    clicks,
    status: statusText || (active ? 'active' : 'paused'),
    active,
  };
}

export async function testSupabaseAdsRead(): Promise<AdsConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      ads: [],
      rawRows: [],
      schemaHints: DEFAULT_SCHEMA_HINTS,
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
      .limit(100);

    if (error) {
      return {
        status: 'error',
        ads: [],
        rawRows: [],
        schemaHints: DEFAULT_SCHEMA_HINTS,
        error: error.message || 'Failed to load advertisements from Supabase.',
        testedAt,
      };
    }

    const rawRows = Array.isArray(data) ? (data as SupabaseAdRecord[]) : [];
    const schemaHints = detectAdsSchemaHints(rawRows);
    const ads = rawRows.map(mapRowToAdCampaign);

    return {
      status: 'connected',
      ads,
      rawRows,
      schemaHints,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      ads: [],
      rawRows: [],
      schemaHints: DEFAULT_SCHEMA_HINTS,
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

function buildAdPayload(
  input: AdMutationInput,
  hints: AdsSchemaHints,
  isCreate: boolean,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const advertiser = input.advertiser.trim();
  const headline = input.headline.trim();
  const campaignName =
    input.name?.trim() || `${formatAdPlacementLabel(input.slot)} — ${advertiser}`;
  const cleanTargetUrl = sanitizeAdTargetUrl(input.targetUrl);
  const cleanImageUrl = input.imageUrl?.trim() || null;

  if (hints.nameColumn) {
    payload[hints.nameColumn] = campaignName;
  }
  if (hints.advertiserColumn) {
    payload[hints.advertiserColumn] = advertiser;
  }
  if (hints.emailColumn) {
    payload[hints.emailColumn] = input.advertiserEmail?.trim() || null;
  }

  payload[hints.slotColumn] = input.slot;

  if (hints.headlineColumn && hints.headlineColumn !== hints.nameColumn) {
    payload[hints.headlineColumn] = headline;
  } else if (hints.headlineColumn === 'title' && !hints.nameColumn) {
    payload.title = headline;
  }

  if (hints.copyColumn) {
    payload[hints.copyColumn] = input.copy?.trim() ?? '';
  }
  if (hints.ctaColumn) {
    payload[hints.ctaColumn] = input.ctaLabel?.trim() || 'Learn More';
  }

  payload[hints.targetUrlColumn] = cleanTargetUrl;
  payload.image_url = cleanImageUrl;

  if (hints.startDateColumn) {
    payload[hints.startDateColumn] = input.startDate?.trim() || null;
  }
  if (hints.endDateColumn) {
    payload[hints.endDateColumn] = input.endDate?.trim() || null;
  }

  if (hints.activeColumn) {
    payload[hints.activeColumn] = input.active;
  }

  if (hints.hasStatus) {
    const cleanStatus = input.status?.trim();
    if (cleanStatus) {
      payload.status = input.active
        ? cleanStatus.toLowerCase() === 'paused'
          ? 'active'
          : cleanStatus
        : 'paused';
    } else {
      payload.status = input.active ? 'active' : 'paused';
    }
  }

  if (isCreate) {
    if (hints.hasImpressions) payload.impressions = 0;
    if (hints.hasClicks) payload.clicks = 0;
  }

  return payload;
}

const COLUMN_FALLBACKS: Record<string, string | null> = {
  placement: 'slot',
  slot: null,
  name: 'title',
  title: null,
  advertiser: 'advertiser_name',
  advertiser_name: null,
  advertiser_email: 'contact_email',
  contact_email: null,
  copy: 'description',
  description: null,
  cta_label: 'cta_text',
  cta_text: null,
  target_url: 'destination_url',
  destination_url: 'link_url',
  link_url: null,
  start_date: 'starts_at',
  starts_at: null,
  end_date: 'ends_at',
  ends_at: null,
  is_active: 'active',
  active: null,
  status: null,
  impressions: null,
  clicks: null,
};

function extractMissingColumn(errorMessage: string): string | null {
  const match = errorMessage.match(/Could not find the '([^']+)' column/i);
  if (match?.[1]) return match[1];
  const pgMatch = errorMessage.match(/column "([^"]+)" of relation "advertisements" does not exist/i);
  return pgMatch?.[1] ?? null;
}

function adaptPayloadForMissingColumn(
  payload: Record<string, unknown>,
  missingCol: string,
): Record<string, unknown> | null {
  if (!(missingCol in payload)) return null;
  const next = { ...payload };
  const val = next[missingCol];
  delete next[missingCol];

  const fallback = COLUMN_FALLBACKS[missingCol];
  if (fallback && !(fallback in next)) {
    next[fallback] = val;
  }
  return next;
}

export async function createAdInSupabase(
  input: AdMutationInput,
  hints: AdsSchemaHints,
): Promise<{ ad: AdCampaign | null; error: string | null }> {
  const authError = await ensureAuthorizedAdStaff();
  if (authError || !supabase) {
    return { ad: null, error: authError ?? 'Supabase client unavailable.' };
  }

  if (!input.advertiser.trim() || !input.headline.trim()) {
    return { ad: null, error: 'Advertiser name and headline are required.' };
  }

  try {
    let payload = buildAdPayload(input, hints, true);

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const { data, error } = await supabase
        .from('advertisements')
        .insert(payload)
        .select('*')
        .single();

      if (!error && data) {
        return { ad: mapRowToAdCampaign(data as SupabaseAdRecord), error: null };
      }

      const missingCol = error?.message ? extractMissingColumn(error.message) : null;
      if (missingCol) {
        const adapted = adaptPayloadForMissingColumn(payload, missingCol);
        if (adapted) {
          payload = adapted;
          continue;
        }
      }

      return {
        ad: null,
        error: error?.message || 'Unable to create advertisement in Supabase.',
      };
    }

    return { ad: null, error: 'Unable to align advertisement payload with database columns.' };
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
  hints: AdsSchemaHints,
): Promise<{ ad: AdCampaign | null; error: string | null }> {
  const authError = await ensureAuthorizedAdStaff();
  if (authError || !supabase) {
    return { ad: null, error: authError ?? 'Supabase client unavailable.' };
  }

  if (!input.advertiser.trim() || !input.headline.trim()) {
    return { ad: null, error: 'Advertiser name and headline are required.' };
  }

  try {
    let payload = buildAdPayload(input, hints, false);

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const { data, error } = await supabase
        .from('advertisements')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        return { ad: mapRowToAdCampaign(data as SupabaseAdRecord), error: null };
      }

      const missingCol = error?.message ? extractMissingColumn(error.message) : null;
      if (missingCol) {
        const adapted = adaptPayloadForMissingColumn(payload, missingCol);
        if (adapted) {
          payload = adapted;
          continue;
        }
      }

      return {
        ad: null,
        error: error?.message || 'Unable to update advertisement in Supabase.',
      };
    }

    return { ad: null, error: 'Unable to align advertisement update with database columns.' };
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
  hints: AdsSchemaHints,
): Promise<{ ad: AdCampaign | null; error: string | null }> {
  const authError = await ensureAuthorizedAdStaff();
  if (authError || !supabase) {
    return { ad: null, error: authError ?? 'Supabase client unavailable.' };
  }

  try {
    let patch: Record<string, unknown> = {};
    if (hints.activeColumn) {
      patch[hints.activeColumn] = nextActive;
    }
    if (hints.hasStatus) {
      patch.status = nextActive ? 'active' : 'paused';
    }
    if (Object.keys(patch).length === 0) {
      patch = { is_active: nextActive };
    }

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const { data, error } = await supabase
        .from('advertisements')
        .update(patch)
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        return { ad: mapRowToAdCampaign(data as SupabaseAdRecord), error: null };
      }

      const missingCol = error?.message ? extractMissingColumn(error.message) : null;
      if (missingCol) {
        const adapted = adaptPayloadForMissingColumn(patch, missingCol);
        if (adapted && Object.keys(adapted).length > 0) {
          patch = adapted;
          continue;
        }
      }

      return {
        ad: null,
        error: error?.message || 'Unable to update advertisement status.',
      };
    }

    return { ad: null, error: 'Unable to update advertisement status in Supabase.' };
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

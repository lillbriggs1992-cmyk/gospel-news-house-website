import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { EventStatus, GospelEvent } from '../types';
import { slugify } from './contentRepository';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';
import { deleteMediaImageByUrl } from './supabaseStorageService';

export interface SupabaseEventRecord {
  id: string;
  title?: string | null;
  slug?: string | null;
  category?: string | null;
  event_type?: string | null;
  event_date?: string | null;
  start_date?: string | null;
  date?: string | null;
  end_date?: string | null;
  event_time?: string | null;
  start_time?: string | null;
  time?: string | null;
  venue?: string | null;
  location?: string | null;
  city?: string | null;
  country?: string | null;
  banner_image?: string | null;
  poster_image?: string | null;
  image_url?: string | null;
  cover_image?: string | null;
  description?: string | null;
  summary?: string | null;
  details?: string | null;
  ticket_url?: string | null;
  registration_url?: string | null;
  tickets_url?: string | null;
  organizer?: string | null;
  organizer_name?: string | null;
  admission?: string | null;
  ticket_price?: string | null;
  status?: string | null;
  is_featured?: boolean | null;
  featured?: boolean | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface EventsSchemaHints {
  detectedFromRows: boolean;
  columns: string[];
  categoryColumn: 'category' | 'event_type';
  dateColumn: 'event_date' | 'start_date' | 'date';
  endDateColumn: 'end_date' | null;
  timeColumn: 'event_time' | 'start_time' | 'time' | null;
  venueColumn: 'venue' | 'location';
  cityColumn: 'city' | null;
  countryColumn: 'country' | null;
  imageColumn: 'banner_image' | 'poster_image' | 'image_url' | 'cover_image';
  descriptionColumn: 'description' | 'summary' | 'details' | null;
  ticketUrlColumn: 'ticket_url' | 'registration_url' | 'tickets_url' | null;
  registrationUrlColumn: 'registration_url' | null;
  organizerColumn: 'organizer' | 'organizer_name' | null;
  admissionColumn: 'admission' | 'ticket_price' | null;
  statusColumn: 'status' | null;
  featuredColumn: 'is_featured' | 'featured' | null;
  publishedAtColumn: 'published_at' | null;
  updatedAtColumn: 'updated_at' | null;
}

export interface EventsConnectionResult {
  status: SupabaseConnectionStatus;
  events: GospelEvent[];
  schemaHints: EventsSchemaHints;
  schemaWarnings: string[];
  error: string | null;
  testedAt: string;
}

export interface EventMutationInput {
  slug?: string;
  title: string;
  category: GospelEvent['category'];
  date: string;
  endDate?: string;
  time: string;
  venue: string;
  city: string;
  country: string;
  posterImage: string;
  description: string;
  ticketUrl?: string;
  registrationUrl?: string;
  organizer?: string;
  admission?: string;
  status: EventStatus;
  featured: boolean;
}

const DEFAULT_EVENT_BANNER = '/src/assets/images/hero_gospel_worship_1796586508979.jpg';

const DEFAULT_EVENTS_HINTS: EventsSchemaHints = {
  detectedFromRows: false,
  columns: [],
  categoryColumn: 'category',
  dateColumn: 'event_date',
  endDateColumn: 'end_date',
  timeColumn: 'event_time',
  venueColumn: 'venue',
  cityColumn: 'city',
  countryColumn: 'country',
  imageColumn: 'banner_image',
  descriptionColumn: 'description',
  ticketUrlColumn: 'ticket_url',
  registrationUrlColumn: 'registration_url',
  organizerColumn: 'organizer',
  admissionColumn: 'admission',
  statusColumn: 'status',
  featuredColumn: 'is_featured',
  publishedAtColumn: 'published_at',
  updatedAtColumn: 'updated_at',
};

export function sanitizeEventUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function isValidEventUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return Boolean(sanitizeEventUrl(trimmed));
}

function normalizeEventCategory(raw?: string | null): GospelEvent['category'] {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('concert')) return 'Concert';
  if (lower.includes('conference') || lower.includes('summit') || lower.includes('symposium')) {
    return 'Conference';
  }
  if (lower.includes('festival')) return 'Festival';
  return 'Worship Night';
}

export function normalizeEventStatus(raw?: string | null): EventStatus {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'draft') return 'draft';
  if (lower === 'cancelled' || lower === 'canceled') return 'cancelled';
  if (lower === 'completed' || lower === 'past') return 'completed';
  return 'published';
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isPastEvent(evt: GospelEvent, referenceDate = getTodayIsoDate()): boolean {
  const effectiveStatus = evt.status ?? 'published';
  if (effectiveStatus === 'completed') return true;
  if (effectiveStatus === 'cancelled') return false;
  const compareDate = (evt.endDate || evt.date || '').slice(0, 10);
  if (!compareDate) return false;
  return compareDate < referenceDate;
}

export function getEffectiveTicketLink(evt: GospelEvent): string | undefined {
  return sanitizeEventUrl(evt.ticketUrl) || sanitizeEventUrl(evt.registrationUrl);
}

export function detectEventsSchemaHints(rows: SupabaseEventRecord[]): EventsSchemaHints {
  if (!rows || rows.length === 0) return { ...DEFAULT_EVENTS_HINTS };

  const columnSet = new Set<string>();
  for (const row of rows) {
    Object.keys(row).forEach((k) => columnSet.add(k));
  }
  const has = (col: string) => columnSet.has(col);

  return {
    detectedFromRows: true,
    columns: Array.from(columnSet).sort(),
    categoryColumn: has('category') ? 'category' : has('event_type') ? 'event_type' : 'category',
    dateColumn: has('event_date')
      ? 'event_date'
      : has('start_date')
        ? 'start_date'
        : has('date')
          ? 'date'
          : 'event_date',
    endDateColumn: has('end_date') ? 'end_date' : null,
    timeColumn: has('event_time')
      ? 'event_time'
      : has('start_time')
        ? 'start_time'
        : has('time')
          ? 'time'
          : null,
    venueColumn: has('venue') ? 'venue' : has('location') ? 'location' : 'venue',
    cityColumn: has('city') ? 'city' : null,
    countryColumn: has('country') ? 'country' : null,
    imageColumn: has('banner_image')
      ? 'banner_image'
      : has('poster_image')
        ? 'poster_image'
        : has('image_url')
          ? 'image_url'
          : has('cover_image')
            ? 'cover_image'
            : 'banner_image',
    descriptionColumn: has('description')
      ? 'description'
      : has('summary')
        ? 'summary'
        : has('details')
          ? 'details'
          : null,
    ticketUrlColumn: has('ticket_url')
      ? 'ticket_url'
      : has('registration_url')
        ? 'registration_url'
        : has('tickets_url')
          ? 'tickets_url'
          : null,
    registrationUrlColumn: has('registration_url') ? 'registration_url' : null,
    organizerColumn: has('organizer')
      ? 'organizer'
      : has('organizer_name')
        ? 'organizer_name'
        : null,
    admissionColumn: has('admission')
      ? 'admission'
      : has('ticket_price')
        ? 'ticket_price'
        : null,
    statusColumn: has('status') ? 'status' : null,
    featuredColumn: has('is_featured')
      ? 'is_featured'
      : has('featured')
        ? 'featured'
        : null,
    publishedAtColumn: has('published_at') ? 'published_at' : null,
    updatedAtColumn: has('updated_at') ? 'updated_at' : null,
  };
}

function collectEventsSchemaWarnings(hints: EventsSchemaHints): string[] {
  if (!hints.detectedFromRows) return [];
  const warnings: string[] = [];
  if (!hints.statusColumn) {
    warnings.push(
      'public.events is missing a `status` column; all fetched events default to Published.',
    );
  }
  if (!hints.ticketUrlColumn) {
    warnings.push(
      'public.events is missing `ticket_url` / `registration_url`; ticket links cannot persist until added.',
    );
  }
  return warnings;
}

export function mapRowToGospelEvent(row: SupabaseEventRecord): GospelEvent {
  const title = (row.title || '').trim() || 'Untitled Gospel Event';
  const slug = (row.slug || '').trim() || slugify(title) || row.id;
  const rawDate =
    (row.event_date || row.start_date || row.date || '').slice(0, 10) || getTodayIsoDate();
  const rawEndDate = row.end_date ? String(row.end_date).slice(0, 10) : undefined;

  const posterImage =
    (row.banner_image || row.poster_image || row.image_url || row.cover_image || '').trim() ||
    DEFAULT_EVENT_BANNER;

  const ticketUrl = sanitizeEventUrl(row.ticket_url || row.tickets_url) || '';
  const registrationUrl = sanitizeEventUrl(row.registration_url) || '';

  return {
    id: row.id,
    slug,
    title,
    category: normalizeEventCategory(row.category || row.event_type),
    date: rawDate,
    endDate: rawEndDate,
    time: (row.event_time || row.start_time || row.time || '').trim() || '18:00',
    venue: (row.venue || row.location || '').trim() || 'TBA',
    city: (row.city || '').trim() || 'Lagos',
    country: (row.country || '').trim() || 'Nigeria',
    posterImage,
    description:
      (row.description || row.summary || row.details || '').trim() ||
      `${title} — Gospel News House event listing.`,
    ticketUrl: ticketUrl || registrationUrl,
    registrationUrl: registrationUrl || undefined,
    organizer: (row.organizer || row.organizer_name || '').trim() || undefined,
    admission: (row.admission || row.ticket_price || '').trim() || undefined,
    status: normalizeEventStatus(row.status),
    featured: Boolean(row.is_featured ?? row.featured),
    publishedAt: row.published_at || row.created_at || undefined,
    createdAt: row.created_at || undefined,
  };
}

function buildEventPayload(
  input: EventMutationInput,
  hints: EventsSchemaHints,
): Record<string, unknown> {
  const slug = input.slug?.trim() ? slugify(input.slug) : slugify(input.title);
  const payload: Record<string, unknown> = {
    title: input.title.trim(),
    slug: slug || `event-${Date.now().toString(36)}`,
  };

  payload[hints.categoryColumn] = input.category;
  payload[hints.dateColumn] = input.date;
  if (hints.endDateColumn) {
    payload[hints.endDateColumn] = input.endDate?.trim() || null;
  }
  if (hints.timeColumn) {
    payload[hints.timeColumn] = input.time.trim() || '18:00';
  }
  payload[hints.venueColumn] = input.venue.trim();
  if (hints.cityColumn) {
    payload[hints.cityColumn] = input.city.trim() || 'Lagos';
  }
  if (hints.countryColumn) {
    payload[hints.countryColumn] = input.country.trim() || 'Nigeria';
  }
  payload[hints.imageColumn] = input.posterImage.trim() || DEFAULT_EVENT_BANNER;
  if (hints.descriptionColumn) {
    payload[hints.descriptionColumn] =
      input.description.trim() || `${input.title.trim()} at ${input.venue.trim()}.`;
  }
  const cleanTicket = sanitizeEventUrl(input.ticketUrl);
  const cleanReg = sanitizeEventUrl(input.registrationUrl);
  if (hints.ticketUrlColumn) {
    payload[hints.ticketUrlColumn] = cleanTicket || cleanReg || null;
  }
  if (hints.registrationUrlColumn && hints.registrationUrlColumn !== hints.ticketUrlColumn) {
    payload[hints.registrationUrlColumn] = cleanReg || cleanTicket || null;
  }
  if (hints.organizerColumn) {
    payload[hints.organizerColumn] = input.organizer?.trim() || null;
  }
  if (hints.admissionColumn) {
    payload[hints.admissionColumn] = input.admission?.trim() || null;
  }
  if (hints.statusColumn) {
    payload[hints.statusColumn] = input.status;
  }
  if (hints.featuredColumn) {
    payload[hints.featuredColumn] = input.featured;
  }
  if (hints.publishedAtColumn) {
    payload[hints.publishedAtColumn] =
      input.status === 'published' || input.status === 'completed'
        ? new Date().toISOString()
        : null;
  }
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  return payload;
}

function parseMissingColumnFromPostgrest(message?: string | null): string | null {
  if (!message) return null;
  const patterns = [
    /Could not find the '([^']+)' column/i,
    /column "([^"]+)" of relation "[^"]+" does not exist/i,
    /column [a-zA-Z0-9_]+\.([a-zA-Z0-9_]+) does not exist/i,
  ];
  for (const re of patterns) {
    const match = message.match(re);
    if (match?.[1]) return match[1];
  }
  return null;
}

async function executeEventWriteWithFallback(
  mode: 'insert' | 'update',
  initialPayload: Record<string, unknown>,
  eventId?: string,
): Promise<{
  row: SupabaseEventRecord | null;
  error: string | null;
  missingColumns: string[];
}> {
  if (!supabase) {
    return { row: null, error: 'Supabase client unavailable.', missingColumns: [] };
  }

  const payload = { ...initialPayload };
  const missingColumns: string[] = [];

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const query =
      mode === 'insert'
        ? supabase.from('events').insert([payload]).select('*').single()
        : supabase.from('events').update(payload).eq('id', eventId!).select('*').single();

    const { data, error } = await query;

    if (!error && data) {
      return {
        row: data as SupabaseEventRecord,
        error: null,
        missingColumns,
      };
    }

    const missingCol = parseMissingColumnFromPostgrest(error?.message);
    if (missingCol && Object.prototype.hasOwnProperty.call(payload, missingCol)) {
      missingColumns.push(missingCol);
      const removedValue = payload[missingCol];
      delete payload[missingCol];

      if (missingCol === 'event_date' && !Object.prototype.hasOwnProperty.call(payload, 'start_date')) {
        payload.start_date = removedValue;
      } else if (
        missingCol === 'start_date' &&
        !Object.prototype.hasOwnProperty.call(payload, 'date')
      ) {
        payload.date = removedValue;
      } else if (
        missingCol === 'event_time' &&
        !Object.prototype.hasOwnProperty.call(payload, 'time')
      ) {
        payload.time = removedValue;
      } else if (
        missingCol === 'banner_image' &&
        !Object.prototype.hasOwnProperty.call(payload, 'poster_image')
      ) {
        payload.poster_image = removedValue;
      } else if (
        missingCol === 'poster_image' &&
        !Object.prototype.hasOwnProperty.call(payload, 'image_url')
      ) {
        payload.image_url = removedValue;
      } else if (
        missingCol === 'is_featured' &&
        !Object.prototype.hasOwnProperty.call(payload, 'featured')
      ) {
        payload.featured = removedValue;
      } else if (
        missingCol === 'ticket_url' &&
        !Object.prototype.hasOwnProperty.call(payload, 'registration_url')
      ) {
        payload.registration_url = removedValue;
      } else if (
        missingCol === 'venue' &&
        !Object.prototype.hasOwnProperty.call(payload, 'location')
      ) {
        payload.location = removedValue;
      }
      continue;
    }

    return {
      row: null,
      error: error?.message || 'Unable to save event in Supabase.',
      missingColumns,
    };
  }

  return {
    row: null,
    error: 'Unable to reconcile public.events columns.',
    missingColumns,
  };
}

async function verifyEditorOrAdminSession(): Promise<{
  authorized: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      authorized: false,
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
    };
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session?.user) {
    return {
      authorized: false,
      error: 'Authentication required: sign in as an admin or editor to manage events.',
    };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized) {
    return {
      authorized: false,
      error: verification.error ?? 'Your account does not have permission to manage events.',
    };
  }

  if (verification.role !== 'admin' && verification.role !== 'editor') {
    return {
      authorized: false,
      error: 'Only administrators and editors can create, edit, publish, or delete events.',
    };
  }

  return { authorized: true };
}

export async function testAndFetchEvents(): Promise<EventsConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      events: [],
      schemaHints: { ...DEFAULT_EVENTS_HINTS },
      schemaWarnings: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase.from('events').select('*').limit(200);

    if (error) {
      return {
        status: 'error',
        events: [],
        schemaHints: { ...DEFAULT_EVENTS_HINTS },
        schemaWarnings: [],
        error: error.message || 'Failed to query public.events.',
        testedAt,
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseEventRecord[]) : [];
    const schemaHints = detectEventsSchemaHints(rows);
    const schemaWarnings = collectEventsSchemaWarnings(schemaHints);
    const events = rows
      .map(mapRowToGospelEvent)
      .sort((a, b) => (new Date(a.date).getTime() || 0) - (new Date(b.date).getTime() || 0));

    return {
      status: 'connected',
      events,
      schemaHints,
      schemaWarnings,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      events: [],
      schemaHints: { ...DEFAULT_EVENTS_HINTS },
      schemaWarnings: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.events.',
      testedAt,
    };
  }
}

export async function createEventInSupabase(
  input: EventMutationInput,
  hints: EventsSchemaHints,
): Promise<{
  ok: boolean;
  event?: GospelEvent;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload = buildEventPayload(input, hints);
  const { row, error, missingColumns } = await executeEventWriteWithFallback('insert', payload);

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to insert event into public.events.',
    };
  }

  return {
    ok: true,
    event: mapRowToGospelEvent(row),
    warning:
      missingColumns.length > 0
        ? `Saved event, though these columns do not exist on public.events: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function updateEventInSupabase(
  id: string,
  input: EventMutationInput,
  hints: EventsSchemaHints,
  previousImageUrl?: string,
  allEvents: GospelEvent[] = [],
): Promise<{
  ok: boolean;
  event?: GospelEvent;
  error?: string;
  warning?: string;
}> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload = buildEventPayload(input, hints);
  const { row, error, missingColumns } = await executeEventWriteWithFallback(
    'update',
    payload,
    id,
  );

  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Failed to update event in public.events.',
    };
  }

  const updated = mapRowToGospelEvent(row);

  if (
    previousImageUrl &&
    previousImageUrl !== updated.posterImage &&
    !allEvents.some((e) => e.id !== id && e.posterImage === previousImageUrl)
  ) {
    void deleteMediaImageByUrl(previousImageUrl);
  }

  return {
    ok: true,
    event: updated,
    warning:
      missingColumns.length > 0
        ? `Updated event, though these columns do not exist on public.events: ${missingColumns.join(', ')}.`
        : undefined,
  };
}

export async function updateEventStatusInSupabase(
  id: string,
  patch: { status?: EventStatus; featured?: boolean },
  hints: EventsSchemaHints,
): Promise<{ ok: boolean; event?: GospelEvent; error?: string }> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const payload: Record<string, unknown> = {};
  if (typeof patch.status === 'string') {
    payload[hints.statusColumn || 'status'] = patch.status;
    if ((patch.status === 'published' || patch.status === 'completed') && hints.publishedAtColumn) {
      payload[hints.publishedAtColumn] = new Date().toISOString();
    }
  }
  if (typeof patch.featured === 'boolean') {
    payload[hints.featuredColumn || 'is_featured'] = patch.featured;
  }
  if (hints.updatedAtColumn) {
    payload[hints.updatedAtColumn] = new Date().toISOString();
  }

  const { row, error } = await executeEventWriteWithFallback('update', payload, id);
  if (error || !row) {
    return {
      ok: false,
      error: error ?? 'Unable to update event status in public.events.',
    };
  }

  return {
    ok: true,
    event: mapRowToGospelEvent(row),
  };
}

export async function deleteEventInSupabase(
  eventItem: GospelEvent,
  allEvents: GospelEvent[] = [],
): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyEditorOrAdminSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  try {
    const { error } = await supabase.from('events').delete().eq('id', eventItem.id);
    if (error) {
      return {
        ok: false,
        error: error.message || 'Unable to delete event from public.events.',
      };
    }

    const stillUsedBanner = allEvents.some(
      (e) => e.id !== eventItem.id && e.posterImage === eventItem.posterImage,
    );
    if (eventItem.posterImage && !stillUsedBanner) {
      void deleteMediaImageByUrl(eventItem.posterImage);
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error while deleting event.',
    };
  }
}

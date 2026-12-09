import { useCallback, useEffect, useState } from 'react';
import { EventStatus, GospelEvent } from '../types';
import {
  createEventInSupabase,
  deleteEventInSupabase,
  EventMutationInput,
  EventsConnectionResult,
  EventsSchemaHints,
  testAndFetchEvents,
  updateEventInSupabase,
  updateEventStatusInSupabase,
} from '../services/supabaseEventsService';
import { SupabaseConnectionStatus } from '../services/supabaseCategoriesService';

export interface EventMutationOutcome {
  ok: boolean;
  event?: GospelEvent;
  error?: string;
  warning?: string;
}

export interface UseSupabaseEventsState {
  status: SupabaseConnectionStatus;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  schemaWarnings: string[];
  events: GospelEvent[];
  testedAt: string | null;
  retest: () => Promise<EventsConnectionResult>;
  createEvent: (input: EventMutationInput) => Promise<EventMutationOutcome>;
  updateEvent: (
    id: string,
    input: EventMutationInput,
    previousImageUrl?: string,
  ) => Promise<EventMutationOutcome>;
  updateEventFlags: (
    id: string,
    patch: { status?: EventStatus; featured?: boolean },
  ) => Promise<EventMutationOutcome>;
  deleteEvent: (eventItem: GospelEvent) => Promise<{ ok: boolean; error?: string }>;
}

const EMPTY_HINTS: EventsSchemaHints = {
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

export function useSupabaseEvents(): UseSupabaseEventsState {
  const [status, setStatus] = useState<SupabaseConnectionStatus>('loading');
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaWarnings, setSchemaWarnings] = useState<string[]>([]);
  const [events, setEvents] = useState<GospelEvent[]>([]);
  const [schemaHints, setSchemaHints] = useState<EventsSchemaHints>(EMPTY_HINTS);
  const [testedAt, setTestedAt] = useState<string | null>(null);

  const retest = useCallback(async () => {
    setLoading(true);
    const result = await testAndFetchEvents();
    setStatus(result.status);
    setError(result.error);
    setSchemaWarnings(result.schemaWarnings);
    setEvents(result.events);
    setSchemaHints(result.schemaHints);
    setTestedAt(result.testedAt);
    setLoading(false);
    return result;
  }, []);

  useEffect(() => {
    void retest();
  }, [retest]);

  const createEvent = useCallback(
    async (input: EventMutationInput): Promise<EventMutationOutcome> => {
      setMutating(true);
      try {
        const res = await createEventInSupabase(input, schemaHints);
        if (res.ok && res.event) {
          setEvents((prev) =>
            [...prev.filter((e) => e.id !== res.event!.id), res.event!].sort(
              (a, b) => (new Date(a.date).getTime() || 0) - (new Date(b.date).getTime() || 0),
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

  const updateEvent = useCallback(
    async (
      id: string,
      input: EventMutationInput,
      previousImageUrl?: string,
    ): Promise<EventMutationOutcome> => {
      setMutating(true);
      try {
        const res = await updateEventInSupabase(id, input, schemaHints, previousImageUrl, events);
        if (res.ok && res.event) {
          setEvents((prev) =>
            prev
              .map((e) => (e.id === id ? res.event! : e))
              .sort(
                (a, b) => (new Date(a.date).getTime() || 0) - (new Date(b.date).getTime() || 0),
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
    [schemaHints, events],
  );

  const updateEventFlags = useCallback(
    async (
      id: string,
      patch: { status?: EventStatus; featured?: boolean },
    ): Promise<EventMutationOutcome> => {
      setMutating(true);
      try {
        const res = await updateEventStatusInSupabase(id, patch, schemaHints);
        if (res.ok && res.event) {
          setEvents((prev) => prev.map((e) => (e.id === id ? res.event! : e)));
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

  const deleteEvent = useCallback(
    async (eventItem: GospelEvent): Promise<{ ok: boolean; error?: string }> => {
      setMutating(true);
      try {
        const res = await deleteEventInSupabase(eventItem, events);
        if (res.ok) {
          setEvents((prev) => prev.filter((e) => e.id !== eventItem.id));
          setStatus('connected');
          setError(null);
        }
        return res;
      } finally {
        setMutating(false);
      }
    },
    [events],
  );

  return {
    status,
    loading,
    mutating,
    error,
    schemaWarnings,
    events,
    testedAt,
    retest,
    createEvent,
    updateEvent,
    updateEventFlags,
    deleteEvent,
  };
}

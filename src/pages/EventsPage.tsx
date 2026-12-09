import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  List,
  MapPin,
  Search,
  Ticket,
} from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { getEffectiveTicketLink } from '../services/supabaseEventsService';
import { GospelEvent } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { EventCalendar } from '../components/EventCalendar';
import { NewsletterBand } from '../components/NewsletterBand';

const EVENT_CATS: ('All' | GospelEvent['category'])[] = [
  'All',
  'Worship Night',
  'Concert',
  'Conference',
  'Festival',
];

const EventListingCard: React.FC<{ evt: GospelEvent; isPastSection?: boolean }> = ({
  evt,
  isPastSection = false,
}) => {
  const isCancelled = evt.status === 'cancelled';
  const ticketHref = getEffectiveTicketLink(evt);

  return (
    <article className="bg-white border border-[#E4E0D8] flex flex-col justify-between">
      <div>
        <Link to={`/events/${evt.slug}`} className="block group">
          <EditorialImage
            src={evt.posterImage}
            alt={evt.title}
            aspectClass="aspect-[16/10]"
          />
        </Link>
        <div className="p-5">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-[0.14em]">
            <span className="text-[#8B1E2D] font-semibold">
              {evt.category} · {evt.country}
            </span>
            {isCancelled && (
              <span className="bg-[#FFF5F5] border border-[#8B1E2D] text-[#8B1E2D] px-1.5 py-0.5 font-semibold">
                Cancelled
              </span>
            )}
            {isPastSection && !isCancelled && (
              <span className="bg-[#F0EFEA] border border-[#5C5852]/30 text-[#43403B] px-1.5 py-0.5 font-semibold">
                Completed
              </span>
            )}
          </div>
          <Link to={`/events/${evt.slug}`} className="block mt-1.5 group">
            <h3 className="font-editorial text-2xl font-bold text-[#161513] leading-snug group-hover:text-[#8B1E2D] transition-colors">
              {evt.title}
            </h3>
          </Link>
          <div className="mt-3 space-y-1.5 text-xs text-[#5C5852]">
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#8B1E2D] shrink-0" />
              <span className="font-medium text-[#161513]">
                {formatEditorialDate(evt.date)} · {evt.time}
              </span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#8B1E2D] shrink-0 mt-0.5" />
              <span>
                {evt.venue}, {evt.city}, {evt.country}
              </span>
            </p>
          </div>
          <p className="mt-3 text-sm text-[#5C5852] leading-relaxed line-clamp-3">
            {evt.description}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/events/${evt.slug}`}
          className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#161513] hover:text-[#8B1E2D]"
        >
          <span>Event Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>

        {isCancelled ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-[0.1em] text-[#8B1E2D]">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Cancelled</span>
          </span>
        ) : isPastSection ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C5852]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1F6B43]" />
            <span>Concluded</span>
          </span>
        ) : ticketHref ? (
          <a
            href={ticketHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] transition-colors"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Tickets &amp; Register</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span className="text-[11px] font-mono uppercase text-[#5C5852]">
            Entry at Venue
          </span>
        )}
      </div>
    </article>
  );
};

export const EventsPage: React.FC = () => {
  const { publicEvents, upcomingEvents, pastEvents } = usePublication();
  const [filter, setFilter] = useState<'All' | GospelEvent['category']>('All');
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'all' | 'calendar'>('all');

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    publicEvents.forEach((e) => {
      if (e.country?.trim()) set.add(e.country.trim());
    });
    return Array.from(set).sort();
  }, [publicEvents]);

  const applyFilters = (list: GospelEvent[]) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((e) => {
      if (filter !== 'All' && e.category !== filter) return false;
      if (countryFilter !== 'All' && e.country !== countryFilter) return false;
      if (q) {
        const hit =
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q) ||
          e.country.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  };

  const filteredUpcoming = useMemo(
    () => applyFilters(upcomingEvents),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [upcomingEvents, filter, countryFilter, searchQuery],
  );

  const filteredPast = useMemo(
    () => applyFilters(pastEvents),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pastEvents, filter, countryFilter, searchQuery],
  );

  const filteredCalendarEvents = useMemo(
    () => applyFilters(publicEvents),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [publicEvents, filter, countryFilter, searchQuery],
  );

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513] flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
              Events Calendar
            </p>
            <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
              Gospel Events, Worship Nights &amp; Conferences
            </h1>
            <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
              Upcoming Christian concerts, choral workshops, and worship gatherings across Nigeria,
              Ghana, South Africa, Kenya, the UK, and North America.
            </p>
          </div>
          <Link
            to="/submit"
            className="shrink-0 bg-[#161513] text-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D] transition-colors"
          >
            Submit an Event
          </Link>
        </header>

        {/* Category Filter Tabs & View Mode */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {EVENT_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  filter === cat
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="inline-flex border border-[#E4E0D8] bg-white self-start">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono uppercase tracking-[0.1em] ${
                viewMode === 'all'
                  ? 'bg-[#161513] text-white'
                  : 'text-[#161513] hover:bg-[#FAF8F4]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Listings &amp; Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono uppercase tracking-[0.1em] border-l border-[#E4E0D8] ${
                viewMode === 'calendar'
                  ? 'bg-[#161513] text-white'
                  : 'text-[#161513] hover:bg-[#FAF8F4]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendar Only</span>
            </button>
          </div>
        </div>

        {/* Search & Country Filter */}
        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events by title, venue, city, or country..."
              className="w-full bg-white border border-[#E4E0D8] pl-9 pr-3 py-2 text-sm text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
            />
          </div>
          {availableCountries.length > 0 && (
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="bg-white border border-[#E4E0D8] px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
            >
              <option value="All">All Countries</option>
              {availableCountries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Interactive Monthly Event Calendar */}
        <div className="mt-8">
          <EventCalendar events={filteredCalendarEvents} />
        </div>

        {viewMode === 'all' && (
          <>
            {/* UPCOMING EVENTS SECTION */}
            <div className="mt-12">
              <div className="pb-3 border-b-2 border-[#161513] flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D]">
                    On the Schedule
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#161513]">
                    Upcoming Events ({filteredUpcoming.length})
                  </h2>
                </div>
              </div>

              {filteredUpcoming.length === 0 ? (
                <div className="mt-6 bg-white border border-[#E4E0D8] p-8 text-center text-sm text-[#5C5852]">
                  No upcoming gospel events match the active filters.
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredUpcoming.map((evt) => (
                    <EventListingCard key={evt.id} evt={evt} />
                  ))}
                </div>
              )}
            </div>

            {/* PAST & COMPLETED EVENTS SECTION */}
            <div className="mt-14 pt-10 border-t border-[#E4E0D8]">
              <div className="pb-3 border-b border-[#161513] flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#5C5852]">
                    Event Archive
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#161513]">
                    Past &amp; Completed Events ({filteredPast.length})
                  </h2>
                </div>
              </div>

              {filteredPast.length === 0 ? (
                <div className="mt-6 bg-white border border-[#E4E0D8] p-8 text-center text-sm text-[#5C5852]">
                  Completed and past gospel gatherings will appear here automatically.
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredPast.map((evt) => (
                    <EventListingCard key={evt.id} evt={evt} isPastSection />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <NewsletterBand />
    </div>
  );
};

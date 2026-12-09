import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Ticket,
  User,
} from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import {
  getEffectiveTicketLink,
  isPastEvent,
  sanitizeEventUrl,
} from '../services/supabaseEventsService';
import { EventStatus } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

export const EventDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { publicEvents, upcomingEvents } = usePublication();

  const eventItem = useMemo(
    () => publicEvents.find((e) => e.slug === slug || e.id === slug),
    [publicEvents, slug],
  );

  const relatedEvents = useMemo(() => {
    if (!eventItem) return [];
    return upcomingEvents.filter((e) => e.id !== eventItem.id).slice(0, 3);
  }, [eventItem, upcomingEvents]);

  if (!eventItem) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
          Events Calendar
        </p>
        <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-bold text-[#161513]">
          Event Not Found
        </h1>
        <p className="mt-3 text-sm text-[#5C5852]">
          This gospel gathering may have been removed or is awaiting editorial publication.
        </p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 bg-[#161513] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events Calendar</span>
        </Link>
      </div>
    );
  }

  const effectiveStatus: EventStatus = eventItem.status ?? 'published';
  const isCancelled = effectiveStatus === 'cancelled';
  const past = isPastEvent(eventItem);
  const primaryTicketUrl = sanitizeEventUrl(eventItem.ticketUrl);
  const secondaryRegUrl = sanitizeEventUrl(eventItem.registrationUrl);
  const effectiveLink = getEffectiveTicketLink(eventItem);

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#8B1E2D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Gospel Events</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start pb-12 border-b border-[#E4E0D8]">
          {/* Event Banner */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-[#E4E0D8] p-3">
              <EditorialImage
                src={eventItem.posterImage}
                alt={`${eventItem.title} banner`}
                aspectClass="aspect-[16/10]"
                priority
              />
            </div>
          </div>

          {/* Event Details & Functional Tickets/Registration */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-[0.14em]">
              <span className="text-[#8B1E2D] font-semibold">{eventItem.category}</span>
              <span className="text-[#5C5852]">·</span>
              <span className="text-[#5C5852]">{eventItem.country}</span>
              <span className="text-[#5C5852]">·</span>
              {isCancelled ? (
                <span className="bg-[#FFF5F5] border border-[#8B1E2D] text-[#8B1E2D] px-2 py-0.5 text-[10px] font-semibold">
                  Cancelled
                </span>
              ) : past ? (
                <span className="bg-[#F0EFEA] border border-[#5C5852]/40 text-[#43403B] px-2 py-0.5 text-[10px] font-semibold">
                  Completed Event
                </span>
              ) : (
                <span className="bg-[#F3FAF6] border border-[#1F6B43]/40 text-[#1F6B43] px-2 py-0.5 text-[10px] font-semibold">
                  Upcoming Event
                </span>
              )}
            </div>

            <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513] leading-tight">
              {eventItem.title}
            </h1>

            {isCancelled && (
              <div className="mt-4 bg-[#FFF5F5] border border-[#8B1E2D] p-3.5 flex items-start gap-2.5 text-xs text-[#8B1E2D]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  This gathering has been marked as <strong>Cancelled</strong> by the organizers.
                  Ticket and registration links have been disabled.
                </span>
              </div>
            )}

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#E4E0D8] text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-[#8B1E2D] shrink-0 mt-1" />
                <div>
                  <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                    Date &amp; Time
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#161513]">
                    {formatEditorialDate(eventItem.date)}
                    {eventItem.endDate && eventItem.endDate !== eventItem.date
                      ? ` – ${formatEditorialDate(eventItem.endDate)}`
                      : ''}
                  </dd>
                  <dd className="text-xs text-[#5C5852]">{eventItem.time}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#8B1E2D] shrink-0 mt-1" />
                <div>
                  <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                    Venue &amp; Location
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#161513]">{eventItem.venue}</dd>
                  <dd className="text-xs text-[#5C5852]">
                    {eventItem.city}, {eventItem.country}
                  </dd>
                </div>
              </div>

              {eventItem.organizer && (
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-[#8B1E2D] shrink-0 mt-1" />
                  <div>
                    <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                      Host / Organizer
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#161513]">{eventItem.organizer}</dd>
                  </div>
                </div>
              )}

              {eventItem.admission && (
                <div className="flex items-start gap-2.5">
                  <Ticket className="w-4 h-4 text-[#8B1E2D] shrink-0 mt-1" />
                  <div>
                    <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                      Admission
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#161513]">{eventItem.admission}</dd>
                  </div>
                </div>
              )}
            </dl>

            <div className="mt-6">
              <p className="text-base text-[#22201D] leading-relaxed whitespace-pre-line">
                {eventItem.description}
              </p>
            </div>

            {/* Functional Ticket & Registration Actions */}
            <div className="mt-7 pt-6 border-t border-[#E4E0D8] flex flex-wrap items-center gap-3">
              {isCancelled ? (
                <span className="inline-flex items-center gap-2 bg-[#FAF8F4] border border-[#E4E0D8] text-[#5C5852] px-5 py-3 text-xs font-mono uppercase tracking-[0.12em]">
                  <AlertCircle className="w-4 h-4 text-[#8B1E2D]" />
                  <span>Registration Closed (Event Cancelled)</span>
                </span>
              ) : past ? (
                <span className="inline-flex items-center gap-2 bg-[#F0EFEA] border border-[#E4E0D8] text-[#43403B] px-5 py-3 text-xs font-mono uppercase tracking-[0.12em]">
                  <CheckCircle2 className="w-4 h-4 text-[#1F6B43]" />
                  <span>Event Concluded</span>
                </span>
              ) : effectiveLink ? (
                <>
                  {primaryTicketUrl && (
                    <a
                      href={primaryTicketUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#8B1E2D] text-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#6E1522] transition-colors"
                    >
                      <Ticket className="w-4 h-4" />
                      <span>Get Tickets &amp; Register</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {secondaryRegUrl && secondaryRegUrl !== primaryTicketUrl && (
                    <a
                      href={secondaryRegUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 border border-[#161513] bg-white text-[#161513] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#161513] hover:text-white transition-colors"
                    >
                      <span>RSVP / Registration</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {!primaryTicketUrl && secondaryRegUrl && (
                    <a
                      href={secondaryRegUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#8B1E2D] text-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#6E1522] transition-colors"
                    >
                      <Ticket className="w-4 h-4" />
                      <span>Register Online</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </>
              ) : (
                <p className="text-xs font-mono text-[#5C5852]">
                  Entry &amp; registration details are handled directly at the venue.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* More Upcoming Events */}
        {relatedEvents.length > 0 && (
          <div className="mt-10">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#161513]">
              <h2 className="font-editorial text-2xl font-bold text-[#161513]">
                Upcoming Gospel Gatherings
              </h2>
              <Link
                to="/events"
                className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline"
              >
                <span>Full Calendar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedEvents.map((evt) => (
                <Link
                  key={evt.id}
                  to={`/events/${evt.slug}`}
                  className="group bg-white border border-[#E4E0D8] p-4 hover:border-[#161513] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <EditorialImage
                      src={evt.posterImage}
                      alt={evt.title}
                      aspectClass="aspect-[16/10]"
                    />
                    <p className="mt-3 text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                      {evt.category} · {formatEditorialDate(evt.date)}
                    </p>
                    <h3 className="mt-1 font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D]">
                      {evt.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#5C5852]">
                      {evt.venue}, {evt.city}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <NewsletterBand />
    </div>
  );
};

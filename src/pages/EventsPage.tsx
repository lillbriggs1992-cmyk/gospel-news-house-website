import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ExternalLink, MapPin } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { GospelEvent } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

const EVENT_CATS: ('All' | GospelEvent['category'])[] = [
  'All',
  'Worship Night',
  'Concert',
  'Conference',
  'Festival',
];

export const EventsPage: React.FC = () => {
  const { data } = usePublication();
  const [filter, setFilter] = useState<'All' | GospelEvent['category']>('All');

  const filtered = useMemo(() => {
    const base =
      filter === 'All' ? data.events : data.events.filter((e) => e.category === filter);
    return [...base].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [data.events, filter]);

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

        <div className="mt-6 flex flex-wrap gap-2">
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

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((evt) => (
            <article
              key={evt.id}
              className="bg-white border border-[#E4E0D8] flex flex-col justify-between"
            >
              <div>
                <EditorialImage
                  src={evt.posterImage}
                  alt={evt.title}
                  aspectClass="aspect-[16/10]"
                />
                <div className="p-5">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {evt.category} · {evt.country}
                  </p>
                  <h2 className="mt-1.5 font-editorial text-2xl font-bold text-[#161513] leading-snug">
                    {evt.title}
                  </h2>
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
                  <p className="mt-3 text-sm text-[#5C5852] leading-relaxed">{evt.description}</p>
                </div>
              </div>
              <div className="px-5 pb-5 pt-3 border-t border-[#E4E0D8]">
                <a
                  href={evt.ticketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#161513] hover:text-[#8B1E2D]"
                >
                  <span>Tickets &amp; Registration</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

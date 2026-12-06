import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { ReleaseType } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';
import { TopSongsSlideshow } from '../components/TopSongsSlideshow';

const FILTER_TYPES: ('All' | ReleaseType)[] = [
  'All',
  'Single',
  'Album',
  'EP',
  'Music Video',
  'Collaboration',
  'Music Review',
];

export const MusicPage: React.FC = () => {
  const { data } = usePublication();
  const [filter, setFilter] = useState<'All' | ReleaseType>('All');

  const filtered = useMemo(() => {
    if (filter === 'All') return data.releases;
    return data.releases.filter((r) => r.releaseType === filter);
  }, [data.releases, filter]);

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Music Desk
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            Gospel Music Releases &amp; Reviews
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            New gospel singles, live worship EPs, studio albums, cross-continental collaborations,
            and critical reviews curated across Africa and the diaspora.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {FILTER_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilter(type)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  filter === type
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </header>

        {/* Top 5 Newly Published Songs Slideshow */}
        <div className="mt-8">
          <TopSongsSlideshow />
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((rel) => (
            <article
              key={rel.id}
              className="bg-white border border-[#E4E0D8] p-5 flex flex-col sm:flex-row gap-5"
            >
              <div className="w-full sm:w-44 shrink-0">
                <EditorialImage
                  src={rel.coverImage}
                  alt={`${rel.title} artwork`}
                  aspectClass="aspect-square"
                />
              </div>
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {rel.releaseType} · {rel.country}
                  </p>
                  <h2 className="mt-1 font-editorial text-2xl font-bold text-[#161513] leading-snug">
                    {rel.title}
                  </h2>
                  <p className="mt-0.5 text-sm font-semibold text-[#43403B]">
                    {rel.artistSlug ? (
                      <Link to={`/artists/${rel.artistSlug}`} className="hover:text-[#8B1E2D]">
                        {rel.artistName}
                      </Link>
                    ) : (
                      rel.artistName
                    )}
                  </p>
                  <p className="mt-1 text-xs font-mono text-[#5C5852]">
                    {formatEditorialDate(rel.releaseDate)} · {rel.genre} · {rel.label}
                  </p>
                  <p className="mt-3 text-sm text-[#5C5852] leading-relaxed">{rel.summary}</p>
                  {rel.reviewVerdict && (
                    <p className="mt-2 text-xs font-medium text-[#161513] border-t border-[#E4E0D8] pt-2">
                      {rel.reviewVerdict}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#E4E0D8] flex flex-wrap gap-2 text-[11px] font-mono uppercase tracking-[0.12em]">
                  {rel.streamingLinks.spotify && (
                    <a
                      href={rel.streamingLinks.spotify}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[#161513] px-3 py-1.5 hover:bg-[#161513] hover:text-white transition-colors"
                    >
                      <span>Spotify</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {rel.streamingLinks.appleMusic && (
                    <a
                      href={rel.streamingLinks.appleMusic}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[#E4E0D8] px-3 py-1.5 hover:border-[#161513] transition-colors"
                    >
                      <span>Apple Music</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {rel.streamingLinks.youtube && (
                    <a
                      href={rel.streamingLinks.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[#E4E0D8] px-3 py-1.5 hover:border-[#161513] transition-colors"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {rel.streamingLinks.boomplay && (
                    <a
                      href={rel.streamingLinks.boomplay}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[#E4E0D8] px-3 py-1.5 hover:border-[#161513] transition-colors"
                    >
                      <span>Boomplay</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {rel.streamingLinks.audiomack && (
                    <a
                      href={rel.streamingLinks.audiomack}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[#E4E0D8] px-3 py-1.5 hover:border-[#161513] transition-colors"
                    >
                      <span>Audiomack</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

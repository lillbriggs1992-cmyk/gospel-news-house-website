import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Search } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { extractValidStreamingPlatforms } from '../services/supabaseMusicService';
import { ReleaseType } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';
import { TopSongsSlideshow } from '../components/TopSongsSlideshow';

const FILTER_TABS: { value: 'All' | ReleaseType; label: string }[] = [
  { value: 'All', label: 'All Releases' },
  { value: 'Single', label: 'Singles' },
  { value: 'Album', label: 'Albums' },
  { value: 'EP', label: 'EPs' },
  { value: 'Collaboration', label: 'Collaborations' },
  { value: 'Music Video', label: 'Music Videos' },
  { value: 'Music Review', label: 'Reviews' },
];

export const MusicPage: React.FC = () => {
  const { data, publishedReleases } = usePublication();
  const [filter, setFilter] = useState<'All' | ReleaseType>('All');
  const [genreFilter, setGenreFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    publishedReleases.forEach((r) => {
      if (r.genre?.trim()) set.add(r.genre.trim());
    });
    return Array.from(set).sort();
  }, [publishedReleases]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedReleases.filter((r) => {
      if (filter !== 'All' && r.releaseType !== filter) return false;
      if (genreFilter !== 'All' && r.genre.toLowerCase() !== genreFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        const hit =
          r.title.toLowerCase().includes(q) ||
          r.artistName.toLowerCase().includes(q) ||
          r.genre.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [publishedReleases, filter, genreFilter, searchQuery]);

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
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  filter === tab.value
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Genre Bar */}
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by song title, artist, or genre..."
                className="w-full bg-white border border-[#E4E0D8] pl-9 pr-3 py-2 text-sm text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              />
            </div>
            {availableGenres.length > 0 && (
              <select
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                className="bg-white border border-[#E4E0D8] px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              >
                <option value="All">All Genres</option>
                {availableGenres.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        {/* Top 5 Newly Published Songs Slideshow */}
        <div className="mt-8">
          <TopSongsSlideshow />
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-[#E4E0D8] p-10 text-center">
            <p className="font-editorial text-2xl font-bold text-[#161513]">
              No matching releases found
            </p>
            <p className="mt-2 text-sm text-[#5C5852]">
              Try switching category filters or clearing your search query.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((rel) => {
              const platforms = extractValidStreamingPlatforms(rel);
              const artistMatched = data.artists.find(
                (a) =>
                  a.slug === rel.artistSlug ||
                  a.id === rel.artistId ||
                  a.name.toLowerCase() === rel.artistName.toLowerCase(),
              );

              return (
                <article
                  key={rel.id}
                  className="bg-white border border-[#E4E0D8] p-5 flex flex-col sm:flex-row gap-5"
                >
                  <Link to={`/music/${rel.slug}`} className="w-full sm:w-44 shrink-0 block group">
                    <EditorialImage
                      src={rel.coverImage}
                      alt={`${rel.title} artwork`}
                      aspectClass="aspect-square"
                    />
                  </Link>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                        {rel.releaseType} · {rel.country}
                      </p>
                      <Link to={`/music/${rel.slug}`} className="block mt-1 group">
                        <h2 className="font-editorial text-2xl font-bold text-[#161513] leading-snug group-hover:text-[#8B1E2D] transition-colors">
                          {rel.title}
                        </h2>
                      </Link>
                      <p className="mt-0.5 text-sm font-semibold text-[#43403B]">
                        {artistMatched ? (
                          <Link
                            to={`/artists/${artistMatched.slug}`}
                            className="hover:text-[#8B1E2D]"
                          >
                            {rel.artistName}
                          </Link>
                        ) : (
                          rel.artistName
                        )}
                      </p>
                      <p className="mt-1 text-xs font-mono text-[#5C5852]">
                        {formatEditorialDate(rel.releaseDate)} · {rel.genre} · {rel.label}
                      </p>
                      <p className="mt-3 text-sm text-[#5C5852] leading-relaxed line-clamp-3">
                        {rel.summary}
                      </p>
                      {rel.reviewVerdict && (
                        <p className="mt-2 text-xs font-medium text-[#161513] border-t border-[#E4E0D8] pt-2">
                          {rel.reviewVerdict}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E4E0D8] flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em]">
                      <Link
                        to={`/music/${rel.slug}`}
                        className="inline-flex items-center gap-1 bg-[#161513] text-white px-3 py-1.5 hover:bg-[#8B1E2D] transition-colors"
                      >
                        <span>Details</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                      {platforms.map((platform) => (
                        <a
                          key={platform.key}
                          href={platform.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 border border-[#E4E0D8] px-3 py-1.5 hover:border-[#161513] transition-colors"
                        >
                          <span>{platform.label}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <NewsletterBand />
    </div>
  );
};

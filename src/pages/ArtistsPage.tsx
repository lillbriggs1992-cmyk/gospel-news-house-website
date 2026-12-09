import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Search } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { ArtistRegion } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

const REGIONS: ('All' | ArtistRegion)[] = [
  'All',
  'West Africa',
  'Southern Africa',
  'East Africa',
  'UK & Europe',
  'North America',
];

export const ArtistsPage: React.FC = () => {
  const { data } = usePublication();
  const [region, setRegion] = useState<'All' | ArtistRegion>('All');
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [genreFilter, setGenreFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    data.artists.forEach((a) => {
      if (a.country?.trim()) set.add(a.country.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data.artists]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    data.artists.forEach((a) => {
      a.genres.forEach((g) => {
        if (g.trim()) set.add(g.trim());
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data.artists]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.artists.filter((a) => {
      if (region !== 'All' && a.region !== region) return false;
      if (countryFilter !== 'All' && a.country.toLowerCase() !== countryFilter.toLowerCase()) {
        return false;
      }
      if (
        genreFilter !== 'All' &&
        !a.genres.some((g) => g.toLowerCase() === genreFilter.toLowerCase())
      ) {
        return false;
      }
      if (q) {
        const hit =
          a.name.toLowerCase().includes(q) ||
          a.country.toLowerCase().includes(q) ||
          a.city.toLowerCase().includes(q) ||
          a.ministryOrLabel.toLowerCase().includes(q) ||
          a.genres.some((g) => g.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [data.artists, region, countryFilter, genreFilter, searchQuery]);

  const hasActiveFilters =
    region !== 'All' || countryFilter !== 'All' || genreFilter !== 'All' || Boolean(searchQuery.trim());

  const resetFilters = () => {
    setRegion('All');
    setCountryFilter('All');
    setGenreFilter('All');
    setSearchQuery('');
  };

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Artist Discovery
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            African &amp; International Gospel Artists
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Editorial profiles, regional worship collectives, choral ensembles, and songwriters
            featured in Gospel News House.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {REGIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRegion(item)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  region === item
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Search, Country & Genre Filters */}
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by artist name, city, country, or genre..."
                className="w-full bg-white border border-[#E4E0D8] pl-9 pr-3 py-2 text-sm text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              />
            </div>

            {availableCountries.length > 0 && (
              <select
                aria-label="Filter artists by country"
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

            {availableGenres.length > 0 && (
              <select
                aria-label="Filter artists by genre"
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                className="bg-white border border-[#E4E0D8] px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              >
                <option value="All">All Genres</option>
                {availableGenres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#8B1E2D] hover:border-[#8B1E2D]"
              >
                Reset
              </button>
            )}
          </div>
        </header>

        {filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-[#E4E0D8] p-10 text-center">
            <p className="font-editorial text-2xl font-bold text-[#161513]">
              No matching artist profiles found
            </p>
            <p className="mt-2 text-sm text-[#5C5852]">
              Try adjusting your country, genre, region, or search query.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 bg-[#161513] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
              >
                Show All Artists
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((artist) => (
              <article
                key={artist.id}
                className="bg-white border border-[#E4E0D8] p-5 flex flex-col justify-between group"
              >
                <div>
                  <Link to={`/artists/${artist.slug}`} className="block">
                    <EditorialImage
                      src={artist.photo}
                      alt={artist.name}
                      aspectClass="aspect-[4/3]"
                    />
                  </Link>
                  <p className="mt-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {artist.city}, {artist.country} · {artist.region}
                  </p>
                  <Link to={`/artists/${artist.slug}`} className="block mt-1">
                    <h2 className="font-editorial text-2xl font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors inline-flex items-center gap-1.5">
                      <span>{artist.name}</span>
                      {artist.verified && (
                        <BadgeCheck
                          className="w-4 h-4 text-[#1F6B43] shrink-0"
                          aria-label="Verified Artist"
                        />
                      )}
                    </h2>
                  </Link>
                  <p className="mt-1 text-xs font-mono text-[#5C5852]">
                    {artist.genres.join(' · ')}
                  </p>
                  <p className="mt-3 text-sm text-[#5C5852] leading-relaxed">{artist.shortBio}</p>
                </div>
                <Link
                  to={`/artists/${artist.slug}`}
                  className="mt-5 pt-3 border-t border-[#E4E0D8] inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#161513] hover:text-[#8B1E2D]"
                >
                  <span>Open Artist Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <NewsletterBand />
    </div>
  );
};

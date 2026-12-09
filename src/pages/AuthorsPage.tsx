import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { matchArticleToAuthor } from '../services/supabaseAuthorsService';
import { NewsletterBand } from '../components/NewsletterBand';

export const AuthorsPage: React.FC = () => {
  const { authorsDirectory, publishedArticles } = usePublication();
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');

  const activeAuthors = useMemo(
    () => authorsDirectory.filter((author) => author.isActive !== false),
    [authorsDirectory],
  );

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    activeAuthors.forEach((au) => {
      if (au.country?.trim()) set.add(au.country.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [activeAuthors]);

  const publishedCountByAuthorId = useMemo(() => {
    const counts = new Map<string, number>();
    activeAuthors.forEach((au) => {
      const count = publishedArticles.filter((art) => matchArticleToAuthor(art, au)).length;
      counts.set(au.id, count);
    });
    return counts;
  }, [activeAuthors, publishedArticles]);

  const filteredAuthors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeAuthors.filter((au) => {
      if (countryFilter !== 'All' && au.country.toLowerCase() !== countryFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        const hit =
          au.name.toLowerCase().includes(q) ||
          au.role.toLowerCase().includes(q) ||
          au.country.toLowerCase().includes(q) ||
          au.bio.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [activeAuthors, countryFilter, searchQuery]);

  const hasActiveFilters = countryFilter !== 'All' || Boolean(searchQuery.trim());

  const resetFilters = () => {
    setCountryFilter('All');
    setSearchQuery('');
  };

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Editorial Masthead · Newsroom Directory
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513] headline-balance">
            Journalists, Correspondents &amp; Writers
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Meet the reporters, music critics, and bureau correspondents covering African and
            international gospel music, ministry developments, and live events for Gospel News
            House.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search journalists by name, beat, or bureau..."
                className="w-full bg-white border border-[#E4E0D8] pl-9 pr-3 py-2 text-sm text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              />
            </div>

            {availableCountries.length > 0 && (
              <select
                aria-label="Filter authors by country"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="bg-white border border-[#E4E0D8] px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              >
                <option value="All">All Bureaus / Countries</option>
                {availableCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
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

        {filteredAuthors.length === 0 ? (
          <div className="mt-8 bg-white border border-[#E4E0D8] p-10 text-center">
            <p className="font-editorial text-2xl font-bold text-[#161513]">
              No matching journalist profiles found
            </p>
            <p className="mt-2 text-sm text-[#5C5852]">
              Try clearing your search or selecting another country bureau.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 bg-[#161513] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
              >
                Show All Writers
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAuthors.map((author) => {
              const articleCount = publishedCountByAuthorId.get(author.id) ?? 0;

              return (
                <article
                  key={author.id}
                  className="bg-white border border-[#E4E0D8] p-6 flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      <Link
                        to={`/authors/${author.slug}`}
                        className="w-20 h-20 shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] flex items-center justify-center"
                      >
                        {author.photo && !author.photo.startsWith('artwork:') ? (
                          <img
                            src={author.photo}
                            alt={author.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-editorial text-2xl font-bold text-[#5C5852]">
                            {author.name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                      </Link>

                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                          {author.country} ·{' '}
                          <span className="tabular-nums">
                            {articleCount} {articleCount === 1 ? 'Story' : 'Stories'}
                          </span>
                        </p>
                        <Link to={`/authors/${author.slug}`} className="block mt-1">
                          <h2 className="font-editorial text-2xl font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors leading-snug">
                            {author.name}
                          </h2>
                        </Link>
                        <p className="mt-0.5 text-xs font-mono text-[#5C5852]">{author.role}</p>
                      </div>
                    </div>

                    <p className="mt-4 pt-4 border-t border-[#E4E0D8] text-sm text-[#43403B] leading-relaxed line-clamp-3">
                      {author.bio}
                    </p>
                  </div>

                  <Link
                    to={`/authors/${author.slug}`}
                    className="mt-5 pt-3 border-t border-[#E4E0D8] inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#161513] hover:text-[#8B1E2D]"
                  >
                    <span>View Journalist Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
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

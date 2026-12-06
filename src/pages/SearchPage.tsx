import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [queryInput, setQueryInput] = useState(initialQuery);
  const { data, publishedArticles } = usePublication();

  const activeQuery = (searchParams.get('q') || '').trim().toLowerCase();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(queryInput.trim() ? { q: queryInput.trim() } : {});
  };

  const results = useMemo(() => {
    if (!activeQuery) {
      return {
        articles: publishedArticles.slice(0, 4),
        artists: [],
        releases: [],
        events: [],
      };
    }

    return {
      articles: publishedArticles.filter(
        (a) =>
          a.title.toLowerCase().includes(activeQuery) ||
          a.subtitle.toLowerCase().includes(activeQuery) ||
          a.excerpt.toLowerCase().includes(activeQuery) ||
          a.categoryName.toLowerCase().includes(activeQuery) ||
          a.authorName.toLowerCase().includes(activeQuery) ||
          a.tags.some((t) => t.toLowerCase().includes(activeQuery)),
      ),
      artists: data.artists.filter(
        (ar) =>
          ar.name.toLowerCase().includes(activeQuery) ||
          ar.country.toLowerCase().includes(activeQuery) ||
          ar.genres.some((g) => g.toLowerCase().includes(activeQuery)),
      ),
      releases: data.releases.filter(
        (r) =>
          r.title.toLowerCase().includes(activeQuery) ||
          r.artistName.toLowerCase().includes(activeQuery) ||
          r.genre.toLowerCase().includes(activeQuery),
      ),
      events: data.events.filter(
        (ev) =>
          ev.title.toLowerCase().includes(activeQuery) ||
          ev.city.toLowerCase().includes(activeQuery) ||
          ev.country.toLowerCase().includes(activeQuery),
      ),
    };
  }, [activeQuery, publishedArticles, data.artists, data.releases, data.events]);

  const totalMatches =
    results.articles.length +
    results.artists.length +
    results.releases.length +
    results.events.length;

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Archive Search
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            Search Gospel News House
          </h1>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5C5852] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search by headline, artist, category, country, or keyword..."
                className="w-full bg-white border border-[#E4E0D8] pl-10 pr-4 py-3 text-sm text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              />
            </div>
            <button
              type="submit"
              className="bg-[#161513] text-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#8B1E2D] transition-colors"
            >
              Search
            </button>
          </form>
          {activeQuery && (
            <p className="mt-3 text-xs font-mono text-[#5C5852]">
              Showing {totalMatches} result{totalMatches === 1 ? '' : 's'} for “{searchParams.get('q')}”
            </p>
          )}
        </header>

        <div className="mt-8 space-y-10">
          {/* Articles */}
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-2 border-b border-[#E4E0D8]">
              {activeQuery ? `Articles (${results.articles.length})` : 'Recent Editorial Stories'}
            </h2>
            {results.articles.length === 0 ? (
              <p className="mt-4 text-sm text-[#5C5852]">No matching articles found.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#E4E0D8]">
                {results.articles.map((art) => (
                  <article key={art.id} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-5">
                    <Link to={`/article/${art.slug}`} className="sm:col-span-3 block">
                      <EditorialImage
                        src={art.featuredImage}
                        alt={art.title}
                        aspectClass="aspect-[16/10]"
                      />
                    </Link>
                    <div className="sm:col-span-9">
                      <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                        {art.categoryName} · {formatEditorialDate(art.publishedAt)}
                      </p>
                      <Link to={`/article/${art.slug}`} className="block mt-1">
                        <h3 className="font-editorial text-xl font-bold text-[#161513] hover:text-[#8B1E2D]">
                          {art.title}
                        </h3>
                      </Link>
                      <p className="mt-1.5 text-sm text-[#5C5852] line-clamp-2">{art.excerpt}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Artists & Releases */}
          {activeQuery && (results.artists.length > 0 || results.releases.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#161513] pb-2 border-b border-[#E4E0D8]">
                  Artists ({results.artists.length})
                </h2>
                <div className="mt-4 space-y-3">
                  {results.artists.map((ar) => (
                    <Link
                      key={ar.id}
                      to={`/artists/${ar.slug}`}
                      className="block bg-white border border-[#E4E0D8] p-4 hover:border-[#8B1E2D]"
                    >
                      <p className="font-editorial text-lg font-bold text-[#161513]">{ar.name}</p>
                      <p className="text-xs text-[#5C5852]">
                        {ar.city}, {ar.country} · {ar.genres.join(', ')}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="font-editorial text-xl font-bold text-[#161513] pb-2 border-b border-[#E4E0D8]">
                  Music Releases ({results.releases.length})
                </h2>
                <div className="mt-4 space-y-3">
                  {results.releases.map((rel) => (
                    <Link
                      key={rel.id}
                      to="/music"
                      className="block bg-white border border-[#E4E0D8] p-4 hover:border-[#8B1E2D]"
                    >
                      <p className="font-editorial text-lg font-bold text-[#161513]">{rel.title}</p>
                      <p className="text-xs text-[#5C5852]">
                        {rel.artistName} · {rel.releaseType} · {rel.country}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

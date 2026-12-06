import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

export const ArtistDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, publishedArticles } = usePublication();

  const artist = data.artists.find((a) => a.slug === slug);

  const artistReleases = useMemo(
    () => (artist ? data.releases.filter((r) => r.artistSlug === artist.slug) : []),
    [artist, data.releases],
  );

  const relatedArticles = useMemo(
    () =>
      artist
        ? publishedArticles.filter(
            (a) =>
              a.relatedArtistSlugs?.includes(artist.slug) ||
              a.title.toLowerCase().includes(artist.name.toLowerCase()) ||
              a.excerpt.toLowerCase().includes(artist.name.toLowerCase()),
          )
        : [],
    [artist, publishedArticles],
  );

  if (!artist) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-bold text-[#161513]">
          Artist Profile Not Found
        </h1>
        <Link
          to="/artists"
          className="mt-5 inline-flex items-center gap-2 bg-[#161513] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Artists</span>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/artists"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#8B1E2D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Artists</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-10 border-b border-[#E4E0D8]">
          <div className="lg:col-span-5">
            <EditorialImage
              src={artist.photo}
              alt={artist.name}
              aspectClass="aspect-[4/3]"
              priority
            />
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#8B1E2D] font-semibold">
              {artist.city}, {artist.country} · {artist.region}
            </p>
            <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
              {artist.name}
            </h1>
            <p className="mt-2 text-xs font-mono text-[#5C5852]">
              Genres: {artist.genres.join(' · ')} | Label / Ministry: {artist.ministryOrLabel}
            </p>

            <div className="mt-5 space-y-4 text-base text-[#22201D] leading-relaxed">
              {artist.fullBio.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Social Links */}
            <div className="mt-6 pt-5 border-t border-[#E4E0D8] flex flex-wrap gap-3 text-xs font-mono uppercase tracking-[0.12em]">
              {artist.socialLinks.instagram && (
                <a
                  href={artist.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 border border-[#E4E0D8] bg-white px-3.5 py-2 hover:border-[#161513]"
                >
                  <span>Instagram</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {artist.socialLinks.youtube && (
                <a
                  href={artist.socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 border border-[#E4E0D8] bg-white px-3.5 py-2 hover:border-[#161513]"
                >
                  <span>YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {artist.socialLinks.spotify && (
                <a
                  href={artist.socialLinks.spotify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 border border-[#E4E0D8] bg-white px-3.5 py-2 hover:border-[#161513]"
                >
                  <span>Spotify</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {artist.socialLinks.x && (
                <a
                  href={artist.socialLinks.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 border border-[#E4E0D8] bg-white px-3.5 py-2 hover:border-[#161513]"
                >
                  <span>X</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Latest Releases & Related Articles */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6">
            <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-2 border-b-2 border-[#161513]">
              Latest Releases
            </h2>
            {artistReleases.length === 0 ? (
              <p className="mt-4 text-sm text-[#5C5852]">
                No catalogued releases linked yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {artistReleases.map((rel) => (
                  <div
                    key={rel.id}
                    className="bg-white border border-[#E4E0D8] p-4 flex gap-4 items-start"
                  >
                    <div className="w-20 shrink-0">
                      <EditorialImage
                        src={rel.coverImage}
                        alt={rel.title}
                        aspectClass="aspect-square"
                      />
                    </div>
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                        {rel.releaseType} · {formatEditorialDate(rel.releaseDate)}
                      </p>
                      <h3 className="font-editorial text-lg font-bold text-[#161513]">
                        {rel.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#5C5852]">{rel.summary}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-2 border-b-2 border-[#161513]">
              Related Editorial Coverage
            </h2>
            {relatedArticles.length === 0 ? (
              <p className="mt-4 text-sm text-[#5C5852]">No related articles archived yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-[#E4E0D8] bg-white border border-[#E4E0D8] px-5">
                {relatedArticles.map((art) => (
                  <article key={art.id} className="py-4">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                      {art.categoryName} · {formatEditorialDate(art.publishedAt)}
                    </p>
                    <Link to={`/article/${art.slug}`} className="block mt-1">
                      <h3 className="font-editorial text-lg font-bold text-[#161513] hover:text-[#8B1E2D]">
                        {art.title}
                      </h3>
                    </Link>
                    <p className="mt-1 text-xs text-[#5C5852] line-clamp-2">{art.excerpt}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

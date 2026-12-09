import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Disc3, ExternalLink, Star } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { extractValidStreamingPlatforms } from '../services/supabaseMusicService';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

export const ReleaseDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, publishedReleases } = usePublication();

  const release = useMemo(
    () => publishedReleases.find((r) => r.slug === slug || r.id === slug),
    [publishedReleases, slug],
  );

  const matchedArtist = useMemo(() => {
    if (!release) return undefined;
    return (
      (release.artistId ? data.artists.find((a) => a.id === release.artistId) : undefined) ||
      (release.artistSlug ? data.artists.find((a) => a.slug === release.artistSlug) : undefined) ||
      data.artists.find(
        (a) => a.name.toLowerCase() === release.artistName.trim().toLowerCase(),
      )
    );
  }, [release, data.artists]);

  const streamingPlatforms = useMemo(
    () => (release ? extractValidStreamingPlatforms(release) : []),
    [release],
  );

  const relatedReleases = useMemo(() => {
    if (!release) return [];
    const sameArtist = publishedReleases.filter(
      (r) =>
        r.id !== release.id &&
        ((release.artistId && r.artistId === release.artistId) ||
          r.artistName.toLowerCase() === release.artistName.toLowerCase() ||
          (release.artistSlug && r.artistSlug === release.artistSlug)),
    );
    if (sameArtist.length >= 3) return sameArtist.slice(0, 3);
    const others = publishedReleases.filter(
      (r) => r.id !== release.id && !sameArtist.some((s) => s.id === r.id),
    );
    return [...sameArtist, ...others].slice(0, 3);
  }, [release, publishedReleases]);

  if (!release) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">Music Desk</p>
        <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-bold text-[#161513]">
          Music Release Not Found
        </h1>
        <p className="mt-3 text-sm text-[#5C5852]">
          This release may have been moved or is still awaiting editorial publication.
        </p>
        <Link
          to="/music"
          className="mt-6 inline-flex items-center gap-2 bg-[#161513] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Music Releases</span>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/music"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#8B1E2D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Music Releases</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start pb-12 border-b border-[#E4E0D8]">
          {/* Cover Artwork */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-[#E4E0D8] p-3">
              <EditorialImage
                src={release.coverImage}
                alt={`${release.title} cover artwork`}
                aspectClass="aspect-square"
                priority
              />
            </div>
          </div>

          {/* Release Metadata, Notes & Streaming Platforms */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono uppercase tracking-[0.14em]">
              <span className="text-[#8B1E2D] font-semibold">{release.releaseType}</span>
              <span className="text-[#5C5852]">·</span>
              <span className="text-[#5C5852]">{release.country}</span>
              {release.featured && (
                <>
                  <span className="text-[#5C5852]">·</span>
                  <span className="inline-flex items-center gap-1 bg-[#161513] text-[#D7B36A] px-2 py-0.5 text-[10px]">
                    <Star className="w-3 h-3 fill-current" />
                    <span>Featured Release</span>
                  </span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513] leading-tight">
              {release.title}
            </h1>

            <p className="mt-2 text-lg font-semibold text-[#43403B]">
              By{' '}
              {matchedArtist ? (
                <Link
                  to={`/artists/${matchedArtist.slug}`}
                  className="text-[#161513] underline underline-offset-4 decoration-[#8B1E2D]/50 hover:text-[#8B1E2D]"
                >
                  {release.artistName}
                </Link>
              ) : (
                <span className="text-[#161513]">{release.artistName}</span>
              )}
            </p>

            {/* Metadata Strip */}
            <dl className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-[#E4E0D8] text-xs">
              <div>
                <dt className="font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                  Release Date
                </dt>
                <dd className="mt-1 font-semibold text-[#161513]">
                  {formatEditorialDate(release.releaseDate)}
                </dd>
              </div>
              <div>
                <dt className="font-mono uppercase tracking-[0.12em] text-[#5C5852]">Genre</dt>
                <dd className="mt-1 font-semibold text-[#161513]">{release.genre}</dd>
              </div>
              <div>
                <dt className="font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                  Label / Ministry
                </dt>
                <dd className="mt-1 font-semibold text-[#161513]">{release.label}</dd>
              </div>
            </dl>

            {/* Release Description */}
            <div className="mt-6 space-y-4">
              <p className="text-base text-[#22201D] leading-relaxed">{release.summary}</p>
              {release.reviewVerdict && (
                <div className="bg-white border border-[#E4E0D8] border-l-4 border-l-[#8B1E2D] p-4">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    Editorial Verdict
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#161513]">{release.reviewVerdict}</p>
                </div>
              )}
            </div>

            {/* Streaming Platform Links (Only Valid Links Displayed) */}
            <div className="mt-7 pt-6 border-t border-[#E4E0D8]">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#161513] font-semibold flex items-center gap-2">
                <Disc3 className="w-4 h-4 text-[#8B1E2D]" />
                <span>Listen &amp; Stream</span>
              </p>

              {streamingPlatforms.length === 0 ? (
                <p className="mt-3 text-xs font-mono text-[#5C5852]">
                  Streaming links will be updated once distribution links are verified.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {streamingPlatforms.map((platform, idx) => (
                    <a
                      key={platform.key}
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-mono uppercase tracking-[0.12em] border transition-colors ${
                        idx === 0
                          ? 'bg-[#161513] text-white border-[#161513] hover:bg-[#8B1E2D] hover:border-[#8B1E2D]'
                          : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                      }`}
                    >
                      <span>{platform.label}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* More Published Music Releases */}
        {relatedReleases.length > 0 && (
          <div className="mt-10">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#161513]">
              <h2 className="font-editorial text-2xl font-bold text-[#161513]">
                More Gospel Music Releases
              </h2>
              <Link
                to="/music"
                className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline"
              >
                <span>Browse All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedReleases.map((item) => (
                <Link
                  key={item.id}
                  to={`/music/${item.slug}`}
                  className="group bg-white border border-[#E4E0D8] p-4 flex gap-4 items-start hover:border-[#161513] transition-colors"
                >
                  <div className="w-20 shrink-0">
                    <EditorialImage
                      src={item.coverImage}
                      alt={item.title}
                      aspectClass="aspect-square"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                      {item.releaseType} · {item.genre}
                    </p>
                    <h3 className="mt-1 font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D] line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5C5852] truncate">{item.artistName}</p>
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

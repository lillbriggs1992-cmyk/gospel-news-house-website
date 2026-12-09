import React, { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';
import { SafeVideoPlayer } from '../components/YouTubeEmbed';

export const VideoDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, publishedVideos } = usePublication();

  const video = useMemo(() => {
    if (!slug) return undefined;
    const normalized = slug.trim().toLowerCase();
    return publishedVideos.find(
      (v) => v.slug.toLowerCase() === normalized || v.id.toLowerCase() === normalized,
    );
  }, [publishedVideos, slug]);

  const matchedArtist = useMemo(() => {
    if (!video) return undefined;
    return data.artists.find(
      (a) =>
        (video.artistId && a.id === video.artistId) ||
        (video.artistSlug && a.slug === video.artistSlug) ||
        a.name.toLowerCase() === video.artistOrSubject.toLowerCase(),
    );
  }, [video, data.artists]);

  const relatedVideos = useMemo(() => {
    if (!video) return [];
    const sameCategoryOrArtist = publishedVideos.filter(
      (v) =>
        v.id !== video.id &&
        (v.category.toLowerCase() === video.category.toLowerCase() ||
          v.artistOrSubject.toLowerCase() === video.artistOrSubject.toLowerCase()),
    );
    if (sameCategoryOrArtist.length >= 3) {
      return sameCategoryOrArtist.slice(0, 3);
    }
    const others = publishedVideos.filter(
      (v) => v.id !== video.id && !sameCategoryOrArtist.some((r) => r.id === v.id),
    );
    return [...sameCategoryOrArtist, ...others].slice(0, 3);
  }, [video, publishedVideos]);

  useEffect(() => {
    if (!video) return;
    const prevTitle = document.title;
    document.title = `${video.title} | Gospel News House Videos`;
    return () => {
      document.title = prevTitle;
    };
  }, [video]);

  if (!video) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
          GNH Video Desk
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-bold text-[#161513]">
          Video Not Found
        </h1>
        <p className="mt-3 text-sm text-[#5C5852]">
          This video is unavailable or remains in editorial draft.
        </p>
        <Link
          to="/videos"
          className="mt-6 inline-flex items-center gap-2 bg-[#161513] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Videos</span>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/videos"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#8B1E2D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Gospel Videos</span>
        </Link>

        {/* Screening Header */}
        <header className="mt-5 pb-6 border-b border-[#E4E0D8] max-w-5xl">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D] font-semibold">
            {video.category}
            {video.videoType && video.videoType !== video.category ? ` · ${video.videoType}` : ''} ·{' '}
            {formatEditorialDate(video.publishedAt)} · {video.duration}
          </p>

          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513] leading-[1.1] headline-balance">
            {video.title}
          </h1>

          <p className="mt-3 text-sm font-mono text-[#5C5852]">
            Featuring:{' '}
            {matchedArtist ? (
              <Link
                to={`/artists/${matchedArtist.slug}`}
                className="text-[#161513] font-semibold hover:text-[#8B1E2D] underline underline-offset-4 decoration-[#E4E0D8]"
              >
                {video.artistOrSubject}
              </Link>
            ) : (
              <span className="text-[#161513] font-semibold">{video.artistOrSubject}</span>
            )}
          </p>
        </header>

        {/* Video Player + Editorial Notes */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <SafeVideoPlayer
              url={video.youtubeUrl}
              title={video.title}
              thumbnailUrl={video.thumbnail}
            />

            <div className="mt-6 bg-white border border-[#E4E0D8] p-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D]">
                Editorial Screening Notes
              </p>
              <p className="mt-3 text-base text-[#22201D] leading-relaxed">{video.description}</p>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-[#E4E0D8] p-5 space-y-3">
              <h2 className="font-editorial text-lg font-bold text-[#161513] pb-2 border-b border-[#161513]">
                Video Credits
              </h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="font-mono uppercase text-[#5C5852]">Artist / Subject</dt>
                  <dd className="font-semibold text-[#161513] text-right">
                    {matchedArtist ? (
                      <Link
                        to={`/artists/${matchedArtist.slug}`}
                        className="hover:text-[#8B1E2D] underline"
                      >
                        {video.artistOrSubject}
                      </Link>
                    ) : (
                      video.artistOrSubject
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="font-mono uppercase text-[#5C5852]">Category</dt>
                  <dd className="text-[#161513] text-right">{video.category}</dd>
                </div>
                {video.videoType && (
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono uppercase text-[#5C5852]">Format</dt>
                    <dd className="text-[#161513] text-right">{video.videoType}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="font-mono uppercase text-[#5C5852]">Published</dt>
                  <dd className="text-[#161513] font-mono text-right">
                    {formatEditorialDate(video.publishedAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="font-mono uppercase text-[#5C5852]">Duration</dt>
                  <dd className="text-[#161513] font-mono tabular-nums text-right">
                    {video.duration}
                  </dd>
                </div>
              </dl>

              {matchedArtist && (
                <Link
                  to={`/artists/${matchedArtist.slug}`}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline pt-2 border-t border-[#E4E0D8] w-full"
                >
                  <span>View Artist Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </aside>
        </div>

        {/* Related Videos */}
        {relatedVideos.length > 0 && (
          <section className="mt-12 pt-8 border-t-2 border-[#161513]">
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <h2 className="font-editorial text-2xl font-bold uppercase text-[#161513]">
                Related Videos
              </h2>
              <Link
                to="/videos"
                className="text-xs font-mono uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline"
              >
                Browse All Videos
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedVideos.map((rel) => (
                <article key={rel.id} className="bg-white border border-[#E4E0D8] group">
                  <Link to={`/videos/${rel.slug}`} className="relative block">
                    <EditorialImage
                      src={rel.thumbnail}
                      alt={rel.title}
                      aspectClass="aspect-video"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
                      <span className="w-10 h-10 bg-[#8B1E2D] text-white flex items-center justify-center">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </span>
                    </span>
                    <span className="absolute bottom-2 right-2 bg-[#161513] text-white px-2 py-0.5 text-[10px] font-mono tabular-nums">
                      {rel.duration}
                    </span>
                  </Link>
                  <div className="p-4">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                      {rel.category} · {formatEditorialDate(rel.publishedAt)}
                    </p>
                    <Link to={`/videos/${rel.slug}`} className="block mt-1">
                      <h3 className="font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D] leading-snug">
                        {rel.title}
                      </h3>
                    </Link>
                    <p className="mt-1 text-xs text-[#5C5852]">{rel.artistOrSubject}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </section>

      <NewsletterBand />
    </div>
  );
};

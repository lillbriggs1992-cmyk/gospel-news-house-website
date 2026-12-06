import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';

const FALLBACK_BANNERS = [
  '/src/assets/images/banner_sipho_thixo_1796595835043.jpg',
  '/src/assets/images/banner_adaeze_rivers_1796595836061.jpg',
  '/src/assets/images/banner_kwame_morning_1796595836333.jpg',
  '/src/assets/images/banner_rehema_bwana_1796595836519.jpg',
  '/src/assets/images/banner_caleb_mercy_1796595836610.jpg',
];

export const TopSongsSlideshow: React.FC = () => {
  const { data } = usePublication();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const slides = useMemo(() => {
    const musicReleases = data.releases.filter((r) => r.releaseType !== 'Music Review');
    const pool = musicReleases.length >= 5 ? musicReleases : data.releases;
    const sorted = [...pool].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
    });
    return sorted.slice(0, 5);
  }, [data.releases]);

  const slideCount = slides.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;

  useEffect(() => {
    if (slideCount <= 1 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [slideCount, isPaused]);

  if (slideCount === 0) return null;

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Top 5 Newly Published Gospel Songs Image Banner Slideshow"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="bg-[#161513] text-[#FAF8F4] border border-[#161513] overflow-hidden"
    >
      {/* Full-Width 16:9 Image Banner Slideshow */}
      <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[500px] overflow-hidden">
        <div
          className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {slides.map((slide, idx) => {
            const rawBanner = slide.bannerImage || slide.coverImage;
            const imgSrc =
              !rawBanner ||
              rawBanner.startsWith('artwork:') ||
              failedImages[slide.id]
                ? FALLBACK_BANNERS[idx % FALLBACK_BANNERS.length]
                : rawBanner;

            return (
              <div
                key={slide.id}
                aria-hidden={idx !== safeIndex}
                className="relative w-full h-full shrink-0"
              >
                <img
                  src={imgSrc}
                  alt={`${slide.artistName} — ${slide.title}`}
                  loading="eager"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [slide.id]: true }))
                  }
                  className="w-full h-full object-cover object-center"
                />

                {/* High-Contrast Scrim for Writeup Tag Legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E0D0B] via-[#0E0D0B]/60 to-[#0E0D0B]/20" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0E0D0B]/90 via-[#0E0D0B]/45 to-transparent" />

                {/* Overlaid Writeup Tag Box */}
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-10">
                  <div className="max-w-2xl bg-[#161513]/85 border border-white/15 border-t-2 border-t-[#8B1E2D] p-4 sm:p-6">
                    {/* Writeup Kicker Tag */}
                    <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.16em]">
                      <span className="bg-[#8B1E2D] text-white px-2.5 py-0.5 font-semibold">
                        Top {String(idx + 1).padStart(2, '0')} · New Song
                      </span>
                      <span className="text-[#D7B36A]">
                        {slide.releaseType} · {slide.country}
                      </span>
                      <span className="text-white/50">·</span>
                      <span className="text-white/75">
                        {formatEditorialDate(slide.releaseDate)}
                      </span>
                    </div>

                    {/* Artist Name + Song Title */}
                    <p className="mt-2.5 text-xs sm:text-sm font-mono uppercase tracking-[0.16em] text-[#D7B36A] font-semibold">
                      {slide.artistSlug ? (
                        <Link
                          to={`/artists/${slide.artistSlug}`}
                          className="hover:underline underline-offset-4"
                        >
                          {slide.artistName}
                        </Link>
                      ) : (
                        slide.artistName
                      )}
                    </p>

                    <h2 className="mt-1 font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold leading-[1.12] text-[#FAF8F4] headline-balance">
                      {slide.title}
                    </h2>

                    <p className="mt-2 text-xs sm:text-sm text-white/85 leading-relaxed line-clamp-2">
                      {slide.summary}
                    </p>

                    {/* Direct Streaming Actions */}
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {slide.streamingLinks.boomplay && (
                        <a
                          href={slide.streamingLinks.boomplay}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 bg-white text-[#161513] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#D7B36A] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Boomplay</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {slide.streamingLinks.spotify && (
                        <a
                          href={slide.streamingLinks.spotify}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border border-white/35 bg-white/5 text-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Spotify</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {slide.streamingLinks.appleMusic && (
                        <a
                          href={slide.streamingLinks.appleMusic}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border border-white/35 bg-white/5 text-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Apple Music</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {slide.streamingLinks.youtube && (
                        <a
                          href={slide.streamingLinks.youtube}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border border-white/35 bg-white/5 text-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>YouTube</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Top Overlay Controls */}
        <div className="absolute top-0 inset-x-0 p-4 sm:p-6 flex items-center justify-between gap-4 pointer-events-none">
          <div className="bg-[#161513]/90 border border-white/20 px-3.5 py-2 pointer-events-auto flex items-center gap-2.5">
            <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.16em] text-[#D7B36A] font-semibold whitespace-nowrap">
              Top 5 Newly Published Songs
            </span>
            <span className="text-white/30">|</span>
            <span className="font-mono text-xs text-white tabular-nums whitespace-nowrap">
              {String(safeIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume slideshow auto-advance' : 'Pause slideshow auto-advance'}
              className="w-10 h-10 inline-flex items-center justify-center bg-[#161513]/90 border border-white/25 text-white/85 hover:text-white hover:border-[#D7B36A] transition-colors"
            >
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous song slide"
              className="w-10 h-10 inline-flex items-center justify-center bg-[#161513]/90 border border-white/25 text-white hover:bg-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next song slide"
              className="w-10 h-10 inline-flex items-center justify-center bg-[#161513]/90 border border-white/25 text-white hover:bg-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 5-Slide Selector Strip */}
      <div
        role="tablist"
        aria-label="Select one of the top 5 newly published songs"
        className="grid grid-cols-1 sm:grid-cols-5 border-t border-white/15 divide-y sm:divide-y-0 sm:divide-x divide-white/15 bg-[#11100E]"
      >
        {slides.map((item, idx) => {
          const active = idx === safeIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveIndex(idx)}
              className={`text-left px-4 py-3.5 transition-colors relative min-w-0 ${
                active
                  ? 'bg-[#1E1C19] text-white'
                  : 'text-white/65 hover:text-white hover:bg-white/5'
              }`}
            >
              <span
                className={`block h-0.5 w-full mb-2.5 transition-colors ${
                  active ? 'bg-[#8B1E2D]' : 'bg-white/15'
                }`}
              />
              <div className="flex items-baseline gap-2 min-w-0">
                <span
                  className={`font-mono text-xs font-bold shrink-0 tabular-nums ${
                    active ? 'text-[#D7B36A]' : 'text-white/45'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-xs font-semibold truncate block">{item.title}</span>
              </div>
              <p className="mt-0.5 pl-6 text-[11px] text-white/55 truncate">{item.artistName}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

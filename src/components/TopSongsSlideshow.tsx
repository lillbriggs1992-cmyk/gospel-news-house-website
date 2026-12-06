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

  const activeSlide = slides[safeIndex];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Top 5 Newly Published Gospel Songs Image Banner Slideshow"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="bg-[#161513] text-[#FAF8F4] border border-[#161513] overflow-hidden"
    >
      {/* Full-Width 16:9 Image Banner Slideshow */}
      <div className="relative w-full aspect-[16/9] sm:aspect-[16/8] lg:h-[520px] overflow-hidden">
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

                {/* Subtle Bottom-Edge Vignette Only (Keeps Image Unobstructed) */}
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />

                {/* Compact Corner Writeup Tag */}
                <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5 max-w-[85%] sm:max-w-md">
                  <div className="inline-block bg-[#161513]/90 border border-white/20 border-t-2 border-t-[#8B1E2D] px-3 py-2 sm:px-4 sm:py-2.5">
                    <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.14em]">
                      <span className="text-[#D7B36A] font-semibold">
                        Top {String(idx + 1).padStart(2, '0')} · New Song
                      </span>
                      <span className="text-white/40">·</span>
                      <span className="text-white/75">{slide.country}</span>
                    </div>
                    <h2 className="mt-0.5 font-editorial text-base sm:text-xl font-bold leading-snug text-[#FAF8F4] line-clamp-1">
                      {slide.title}
                    </h2>
                    <p className="text-[11px] sm:text-xs font-medium text-[#D7B36A] truncate">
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
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Compact Top Overlay Controls */}
        <div className="absolute top-0 inset-x-0 p-3 sm:p-4 flex items-center justify-between gap-3 pointer-events-none">
          <div className="bg-[#161513]/85 border border-white/20 px-2.5 py-1.5 pointer-events-auto flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#D7B36A] font-semibold whitespace-nowrap">
              Top 5 Songs
            </span>
            <span className="text-white/30">|</span>
            <span className="font-mono text-[11px] text-white tabular-nums whitespace-nowrap">
              {String(safeIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume slideshow auto-advance' : 'Pause slideshow auto-advance'}
              className="w-8 h-8 inline-flex items-center justify-center bg-[#161513]/85 border border-white/25 text-white/85 hover:text-white hover:border-[#D7B36A] transition-colors"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous song slide"
              className="w-8 h-8 inline-flex items-center justify-center bg-[#161513]/85 border border-white/25 text-white hover:bg-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next song slide"
              className="w-8 h-8 inline-flex items-center justify-center bg-[#161513]/85 border border-white/25 text-white hover:bg-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Slim Caption & Streaming Bar Below Image */}
      {activeSlide && (
        <div className="bg-[#161513] border-t border-white/15 px-4 sm:px-5 py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0 text-xs text-white/80">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/55 shrink-0">
              {activeSlide.releaseType} · {formatEditorialDate(activeSlide.releaseDate)}
            </span>
            <span className="text-white/30 shrink-0">—</span>
            <p className="truncate">{activeSlide.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {activeSlide.streamingLinks.boomplay && (
              <a
                href={activeSlide.streamingLinks.boomplay}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 bg-white text-[#161513] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] hover:bg-[#D7B36A] transition-colors whitespace-nowrap"
              >
                <span>Boomplay</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
            {activeSlide.streamingLinks.spotify && (
              <a
                href={activeSlide.streamingLinks.spotify}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 border border-white/30 text-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                <span>Spotify</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
            {activeSlide.streamingLinks.appleMusic && (
              <a
                href={activeSlide.streamingLinks.appleMusic}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 border border-white/30 text-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                <span>Apple Music</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
            {activeSlide.streamingLinks.youtube && (
              <a
                href={activeSlide.streamingLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 border border-white/30 text-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap"
              >
                <span>YouTube</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        </div>
      )}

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

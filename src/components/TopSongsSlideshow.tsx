import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { EditorialImage } from './EditorialImage';

export const TopSongsSlideshow: React.FC = () => {
  const { data } = usePublication();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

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
  const current = slides[safeIndex];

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

  if (!current) return null;

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Top 5 Newly Published Gospel Songs Slideshow"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="bg-[#161513] text-[#FAF8F4] border border-[#161513]"
    >
      {/* Top Slideshow Control Bar */}
      <div className="px-5 sm:px-7 py-3.5 border-b border-white/15 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#D7B36A] font-semibold whitespace-nowrap">
            Top 5 Newly Published
          </span>
          <span className="hidden sm:inline text-white/25">|</span>
          <span className="font-mono text-xs text-white/75 tabular-nums whitespace-nowrap">
            Slide {String(safeIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume slideshow auto-advance' : 'Pause slideshow auto-advance'}
            className="w-10 h-10 inline-flex items-center justify-center border border-white/20 text-white/80 hover:text-white hover:border-[#D7B36A] transition-colors"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous song slide"
            className="w-10 h-10 inline-flex items-center justify-center border border-white/20 text-white hover:bg-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next song slide"
            className="w-10 h-10 inline-flex items-center justify-center border border-white/20 text-white hover:bg-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Slide Content */}
      <div
        key={current.id}
        className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
      >
        {/* Artwork Column */}
        <div className="lg:col-span-5 relative max-w-md lg:max-w-none mx-auto w-full">
          <EditorialImage
            src={current.coverImage}
            alt={`${current.title} cover artwork`}
            aspectClass="aspect-square"
          />
          <div className="absolute top-0 left-0 bg-[#8B1E2D] text-white px-3.5 py-2 font-mono text-sm font-bold tracking-[0.12em] tabular-nums">
            #{String(safeIndex + 1).padStart(2, '0')}
          </div>
        </div>

        {/* Song Metadata & Streaming Links */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#D7B36A]">
              No. {String(safeIndex + 1).padStart(2, '0')} · {current.releaseType} ·{' '}
              {current.country} · {formatEditorialDate(current.releaseDate)}
            </p>

            <h3 className="mt-2.5 font-editorial text-2xl sm:text-4xl font-bold leading-[1.15] text-[#FAF8F4] headline-balance">
              {current.title}
            </h3>

            <p className="mt-2 text-base sm:text-lg font-medium text-white/90">
              {current.artistSlug ? (
                <Link
                  to={`/artists/${current.artistSlug}`}
                  className="hover:text-[#D7B36A] underline underline-offset-4 decoration-white/25"
                >
                  {current.artistName}
                </Link>
              ) : (
                current.artistName
              )}
            </p>

            <p className="mt-1 text-xs font-mono text-white/60">
              {current.genre} · {current.label}
            </p>

            <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
              {current.summary}
            </p>

            {current.reviewVerdict && (
              <p className="mt-3 pt-3 border-t border-white/15 text-xs font-medium text-[#D7B36A]">
                {current.reviewVerdict}
              </p>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center gap-2.5">
            {current.streamingLinks.boomplay && (
              <a
                href={current.streamingLinks.boomplay}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#A62537] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Boomplay</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {current.streamingLinks.spotify && (
              <a
                href={current.streamingLinks.spotify}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-white/30 bg-white/5 text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Spotify</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {current.streamingLinks.appleMusic && (
              <a
                href={current.streamingLinks.appleMusic}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-white/30 bg-white/5 text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Apple Music</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {current.streamingLinks.youtube && (
              <a
                href={current.streamingLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-white/30 bg-white/5 text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap shrink-0"
              >
                <span>YouTube</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {current.streamingLinks.audiomack && (
              <a
                href={current.streamingLinks.audiomack}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-white/30 bg-white/5 text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Audiomack</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* 5-Slide Selector Tabs */}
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

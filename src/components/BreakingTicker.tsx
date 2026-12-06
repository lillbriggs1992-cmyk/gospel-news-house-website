import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';

export const BreakingTicker: React.FC = () => {
  const { breakingArticles } = usePublication();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (breakingArticles.length <= 1 || paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % breakingArticles.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, [breakingArticles.length, paused]);

  if (breakingArticles.length === 0) return null;

  const active = breakingArticles[index % breakingArticles.length];

  return (
    <div
      className="bg-white border-b border-[#E4E0D8]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="shrink-0 bg-[#8B1E2D] text-white px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-[0.16em]">
            Breaking
          </span>
          <Link
            to={`/article/${active.slug}`}
            className="text-xs sm:text-sm font-medium text-[#161513] hover:text-[#8B1E2D] transition-colors truncate"
          >
            {active.title}
          </Link>
        </div>

        {breakingArticles.length > 1 && (
          <div className="flex items-center gap-1 shrink-0 text-[#5C5852]">
            <span className="hidden sm:inline font-mono text-[10px] mr-1">
              {(index % breakingArticles.length) + 1}/{breakingArticles.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setIndex(
                  (prev) => (prev - 1 + breakingArticles.length) % breakingArticles.length,
                )
              }
              aria-label="Previous breaking story"
              className="p-1 border border-[#E4E0D8] hover:border-[#161513] hover:text-[#161513] transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % breakingArticles.length)}
              aria-label="Next breaking story"
              className="p-1 border border-[#E4E0D8] hover:border-[#161513] hover:text-[#161513] transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

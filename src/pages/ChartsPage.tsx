import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { ChartCategoryKey } from '../types';
import { NewsletterBand } from '../components/NewsletterBand';

const CHART_SECTIONS: { key: ChartCategoryKey; title: string; description: string }[] = [
  {
    key: 'trending_songs',
    title: 'Trending Gospel Songs',
    description: 'Sample editorial ranking of highlighted worship tracks and choir singles.',
  },
  {
    key: 'popular_artists',
    title: 'Popular Gospel Artists',
    description: 'Featured African and international gospel artists drawing editorial attention.',
  },
  {
    key: 'most_read_articles',
    title: 'Most-Read Articles',
    description: 'Highlighted reporting, choir dispatches, and interviews across GNH.',
  },
  {
    key: 'recent_albums',
    title: 'Recently Released Albums',
    description: 'Notable full-length albums and live EPs documented by the music desk.',
  },
];

export const ChartsPage: React.FC = () => {
  const { data } = usePublication();

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            GNH Charts Desk
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            Gospel Charts &amp; Editorial Rankings
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Weekly showcase across gospel songs, artists, long-form stories, and recent album
            releases.
          </p>
          <p className="mt-3 inline-block bg-[#F3EFE7] border border-[#E4E0D8] px-3.5 py-2 text-xs font-mono text-[#43403B]">
            Editorial Notice: Entries below are demonstration chart rankings configurable in the
            Admin panel and do not claim audited commercial streaming counts.
          </p>
        </header>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {CHART_SECTIONS.map((section) => {
            const entries = data.charts
              .filter((c) => c.chartKey === section.key)
              .sort((a, b) => a.rank - b.rank);

            return (
              <section key={section.key} className="bg-white border border-[#E4E0D8] p-6">
                <div className="pb-3 border-b-2 border-[#161513]">
                  <h2 className="font-editorial text-2xl font-bold text-[#161513]">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#5C5852]">{section.description}</p>
                </div>

                <ol className="mt-4 divide-y divide-[#E4E0D8]">
                  {entries.map((item) => {
                    const delta =
                      item.previousRank !== undefined ? item.previousRank - item.rank : null;

                    return (
                      <li
                        key={item.id}
                        className="py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="font-mono text-xl font-bold text-[#8B1E2D] w-7 shrink-0 tabular-nums">
                            {String(item.rank).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <Link
                              to={item.targetPath}
                              className="font-editorial text-lg font-bold text-[#161513] hover:text-[#8B1E2D] block leading-snug"
                            >
                              {item.title}
                            </Link>
                            <p className="text-xs text-[#5C5852] mt-0.5">
                              {item.subtitle} · {item.meta}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-xs font-mono text-[#5C5852] flex items-center gap-1">
                          {delta === null ? (
                            <span className="text-[#8B1E2D] uppercase text-[10px]">New</span>
                          ) : delta > 0 ? (
                            <span className="inline-flex items-center text-emerald-700">
                              <ArrowUp className="w-3.5 h-3.5" />
                              {delta}
                            </span>
                          ) : delta < 0 ? (
                            <span className="inline-flex items-center text-[#8B1E2D]">
                              <ArrowDown className="w-3.5 h-3.5" />
                              {Math.abs(delta)}
                            </span>
                          ) : (
                            <Minus className="w-3.5 h-3.5 text-[#5C5852]" />
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

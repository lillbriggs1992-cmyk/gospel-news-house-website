import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ExternalLink, MapPin, Play } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { extractValidStreamingPlatforms } from '../services/supabaseMusicService';
import { getEffectiveTicketLink } from '../services/supabaseEventsService';
import { ChartCategoryKey, VideoEntry } from '../types';
import { AdSlot } from '../components/AdSlot';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';
import { SectionHeading } from '../components/SectionHeading';
import { TopSongsSlideshow } from '../components/TopSongsSlideshow';
import { VideoModal } from '../components/VideoModal';

const CHART_LABELS: { key: ChartCategoryKey; title: string }[] = [
  { key: 'trending_songs', title: 'Trending Gospel Songs' },
  { key: 'popular_artists', title: 'Popular Gospel Artists' },
  { key: 'most_read_articles', title: 'Most-Read Articles' },
  { key: 'recent_albums', title: 'Recently Released Albums' },
];

export const HomePage: React.FC = () => {
  const {
    data,
    publishedArticles,
    publishedReleases,
    publishedVideos,
    upcomingEvents: allUpcomingEvents,
    leadArticle,
    secondaryFeatured,
    topStories,
  } = usePublication();
  const [visibleLatestCount, setVisibleLatestCount] = useState(4);
  const [activeVideo, setActiveVideo] = useState<VideoEntry | null>(null);

  const latestFeed = useMemo(() => {
    const excludeIds = new Set<string>();
    if (leadArticle) excludeIds.add(leadArticle.id);
    secondaryFeatured.forEach((a) => excludeIds.add(a.id));
    const filtered = publishedArticles.filter((a) => !excludeIds.has(a.id));
    return filtered.length > 0 ? filtered : publishedArticles;
  }, [publishedArticles, leadArticle, secondaryFeatured]);

  const interviewArticles = useMemo(
    () => publishedArticles.filter((a) => a.categorySlug === 'interviews').slice(0, 3),
    [publishedArticles],
  );

  const fallbackInterviews = useMemo(() => {
    if (interviewArticles.length >= 2) return interviewArticles;
    const extras = publishedArticles.filter(
      (a) => !interviewArticles.some((i) => i.id === a.id),
    );
    return [...interviewArticles, ...extras].slice(0, 2);
  }, [interviewArticles, publishedArticles]);

  const spotlightArtists = useMemo(() => {
    const flagged = data.artists.filter((a) => a.featuredSpotlight);
    return (flagged.length >= 4 ? flagged : data.artists).slice(0, 4);
  }, [data.artists]);

  const sortedHomeReleases = useMemo(() => {
    return [...publishedReleases].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
    });
  }, [publishedReleases]);

  const leadRelease = sortedHomeReleases[0];
  const secondaryReleases = sortedHomeReleases.slice(1, 5);
  const upcomingEvents = useMemo(
    () =>
      allUpcomingEvents
        .filter((e) => e.status !== 'cancelled')
        .slice(0, 4),
    [allUpcomingEvents],
  );
  const featuredHomeVideos = useMemo(() => {
    return [...publishedVideos].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return (new Date(b.publishedAt).getTime() || 0) - (new Date(a.publishedAt).getTime() || 0);
    });
  }, [publishedVideos]);
  const leadVideo = featuredHomeVideos[0];
  const secondaryVideos = featuredHomeVideos.slice(1, 5);

  const visibleLatest = latestFeed.slice(0, visibleLatestCount);
  const hasMoreLatest = visibleLatestCount < latestFeed.length;

  return (
    <div>
      {/* Boomplay-Style Top 5 Newly Published Songs Image Banner Slideshow */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
        <TopSongsSlideshow />
      </div>

      {/* Header Commercial Placement */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
        <AdSlot slot="header" />
      </div>

      {/* C. LEAD EDITORIAL SECTION */}
      {leadArticle && (
        <section aria-label="Lead Editorial Story" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 border-b border-[#E4E0D8]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main Lead Feature */}
            <article className="lg:col-span-8 group">
              <Link to={`/article/${leadArticle.slug}`} className="block">
                <EditorialImage
                  src={leadArticle.featuredImage}
                  alt={leadArticle.title}
                  aspectClass="aspect-[16/10]"
                  eyebrow={leadArticle.categoryName}
                  priority
                />
              </Link>
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                  <Link
                    to={`/category/${leadArticle.categorySlug}`}
                    className="text-[#8B1E2D] font-semibold hover:underline"
                  >
                    {leadArticle.categoryName}
                  </Link>
                  <span>·</span>
                  <span>By {leadArticle.authorName}</span>
                  <span>·</span>
                  <span>{formatEditorialDate(leadArticle.publishedAt)}</span>
                </div>
                <Link to={`/article/${leadArticle.slug}`} className="block mt-2">
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-[#161513] group-hover:text-[#8B1E2D] transition-colors headline-balance">
                    {leadArticle.title}
                  </h1>
                </Link>
                <p className="mt-3 text-base sm:text-lg text-[#43403B] leading-relaxed max-w-3xl">
                  {leadArticle.subtitle || leadArticle.excerpt}
                </p>
                <Link
                  to={`/article/${leadArticle.slug}`}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#161513] border-b border-[#161513] pb-0.5 hover:text-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
                >
                  <span>Read Article</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>

            {/* Two Distinct Secondary Featured Stories */}
            <aside className="lg:col-span-4 lg:border-l lg:border-[#E4E0D8] lg:pl-7 space-y-6">
              <div className="pb-2 border-b-2 border-[#161513] flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#161513]">
                  Editors’ Dispatches
                </span>
                <span className="text-[11px] font-mono text-[#8B1E2D]">GNH Desk</span>
              </div>

              {secondaryFeatured[0] && (
                <article className="group pb-6 border-b border-[#E4E0D8]">
                  <Link to={`/article/${secondaryFeatured[0].slug}`} className="block">
                    <EditorialImage
                      src={secondaryFeatured[0].featuredImage}
                      alt={secondaryFeatured[0].title}
                      aspectClass="aspect-[16/10]"
                      eyebrow={secondaryFeatured[0].categoryName}
                    />
                  </Link>
                  <p className="mt-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                    <span className="text-[#8B1E2D] font-semibold">
                      {secondaryFeatured[0].categoryName}
                    </span>{' '}
                    · {formatEditorialDate(secondaryFeatured[0].publishedAt)}
                  </p>
                  <Link to={`/article/${secondaryFeatured[0].slug}`} className="block mt-1.5">
                    <h2 className="font-editorial text-xl font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                      {secondaryFeatured[0].title}
                    </h2>
                  </Link>
                  <p className="mt-2 text-sm text-[#5C5852] leading-relaxed line-clamp-2">
                    {secondaryFeatured[0].excerpt}
                  </p>
                </article>
              )}

              {secondaryFeatured[1] && (
                <article className="group bg-white border border-[#E4E0D8] p-4">
                  <div className="grid grid-cols-12 gap-3 items-start">
                    <Link
                      to={`/article/${secondaryFeatured[1].slug}`}
                      className="col-span-5 block"
                    >
                      <EditorialImage
                        src={secondaryFeatured[1].featuredImage}
                        alt={secondaryFeatured[1].title}
                        aspectClass="aspect-square"
                        eyebrow={secondaryFeatured[1].categoryName}
                      />
                    </Link>
                    <div className="col-span-7">
                      <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                        {secondaryFeatured[1].categoryName}
                      </p>
                      <Link to={`/article/${secondaryFeatured[1].slug}`} className="block mt-1">
                        <h2 className="font-editorial text-base font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                          {secondaryFeatured[1].title}
                        </h2>
                      </Link>
                      <p className="mt-1.5 text-[11px] text-[#5C5852]">
                        {secondaryFeatured[1].authorName} ·{' '}
                        {formatEditorialDate(secondaryFeatured[1].publishedAt)}
                      </p>
                    </div>
                  </div>
                </article>
              )}
            </aside>
          </div>
        </section>
      )}

      {/* D. TOP STORIES */}
      {topStories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-[#E4E0D8]">
          <SectionHeading
            title="TOP STORIES"
            subtitle="Key reporting and dispatches curated across African and international gospel hubs."
            actionLabel="All News"
            actionTo="/news"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Large Primary Top Story */}
            {topStories[0] && (
              <article className="lg:col-span-7 group bg-white border border-[#E4E0D8] p-5">
                <Link to={`/article/${topStories[0].slug}`} className="block">
                  <EditorialImage
                    src={topStories[0].featuredImage}
                    alt={topStories[0].title}
                    aspectClass="aspect-[16/10]"
                  />
                </Link>
                <div className="mt-4">
                  <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                    <span className="text-[#8B1E2D] font-semibold">
                      {topStories[0].categoryName}
                    </span>{' '}
                    · {formatEditorialDate(topStories[0].publishedAt)}
                  </p>
                  <Link to={`/article/${topStories[0].slug}`} className="block mt-1.5">
                    <h3 className="font-editorial text-2xl sm:text-3xl font-bold leading-tight text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                      {topStories[0].title}
                    </h3>
                  </Link>
                  <p className="mt-2.5 text-sm sm:text-base text-[#5C5852] leading-relaxed">
                    {topStories[0].excerpt}
                  </p>
                </div>
              </article>
            )}

            {/* Varied Editorial List on Right */}
            <div className="lg:col-span-5 divide-y divide-[#E4E0D8] border-t border-b border-[#E4E0D8] bg-white px-5">
              {topStories.slice(1, 5).map((story, idx) => (
                <article key={story.id} className="py-4 group">
                  <div
                    className={`grid gap-4 items-start ${
                      idx === 0 ? 'grid-cols-12' : 'grid-cols-12'
                    }`}
                  >
                    <div className={idx === 0 ? 'col-span-7' : 'col-span-8'}>
                      <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                        <span className="text-[#8B1E2D] font-semibold">{story.categoryName}</span>{' '}
                        · {formatEditorialDate(story.publishedAt)}
                      </p>
                      <Link to={`/article/${story.slug}`} className="block mt-1">
                        <h3 className="font-editorial text-base sm:text-lg font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                          {story.title}
                        </h3>
                      </Link>
                      {idx === 0 && (
                        <p className="mt-1.5 text-xs text-[#5C5852] line-clamp-2">
                          {story.excerpt}
                        </p>
                      )}
                    </div>
                    <Link
                      to={`/article/${story.slug}`}
                      className={idx === 0 ? 'col-span-5 block' : 'col-span-4 block'}
                    >
                      <EditorialImage
                        src={story.featuredImage}
                        alt={story.title}
                        aspectClass={idx === 0 ? 'aspect-[4/3]' : 'aspect-square'}
                      />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Homepage Editorial Ad Unit */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <AdSlot slot="home_editorial" />
      </div>

      {/* E. LATEST GOSPEL NEWS + EDITORIAL SIDEBAR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-[#E4E0D8]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Latest News Feed */}
          <div className="lg:col-span-8">
            <SectionHeading
              title="LATEST"
              subtitle="Fresh reporting, ministry features, event dispatches, and commentary."
              actionLabel="Browse Archive"
              actionTo="/news"
            />

            <div className="divide-y divide-[#E4E0D8]">
              {visibleLatest.map((article) => (
                <article key={article.id} className="py-6 first:pt-0 group">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                    <Link to={`/article/${article.slug}`} className="sm:col-span-4 block">
                      <EditorialImage
                        src={article.featuredImage}
                        alt={article.title}
                        aspectClass="aspect-[16/10]"
                      />
                    </Link>
                    <div className="sm:col-span-8">
                      <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                        <Link
                          to={`/category/${article.categorySlug}`}
                          className="text-[#8B1E2D] font-semibold hover:underline"
                        >
                          {article.categoryName}
                        </Link>{' '}
                        · {article.authorName} · {formatEditorialDate(article.publishedAt)}
                      </p>
                      <Link to={`/article/${article.slug}`} className="block mt-1.5">
                        <h3 className="font-editorial text-xl sm:text-2xl font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                          {article.title}
                        </h3>
                      </Link>
                      <p className="mt-2 text-sm text-[#5C5852] leading-relaxed line-clamp-2">
                        {article.excerpt}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {hasMoreLatest && (
              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => setVisibleLatestCount((c) => c + 3)}
                  className="border border-[#161513] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#161513] hover:bg-[#161513] hover:text-white transition-colors"
                >
                  Load More Stories
                </button>
              </div>
            )}
          </div>

          {/* Editorial Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <AdSlot slot="sidebar" />

            {/* Compact Trending Songs Snapshot */}
            <div className="bg-white border border-[#E4E0D8] p-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#161513]">
                <h3 className="font-editorial text-lg font-bold uppercase text-[#161513]">
                  Trending Gospel
                </h3>
                <Link
                  to="/charts"
                  className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline"
                >
                  Full Charts
                </Link>
              </div>
              <p className="mt-2 text-[10px] font-mono uppercase tracking-[0.12em] text-[#6E6961]">
                Sample Editorial Rankings
              </p>
              <ol className="mt-3 divide-y divide-[#E4E0D8]">
                {data.charts
                  .filter((c) => c.chartKey === 'trending_songs')
                  .slice(0, 5)
                  .map((entry) => (
                    <li key={entry.id} className="py-2.5 flex items-baseline gap-3">
                      <span className="font-mono text-sm font-semibold text-[#8B1E2D] w-5 shrink-0 tabular-nums">
                        {String(entry.rank).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <Link
                          to={entry.targetPath}
                          className="text-sm font-semibold text-[#161513] hover:text-[#8B1E2D] block truncate"
                        >
                          {entry.title}
                        </Link>
                        <p className="text-xs text-[#5C5852] truncate">{entry.subtitle}</p>
                      </div>
                    </li>
                  ))}
              </ol>
            </div>

            {/* Submit Callout Box */}
            <div className="bg-[#F3EFE7] border border-[#E4E0D8] border-t-2 border-t-[#8B1E2D] p-5">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D]">
                Editorial Desk
              </p>
              <h3 className="mt-1.5 font-editorial text-xl font-bold text-[#161513]">
                Share Gospel Releases &amp; Ministry Events
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5C5852]">
                Send press kits, new single announcements, choir events, or interview pitches
                directly to GNH editors.
              </p>
              <Link
                to="/submit"
                className="mt-4 inline-flex items-center gap-1.5 bg-[#161513] text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D] transition-colors"
              >
                <span>Submit a Story</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* F. GOSPEL MUSIC RELEASES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-[#E4E0D8]">
        <SectionHeading
          title="GOSPEL MUSIC"
          subtitle="New singles, albums, live EPs, collaborations, and editorial music reviews."
          actionLabel="All Releases"
          actionTo="/music"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Featured Release Spotlight */}
          {leadRelease && (
            <article className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                <Link to={`/music/${leadRelease.slug}`} className="sm:col-span-5 block">
                  <EditorialImage
                    src={leadRelease.coverImage}
                    alt={`${leadRelease.title} cover art`}
                    aspectClass="aspect-square"
                  />
                </Link>
                <div className="sm:col-span-7">
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D] font-semibold">
                    {leadRelease.releaseType} · {leadRelease.country}
                  </p>
                  <Link to={`/music/${leadRelease.slug}`} className="block mt-1 group">
                    <h3 className="font-editorial text-2xl font-bold text-[#161513] leading-tight group-hover:text-[#8B1E2D] transition-colors">
                      {leadRelease.title}
                    </h3>
                  </Link>
                  <p className="mt-1 text-sm font-semibold text-[#43403B]">
                    {leadRelease.artistSlug ? (
                      <Link
                        to={`/artists/${leadRelease.artistSlug}`}
                        className="hover:text-[#8B1E2D]"
                      >
                        {leadRelease.artistName}
                      </Link>
                    ) : (
                      leadRelease.artistName
                    )}
                  </p>
                  <p className="mt-1 text-xs font-mono text-[#5C5852]">
                    Released {formatEditorialDate(leadRelease.releaseDate)} · {leadRelease.genre}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-[#5C5852] leading-relaxed">{leadRelease.summary}</p>
              {leadRelease.reviewVerdict && (
                <p className="mt-3 pt-3 border-t border-[#E4E0D8] text-xs font-medium text-[#161513]">
                  {leadRelease.reviewVerdict}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2.5 text-[11px] font-mono uppercase tracking-[0.12em]">
                {extractValidStreamingPlatforms(leadRelease)
                  .slice(0, 4)
                  .map((platform, idx) => (
                    <a
                      key={platform.key}
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 border px-3 py-1.5 transition-colors ${
                        idx === 0
                          ? 'border-[#161513] hover:bg-[#161513] hover:text-white'
                          : 'border-[#E4E0D8] hover:border-[#161513]'
                      }`}
                    >
                      <span>{platform.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
              </div>
            </article>
          )}

          {/* Secondary Releases Editorial List */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {secondaryReleases.map((rel) => (
              <article
                key={rel.id}
                className="bg-white border border-[#E4E0D8] p-4 flex gap-4 items-start"
              >
                <Link to={`/music/${rel.slug}`} className="w-24 shrink-0 block">
                  <EditorialImage
                    src={rel.coverImage}
                    alt={`${rel.title} artwork`}
                    aspectClass="aspect-square"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {rel.releaseType} · {rel.country}
                  </p>
                  <Link to={`/music/${rel.slug}`} className="block mt-1 group">
                    <h3 className="font-editorial text-lg font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                      {rel.title}
                    </h3>
                  </Link>
                  <p className="text-xs font-medium text-[#43403B] mt-0.5">{rel.artistName}</p>
                  <p className="text-[11px] font-mono text-[#5C5852] mt-1">
                    {formatEditorialDate(rel.releaseDate)}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-[0.12em] text-[#161513]">
                    {extractValidStreamingPlatforms(rel)
                      .slice(0, 3)
                      .map((platform) => (
                        <a
                          key={platform.key}
                          href={platform.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-[#8B1E2D]"
                        >
                          {platform.label}
                        </a>
                      ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* G. ARTIST SPOTLIGHT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-[#E4E0D8]">
        <SectionHeading
          title="ARTIST SPOTLIGHT"
          subtitle="Profiles of gospel vocalists, choir ensembles, and songwriters across Africa and the diaspora."
          actionLabel="Artist Directory"
          actionTo="/artists"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {spotlightArtists[0] && (
            <article className="lg:col-span-6 bg-white border border-[#E4E0D8] grid grid-cols-1 sm:grid-cols-12 group">
              <Link
                to={`/artists/${spotlightArtists[0].slug}`}
                className="sm:col-span-6 block"
              >
                <EditorialImage
                  src={spotlightArtists[0].photo}
                  alt={spotlightArtists[0].name}
                  aspectClass="aspect-[4/3] sm:aspect-square"
                  className="h-full"
                />
              </Link>
              <div className="sm:col-span-6 p-5 flex flex-col justify-between">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D] font-semibold">
                    {spotlightArtists[0].city}, {spotlightArtists[0].country}
                  </p>
                  <Link to={`/artists/${spotlightArtists[0].slug}`} className="block mt-1.5">
                    <h3 className="font-editorial text-2xl font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                      {spotlightArtists[0].name}
                    </h3>
                  </Link>
                  <p className="mt-1 text-xs font-mono text-[#5C5852]">
                    {spotlightArtists[0].genres.join(' · ')}
                  </p>
                  <p className="mt-3 text-sm text-[#5C5852] leading-relaxed">
                    {spotlightArtists[0].shortBio}
                  </p>
                </div>
                <Link
                  to={`/artists/${spotlightArtists[0].slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#161513] hover:text-[#8B1E2D]"
                >
                  <span>Full Artist Profile</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          )}

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {spotlightArtists.slice(1, 4).map((artist) => (
              <article
                key={artist.id}
                className="bg-white border border-[#E4E0D8] p-4 flex flex-col justify-between group"
              >
                <div>
                  <Link to={`/artists/${artist.slug}`} className="block">
                    <EditorialImage
                      src={artist.photo}
                      alt={artist.name}
                      aspectClass="aspect-[4/3]"
                    />
                  </Link>
                  <p className="mt-3 text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {artist.country}
                  </p>
                  <Link to={`/artists/${artist.slug}`} className="block mt-1">
                    <h3 className="font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors leading-snug">
                      {artist.name}
                    </h3>
                  </Link>
                  <p className="mt-1.5 text-xs text-[#5C5852] line-clamp-3">{artist.shortBio}</p>
                </div>
                <Link
                  to={`/artists/${artist.slug}`}
                  className="mt-3 pt-2.5 border-t border-[#E4E0D8] text-[11px] font-mono uppercase tracking-[0.12em] text-[#161513] hover:text-[#8B1E2D] inline-flex items-center gap-1"
                >
                  <span>Profile</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* H. INTERVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-[#E4E0D8]">
        <SectionHeading
          title="INTERVIEWS"
          subtitle="In-depth conversations with gospel musicians, studio producers, pastors, and ministry leaders."
          actionLabel="All Interviews"
          actionTo="/interviews"
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {fallbackInterviews[0] && (
            <article className="md:col-span-7 group bg-white border border-[#E4E0D8] p-5">
              <Link to={`/article/${fallbackInterviews[0].slug}`} className="block">
                <EditorialImage
                  src={fallbackInterviews[0].featuredImage}
                  alt={fallbackInterviews[0].title}
                  aspectClass="aspect-[16/9]"
                />
              </Link>
              <p className="mt-4 text-[11px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                {fallbackInterviews[0].categoryName} ·{' '}
                {formatEditorialDate(fallbackInterviews[0].publishedAt)}
              </p>
              <Link to={`/article/${fallbackInterviews[0].slug}`} className="block mt-1.5">
                <h3 className="font-editorial text-2xl sm:text-3xl font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                  {fallbackInterviews[0].title}
                </h3>
              </Link>
              <p className="mt-2.5 text-sm sm:text-base text-[#5C5852] leading-relaxed">
                {fallbackInterviews[0].excerpt}
              </p>
            </article>
          )}

          <div className="md:col-span-5 space-y-5">
            {fallbackInterviews.slice(1).map((item) => (
              <article key={item.id} className="bg-white border border-[#E4E0D8] p-5 group">
                <Link to={`/article/${item.slug}`} className="block">
                  <EditorialImage
                    src={item.featuredImage}
                    alt={item.title}
                    aspectClass="aspect-[16/10]"
                  />
                </Link>
                <p className="mt-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                  <span className="text-[#8B1E2D] font-semibold">{item.categoryName}</span> · By{' '}
                  {item.authorName}
                </p>
                <Link to={`/article/${item.slug}`} className="block mt-1.5">
                  <h3 className="font-editorial text-xl font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                    {item.title}
                  </h3>
                </Link>
                <p className="mt-2 text-xs text-[#5C5852] leading-relaxed line-clamp-2">
                  {item.excerpt}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* I. EVENTS & CONCERTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-[#E4E0D8]">
        <SectionHeading
          title="EVENTS & CONCERTS"
          subtitle="Upcoming worship nights, gospel conferences, choir workshops, and Christian festivals."
          actionLabel="Full Calendar"
          actionTo="/events"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {upcomingEvents.map((evt) => {
            const ticketHref = getEffectiveTicketLink(evt);
            return (
              <article
                key={evt.id}
                className="bg-white border border-[#E4E0D8] flex flex-col justify-between"
              >
                <div>
                  <Link to={`/events/${evt.slug}`} className="block">
                    <EditorialImage
                      src={evt.posterImage}
                      alt={evt.title}
                      aspectClass="aspect-[4/3]"
                    />
                  </Link>
                  <div className="p-4">
                    <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                      {evt.category}
                    </p>
                    <Link to={`/events/${evt.slug}`} className="block mt-1 group">
                      <h3 className="font-editorial text-lg font-bold text-[#161513] leading-snug group-hover:text-[#8B1E2D] transition-colors">
                        {evt.title}
                      </h3>
                    </Link>
                    <div className="mt-2.5 space-y-1 text-xs text-[#5C5852]">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#8B1E2D] shrink-0" />
                        <span>
                          {formatEditorialDate(evt.date)} · {evt.time}
                        </span>
                      </p>
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#8B1E2D] shrink-0 mt-0.5" />
                        <span>
                          {evt.venue}, {evt.city}, {evt.country}
                        </span>
                      </p>
                    </div>
                    <p className="mt-2.5 text-xs text-[#5C5852] line-clamp-3 leading-relaxed">
                      {evt.description}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4 pt-2 border-t border-[#E4E0D8] flex items-center justify-between gap-2">
                  <Link
                    to={`/events/${evt.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#161513] hover:text-[#8B1E2D]"
                  >
                    <span>Details</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                  {ticketHref && (
                    <a
                      href={ticketHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline"
                    >
                      <span>Tickets</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* J. GOSPEL CHARTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-[#E4E0D8]">
        <SectionHeading
          title="GOSPEL CHARTS"
          subtitle="Demonstration editorial rankings across songs, artists, most-read features, and recent albums."
          actionLabel="Explore Charts"
          actionTo="/charts"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {CHART_LABELS.map((chart) => {
            const entries = data.charts
              .filter((c) => c.chartKey === chart.key)
              .sort((a, b) => a.rank - b.rank)
              .slice(0, 5);
            return (
              <div key={chart.key} className="bg-white border border-[#E4E0D8] p-5">
                <h3 className="font-editorial text-lg font-bold text-[#161513] pb-2.5 border-b border-[#161513]">
                  {chart.title}
                </h3>
                <ol className="mt-3 divide-y divide-[#E4E0D8]">
                  {entries.map((entry) => (
                    <li key={entry.id} className="py-2.5 flex items-baseline gap-3">
                      <span className="font-mono text-sm font-semibold text-[#8B1E2D] w-5 shrink-0 tabular-nums">
                        {String(entry.rank).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <Link
                          to={entry.targetPath}
                          className="text-sm font-semibold text-[#161513] hover:text-[#8B1E2D] block leading-snug"
                        >
                          {entry.title}
                        </Link>
                        <p className="text-xs text-[#5C5852] mt-0.5 truncate">{entry.subtitle}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-[11px] font-mono text-[#6E6961]">
          Note: Rankings above are sample editorial demonstration entries managed via the GNH Admin
          desk and do not represent audited commercial streaming figures.
        </p>
      </section>

      {/* K. VIDEOS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <SectionHeading
          title="VIDEOS"
          subtitle="Official music videos, live worship films, interviews, and behind-the-scenes dispatches."
          actionLabel="All Videos"
          actionTo="/videos"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {leadVideo && (
            <div className="lg:col-span-6 bg-[#161513] text-[#FAF8F4] border border-[#161513]">
              <button
                type="button"
                onClick={() => setActiveVideo(leadVideo)}
                className="w-full text-left group relative block"
              >
                <EditorialImage
                  src={leadVideo.thumbnail}
                  alt={leadVideo.title}
                  aspectClass="aspect-video"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/40 transition-colors">
                  <span className="w-14 h-14 bg-[#8B1E2D] text-white flex items-center justify-center">
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </span>
                </span>
              </button>
              <div className="p-5">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#D7B36A]">
                  {leadVideo.featured ? 'Featured Video' : leadVideo.category} · {leadVideo.duration}
                </p>
                <Link
                  to={`/videos/${leadVideo.slug}`}
                  className="text-left mt-1.5 block"
                >
                  <h3 className="font-editorial text-2xl font-bold leading-snug hover:text-[#D7B36A] transition-colors">
                    {leadVideo.title}
                  </h3>
                </Link>
                <p className="mt-2 text-sm text-white/75">{leadVideo.description}</p>
              </div>
            </div>
          )}

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {secondaryVideos.map((vid) => (
              <article key={vid.id} className="bg-white border border-[#E4E0D8] group">
                <button
                  type="button"
                  onClick={() => setActiveVideo(vid)}
                  className="w-full text-left relative block"
                >
                  <EditorialImage
                    src={vid.thumbnail}
                    alt={vid.title}
                    aspectClass="aspect-video"
                  />
                  <span className="absolute bottom-2 right-2 bg-[#161513] text-white px-2 py-0.5 text-[10px] font-mono">
                    {vid.duration}
                  </span>
                </button>
                <div className="p-4">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {vid.category}
                  </p>
                  <Link
                    to={`/videos/${vid.slug}`}
                    className="text-left mt-1 block"
                  >
                    <h3 className="font-editorial text-base font-bold leading-snug text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                      {vid.title}
                    </h3>
                  </Link>
                  <p className="mt-1 text-xs text-[#5C5852]">{vid.artistOrSubject}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* L. NEWSLETTER */}
      <NewsletterBand />

      {/* Video Theater Modal */}
      <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
    </div>
  );
};

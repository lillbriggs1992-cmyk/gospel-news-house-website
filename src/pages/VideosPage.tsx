import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, Search } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { VideoEntry } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';
import { SafeVideoPlayer } from '../components/YouTubeEmbed';

export const VideosPage: React.FC = () => {
  const { publishedVideos } = usePublication();
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [artistFilter, setArtistFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedVideo, setSelectedVideo] = useState<VideoEntry | undefined>(undefined);

  const featuredVideos = useMemo(() => {
    const flagged = publishedVideos.filter((v) => v.featured);
    return flagged.length > 0 ? flagged : publishedVideos.slice(0, 3);
  }, [publishedVideos]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    publishedVideos.forEach((v) => {
      if (v.category?.trim()) set.add(v.category.trim());
    });
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [publishedVideos]);

  const availableArtists = useMemo(() => {
    const set = new Set<string>();
    publishedVideos.forEach((v) => {
      if (v.artistOrSubject?.trim()) set.add(v.artistOrSubject.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [publishedVideos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = publishedVideos.filter((v) => {
      if (
        categoryFilter !== 'All' &&
        v.category.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        artistFilter !== 'All' &&
        v.artistOrSubject.toLowerCase() !== artistFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hit =
          v.title.toLowerCase().includes(q) ||
          v.artistOrSubject.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const timeA = new Date(a.publishedAt).getTime() || 0;
      const timeB = new Date(b.publishedAt).getTime() || 0;
      return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [publishedVideos, categoryFilter, artistFilter, searchQuery, sortOrder]);

  const activeStageVideo = useMemo(() => {
    if (selectedVideo && publishedVideos.some((v) => v.id === selectedVideo.id)) {
      return selectedVideo;
    }
    return featuredVideos[0] || publishedVideos[0];
  }, [selectedVideo, featuredVideos, publishedVideos]);

  const hasActiveFilters =
    categoryFilter !== 'All' ||
    artistFilter !== 'All' ||
    Boolean(searchQuery.trim()) ||
    sortOrder !== 'newest';

  const resetFilters = () => {
    setCategoryFilter('All');
    setArtistFilter('All');
    setSearchQuery('');
    setSortOrder('newest');
  };

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            GNH Video Desk
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513] headline-balance">
            Gospel Videos, Live Sessions &amp; Interviews
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Editorial music films, sanctuary live recordings, studio interviews, and ministry
            dispatches curated by Gospel News House.
          </p>

          {/* Category Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search, Artist & Sort Controls */}
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search videos by title, artist, or topic..."
                className="w-full bg-white border border-[#E4E0D8] pl-9 pr-3 py-2 text-sm text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              />
            </div>

            {availableArtists.length > 0 && (
              <select
                aria-label="Filter videos by artist"
                value={artistFilter}
                onChange={(e) => setArtistFilter(e.target.value)}
                className="bg-white border border-[#E4E0D8] px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              >
                <option value="All">All Artists &amp; Subjects</option>
                {availableArtists.map((artist) => (
                  <option key={artist} value={artist}>
                    {artist}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Sort videos"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="bg-white border border-[#E4E0D8] px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono uppercase tracking-[0.1em] text-[#8B1E2D] hover:border-[#8B1E2D]"
              >
                Reset
              </button>
            )}
          </div>
        </header>

        {/* Featured Videos Screening Stage */}
        {activeStageVideo && (
          <section aria-label="Featured screening room" className="mt-8 space-y-5">
            <div className="bg-[#161513] text-[#FAF8F4] p-5 sm:p-8 border border-[#161513]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8">
                  <SafeVideoPlayer
                    url={activeStageVideo.youtubeUrl}
                    title={activeStageVideo.title}
                    thumbnailUrl={activeStageVideo.thumbnail}
                  />
                </div>
                <div className="lg:col-span-4">
                  <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#D7B36A]">
                    {activeStageVideo.featured ? 'Featured Screening' : 'Now Playing'} ·{' '}
                    {activeStageVideo.category}
                  </p>
                  <Link to={`/videos/${activeStageVideo.slug}`} className="block mt-2 group">
                    <h2 className="font-editorial text-2xl sm:text-3xl font-bold leading-snug group-hover:text-[#D7B36A] transition-colors">
                      {activeStageVideo.title}
                    </h2>
                  </Link>
                  <p className="mt-2 text-xs font-mono text-white/70">
                    {activeStageVideo.artistOrSubject} ·{' '}
                    {formatEditorialDate(activeStageVideo.publishedAt)} ·{' '}
                    {activeStageVideo.duration}
                  </p>
                  <p className="mt-4 text-sm text-white/80 leading-relaxed">
                    {activeStageVideo.description}
                  </p>
                  <Link
                    to={`/videos/${activeStageVideo.slug}`}
                    className="mt-5 inline-flex items-center gap-1.5 border border-white/35 px-4 py-2 text-xs font-mono uppercase tracking-[0.12em] text-white hover:bg-white hover:text-[#161513] transition-colors"
                  >
                    <span>Open Video Dossier</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {featuredVideos.length > 1 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {featuredVideos.slice(0, 3).map((feat) => {
                  const isActive = activeStageVideo.id === feat.id;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => setSelectedVideo(feat)}
                      className={`text-left bg-white border p-3.5 flex items-center gap-3.5 transition-colors ${
                        isActive
                          ? 'border-[#8B1E2D]'
                          : 'border-[#E4E0D8] hover:border-[#161513]'
                      }`}
                    >
                      <div className="w-24 aspect-video shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] relative">
                        <img
                          src={feat.thumbnail}
                          alt={feat.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <Play className="w-4 h-4 text-white fill-current" />
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8B1E2D] font-semibold">
                          Featured · {feat.category}
                        </p>
                        <p className="mt-0.5 font-editorial text-sm font-bold text-[#161513] line-clamp-2 leading-snug">
                          {feat.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Video Catalogue */}
        <section className="mt-10">
          <div className="pb-3 border-b-2 border-[#161513] flex items-baseline justify-between gap-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#161513]">
              Video Archive
            </h2>
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852] tabular-nums">
              {filteredVideos.length} {filteredVideos.length === 1 ? 'Video' : 'Videos'}
            </span>
          </div>

          {filteredVideos.length === 0 ? (
            <div className="mt-6 bg-white border border-[#E4E0D8] p-10 text-center">
              <p className="font-editorial text-2xl font-bold text-[#161513]">
                No matching published videos found
              </p>
              <p className="mt-2 text-sm text-[#5C5852]">
                Try adjusting your category, artist, or search query.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 bg-[#161513] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
                >
                  Show All Videos
                </button>
              )}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVideos.map((vid) => {
                const isCurrent = activeStageVideo?.id === vid.id;
                return (
                  <article
                    key={vid.id}
                    className={`bg-white border flex flex-col justify-between transition-colors ${
                      isCurrent ? 'border-[#8B1E2D]' : 'border-[#E4E0D8]'
                    }`}
                  >
                    <div>
                      <Link to={`/videos/${vid.slug}`} className="relative group block">
                        <EditorialImage
                          src={vid.thumbnail}
                          alt={vid.title}
                          aspectClass="aspect-video"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
                          <span className="w-11 h-11 bg-[#8B1E2D] text-white flex items-center justify-center">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </span>
                        </span>
                        <span className="absolute bottom-2 right-2 bg-[#161513] text-white px-2 py-0.5 text-[10px] font-mono tabular-nums">
                          {vid.duration}
                        </span>
                      </Link>

                      <div className="p-4">
                        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                          {vid.category} · {formatEditorialDate(vid.publishedAt)}
                        </p>
                        <Link to={`/videos/${vid.slug}`} className="block mt-1.5 group">
                          <h3 className="font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D] leading-snug">
                            {vid.title}
                          </h3>
                        </Link>
                        <p className="mt-1 text-xs font-mono text-[#43403B]">
                          {vid.artistOrSubject}
                        </p>
                        <p className="mt-2 text-xs text-[#5C5852] line-clamp-2 leading-relaxed">
                          {vid.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2.5 border-t border-[#E4E0D8] flex items-center justify-between gap-2 text-xs">
                      <Link
                        to={`/videos/${vid.slug}`}
                        className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.12em] text-[#161513] hover:text-[#8B1E2D]"
                      >
                        <span>Watch &amp; Read</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVideo(vid);
                          window.scrollTo({ top: 180, behavior: 'smooth' });
                        }}
                        className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C5852] hover:text-[#8B1E2D]"
                      >
                        Play Above
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>

      <NewsletterBand />
    </div>
  );
};

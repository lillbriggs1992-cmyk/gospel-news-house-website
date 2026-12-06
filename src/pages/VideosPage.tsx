import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate } from '../services/contentRepository';
import { VideoCategory, VideoEntry } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';
import { YouTubeEmbed } from '../components/YouTubeEmbed';

const VIDEO_CATS: ('All' | VideoCategory)[] = [
  'All',
  'Music Video',
  'Live Performance',
  'Interview',
  'Behind the Scenes',
  'Event Highlight',
];

export const VideosPage: React.FC = () => {
  const { data } = usePublication();
  const [filter, setFilter] = useState<'All' | VideoCategory>('All');
  const [selectedVideo, setSelectedVideo] = useState<VideoEntry | undefined>(data.videos[0]);

  const filtered = useMemo(() => {
    if (filter === 'All') return data.videos;
    return data.videos.filter((v) => v.category === filter);
  }, [data.videos, filter]);

  const active = selectedVideo && filtered.some((f) => f.id === selectedVideo.id)
    ? selectedVideo
    : filtered[0];

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            GNH Video Desk
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            Gospel Videos, Live Sessions &amp; Interviews
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Watch official music videos, sanctuary live recordings, studio interviews, and festival
            highlights.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {VIDEO_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  filter === cat
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </header>

        {/* Active Video Stage */}
        {active && (
          <div className="mt-8 bg-[#161513] text-[#FAF8F4] p-5 sm:p-8 border border-[#161513]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8">
                <YouTubeEmbed url={active.youtubeUrl} title={active.title} />
              </div>
              <div className="lg:col-span-4">
                <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#D7B36A]">
                  Now Playing · {active.category}
                </p>
                <h2 className="mt-2 font-editorial text-2xl sm:text-3xl font-bold leading-snug">
                  {active.title}
                </h2>
                <p className="mt-2 text-xs font-mono text-white/65">
                  {active.artistOrSubject} · {formatEditorialDate(active.publishedAt)} ·{' '}
                  {active.duration}
                </p>
                <p className="mt-4 text-sm text-white/80 leading-relaxed">{active.description}</p>
              </div>
            </div>
          </div>
        )}

        {/* Video Catalogue */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((vid) => {
            const isCurrent = active?.id === vid.id;
            return (
              <article
                key={vid.id}
                className={`bg-white border transition-colors ${
                  isCurrent ? 'border-[#8B1E2D]' : 'border-[#E4E0D8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVideo(vid);
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className="w-full text-left relative group block"
                >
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
                  <span className="absolute bottom-2 right-2 bg-[#161513] text-white px-2 py-0.5 text-[10px] font-mono">
                    {vid.duration}
                  </span>
                </button>
                <div className="p-4">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {vid.category} · {vid.artistOrSubject}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedVideo(vid)}
                    className="text-left mt-1 block"
                  >
                    <h3 className="font-editorial text-lg font-bold text-[#161513] hover:text-[#8B1E2D] leading-snug">
                      {vid.title}
                    </h3>
                  </button>
                  <p className="mt-1.5 text-xs text-[#5C5852] line-clamp-2">{vid.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

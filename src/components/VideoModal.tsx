import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { VideoEntry } from '../types';
import { YouTubeEmbed } from './YouTubeEmbed';

interface VideoModalProps {
  video: VideoEntry | null;
  onClose: () => void;
}

export const VideoModal: React.FC<VideoModalProps> = ({ video, onClose }) => {
  if (!video) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161513]/85 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#FAF8F4] border border-[#E4E0D8] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E0D8] pb-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D]">
              {video.category} · {video.artistOrSubject}
            </p>
            <h3 className="mt-1 font-editorial text-xl sm:text-2xl font-bold text-[#161513]">
              {video.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="p-2 border border-[#E4E0D8] bg-white text-[#161513] hover:border-[#161513]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <YouTubeEmbed
          url={video.youtubeUrl}
          title={video.title}
          thumbnailUrl={video.thumbnail}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#5C5852] leading-relaxed">{video.description}</p>
          <Link
            to={`/videos/${video.slug}`}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline shrink-0"
          >
            <span>Open Full Video Page</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

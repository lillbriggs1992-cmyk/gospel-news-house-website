import React from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { parseSafeVideoEmbed } from '../services/supabaseVideosService';

interface YouTubeEmbedProps {
  url: string;
  title: string;
  caption?: string;
  thumbnailUrl?: string;
}

export const YouTubeEmbed: React.FC<YouTubeEmbedProps> = ({
  url,
  title,
  caption,
  thumbnailUrl,
}) => {
  const parsed = parseSafeVideoEmbed(url);

  return (
    <figure className="my-6">
      <div className="relative w-full aspect-video bg-[#161513] border border-[#E4E0D8] overflow-hidden">
        {parsed.valid && parsed.embedUrl ? (
          <iframe
            src={parsed.embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        ) : parsed.valid && parsed.safeUrl ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#FAF8F4]">
            {thumbnailUrl && !thumbnailUrl.startsWith('artwork:') && (
              <img
                src={thumbnailUrl}
                alt={title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
            )}
            <div className="relative z-10 flex flex-col items-center">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D7B36A]">
                External Video Stream · {parsed.hostLabel || 'External Platform'}
              </span>
              <p className="mt-2 font-editorial text-xl sm:text-2xl font-bold max-w-lg leading-snug">
                {title}
              </p>
              <a
                href={parsed.safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 bg-[#8B1E2D] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#6E1522] transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Watch on {parsed.hostLabel || 'External Platform'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#FAF8F4]">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D7B36A]">
              Video Stream Unavailable
            </span>
            <p className="mt-2 font-editorial text-xl max-w-md">{title}</p>
            <p className="mt-2 text-xs text-white/70">
              No valid video URL is attached to this entry yet.
            </p>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 text-xs text-[#5C5852] border-b border-[#E4E0D8] pb-2">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export const SafeVideoPlayer = YouTubeEmbed;

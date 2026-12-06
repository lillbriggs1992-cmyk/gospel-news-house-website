import React from 'react';
import { extractYouTubeId } from '../services/contentRepository';

interface YouTubeEmbedProps {
  url: string;
  title: string;
  caption?: string;
}

export const YouTubeEmbed: React.FC<YouTubeEmbedProps> = ({ url, title, caption }) => {
  const videoId = extractYouTubeId(url);

  return (
    <figure className="my-6">
      <div className="relative w-full aspect-video bg-[#161513] border border-[#E4E0D8] overflow-hidden">
        {videoId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#FAF8F4]">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D7B36A]">
              Video Reference
            </span>
            <p className="mt-2 font-editorial text-xl max-w-md">{title}</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 border border-white/40 px-4 py-2 text-xs uppercase tracking-[0.12em] hover:bg-white hover:text-[#161513] transition-colors"
            >
              Open External Video Link
            </a>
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

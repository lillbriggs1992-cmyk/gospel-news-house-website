import { useEffect, useState } from 'react';
import { Eye, Pause, Play, Radio, Share2, X } from 'lucide-react';
import type { VideoItem } from '../types.ts';
import { MediaArtwork } from './MediaArtwork.tsx';
import { synthPreview } from '../utils/audioSynth.ts';

interface VideoTheaterModalProps {
  video: VideoItem | null;
  onClose: () => void;
}

function getEmbedUrl(rawUrl: string): { kind: 'video' | 'iframe' | 'session'; src: string } {
  if (!rawUrl || rawUrl.startsWith('gnh-session:')) {
    return { kind: 'session', src: rawUrl };
  }
  if (rawUrl.startsWith('blob:') || rawUrl.startsWith('/uploads/') || /\.(mp4|webm)(\?|$)/i.test(rawUrl)) {
    return { kind: 'video', src: rawUrl };
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { kind: 'session', src: '' };
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}?autoplay=1` };
      }
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.replace('/', '');
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}?autoplay=1` };
      }
    }
    if (parsed.hostname.includes('vimeo.com')) {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}?autoplay=1` };
      }
    }
  } catch {
    return { kind: 'session', src: '' };
  }
  return { kind: 'session', src: '' };
}

export function VideoTheaterModal({ video, onClose }: VideoTheaterModalProps) {
  const [sessionPlaying, setSessionPlaying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSessionPlaying(false);
    return () => {
      synthPreview.stop();
    };
  }, [video?.id]);

  useEffect(() => {
    if (!video) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        synthPreview.stop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [video, onClose]);

  if (!video) return null;

  const media = getEmbedUrl(video.videoUrl);

  const toggleSessionPlay = () => {
    if (sessionPlaying) {
      synthPreview.stop();
      setSessionPlaying(false);
    } else {
      synthPreview.setVolume(0.75);
      synthPreview.start(video.title.length + 1);
      setSessionPlaying(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={video.title}
      onClick={() => {
        synthPreview.stop();
        onClose();
      }}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-xl border border-neutral-800 bg-[#0B0B0C] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-mono text-[#D9A441]">
            <Radio className="h-3.5 w-3.5" />
            <span>GNH TV · {video.category}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              synthPreview.stop();
              onClose();
            }}
            aria-label="Close video player"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          {media.kind === 'video' && (
            <video src={media.src} controls autoPlay className="h-full w-full bg-black" />
          )}

          {media.kind === 'iframe' && (
            <iframe
              src={media.src}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          )}

          {media.kind === 'session' && (
            <div className="relative h-full w-full overflow-hidden">
              <MediaArtwork
                src={video.thumbnail}
                alt={video.title}
                title={video.title}
                aspectClass="h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/25 flex flex-col items-center justify-center p-6 text-center">
                <button
                  type="button"
                  onClick={toggleSessionPlay}
                  className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#D9A441] text-[#0B0B0C] shadow-lg hover:bg-[#E5B85C] transition-transform active:scale-95"
                  aria-label={sessionPlaying ? 'Pause session audio' : 'Play session audio'}
                >
                  {sessionPlaying ? (
                    <Pause className="h-7 w-7 fill-current" />
                  ) : (
                    <Play className="h-7 w-7 fill-current ml-1" />
                  )}
                </button>
                <p className="mt-4 text-xs font-mono uppercase tracking-wider text-[#D9A441]">
                  {sessionPlaying ? 'Now Playing GNH TV Session Audio' : 'GNH TV Stage Feature'} · {video.duration}
                </p>
                <p className="mt-1 max-w-lg text-xs text-neutral-300">
                  Upload a direct MP4/WebM or paste a YouTube URL in the Admin studio to stream full video here.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white headline-balance">
                {video.title}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                <span className="font-medium text-neutral-200">{video.artist}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Eye className="h-3.5 w-3.5" />
                  {video.views.toLocaleString()} views
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{video.duration}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3.5 py-2 text-xs font-medium text-neutral-200 hover:border-[#D9A441] hover:text-[#D9A441] transition-colors whitespace-nowrap shrink-0"
            >
              <Share2 className="h-3.5 w-3.5" />
              {copied ? 'Link Copied' : 'Share'}
            </button>
          </div>
          {video.description && (
            <p className="mt-4 text-sm leading-relaxed text-neutral-300 max-w-3xl">
              {video.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

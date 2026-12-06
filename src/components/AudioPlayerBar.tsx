import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { SongTrack } from '../types.ts';
import { MediaArtwork } from './MediaArtwork.tsx';
import { synthPreview } from '../utils/audioSynth.ts';

interface AudioPlayerBarProps {
  track: SongTrack | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onOpenLyrics: (song: SongTrack) => void;
  onOpenSong: (song: SongTrack) => void;
}

function parseDurationSeconds(duration: string): number {
  const parts = duration.split(':').map((n) => parseInt(n, 10));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 210;
}

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function AudioPlayerBar({
  track,
  isPlaying,
  onTogglePlay,
  onPrev,
  onNext,
  onClose,
  onOpenLyrics,
  onOpenSong,
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(210);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);

  const hasRealAudio = Boolean(track?.audioUrl && !track.audioUrl.startsWith('gnh-session:'));

  useEffect(() => {
    if (!track) {
      synthPreview.stop();
      return;
    }
    setCurrentTime(0);
    setDuration(parseDurationSeconds(track.duration));
  }, [track?.id]);

  useEffect(() => {
    if (!track) {
      synthPreview.stop();
      return;
    }

    if (hasRealAudio) {
      synthPreview.stop();
      const el = audioRef.current;
      if (!el) return;
      el.volume = muted ? 0 : volume;
      if (isPlaying) {
        el.play().catch(() => undefined);
      } else {
        el.pause();
      }
      return;
    }

    // Fallback harmonic preview for demo tracks without uploaded audio files
    if (isPlaying) {
      synthPreview.setVolume(muted ? 0 : volume);
      synthPreview.start(track.title.length);
    } else {
      synthPreview.stop();
    }

    return () => {
      synthPreview.stop();
    };
  }, [track?.id, isPlaying, hasRealAudio]);

  useEffect(() => {
    if (hasRealAudio && audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    } else {
      synthPreview.setVolume(muted ? 0 : volume);
    }
  }, [volume, muted, hasRealAudio]);

  useEffect(() => {
    if (!track || !isPlaying || hasRealAudio) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 1 >= duration) {
          onNext();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [track, isPlaying, hasRealAudio, duration, onNext]);

  if (!track) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 border-t border-neutral-800 bg-[#0B0B0C]/95 text-white backdrop-blur-md shadow-2xl"
      role="region"
      aria-label="Audio Player"
    >
      {hasRealAudio && (
        <audio
          ref={audioRef}
          src={track.audioUrl}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration && Number.isFinite(e.currentTarget.duration)) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onEnded={onNext}
        />
      )}

      {/* Top clickable progress line */}
      <div
        className="h-1 w-full bg-neutral-800 cursor-pointer group"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const target = ratio * duration;
          setCurrentTime(target);
          if (hasRealAudio && audioRef.current) {
            audioRef.current.currentTime = target;
          }
        }}
      >
        <div
          className="h-full bg-[#D9A441] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        {/* Track Info */}
        <button
          type="button"
          onClick={() => onOpenSong(track)}
          className="flex min-w-0 items-center gap-3 text-left hover:opacity-90 transition-opacity"
        >
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-neutral-800">
            <MediaArtwork
              src={track.coverImage}
              alt={track.title}
              title={track.title}
              className="h-full w-full"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{track.title}</p>
            <p className="truncate text-xs text-neutral-400">
              {track.artist}
              {track.featuring ? ` ft. ${track.featuring}` : ''}
            </p>
          </div>
        </button>

        {/* Playback Controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#D9A441] text-[#0B0B0C] hover:bg-[#E5B85C] transition-colors"
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <SkipForward className="h-4 w-4" />
          </button>
          <span className="hidden md:inline-block font-mono text-xs text-neutral-400 tabular-nums ml-2">
            {formatSeconds(currentTime)} / {formatSeconds(duration)}
          </span>
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {track.lyricsId && (
            <button
              type="button"
              onClick={() => onOpenLyrics(track)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded border border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:border-[#D9A441] hover:text-[#D9A441] transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              Lyrics
            </button>
          )}
          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="text-neutral-400 hover:text-white transition-colors"
            >
              {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(parseFloat(e.target.value));
              }}
              aria-label="Volume"
              className="w-20 accent-[#D9A441] cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              synthPreview.stop();
              onClose();
            }}
            aria-label="Close player"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

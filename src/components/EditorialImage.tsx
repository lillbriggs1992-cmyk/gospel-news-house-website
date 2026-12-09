import React, { useEffect, useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  eyebrow?: string;
  caption?: string;
  priority?: boolean;
}

const ARTWORK_THEMES: Record<
  string,
  { bg: string; accent: string; label: string; region: string }
> = {
  'artwork:choir-london': {
    bg: 'from-[#1E1C1A] via-[#2C2523] to-[#141311]',
    accent: '#C49A45',
    label: 'Diaspora Choir Dispatch',
    region: 'London & Manchester',
  },
  'artwork:brass-session': {
    bg: 'from-[#2A1418] via-[#481721] to-[#181414]',
    accent: '#E3B96A',
    label: 'Transatlantic Studio Notes',
    region: 'Atlanta · Lagos',
  },
  'artwork:editorial-press': {
    bg: 'from-[#1C1B19] via-[#282623] to-[#121110]',
    accent: '#8B1E2D',
    label: 'GNH Editorial Desk',
    region: 'Opinion & Standards',
  },
  'artwork:nairobi-candlelight': {
    bg: 'from-[#1E221D] via-[#2B3027] to-[#141613]',
    accent: '#D5B26E',
    label: 'Kilimani Evening Notes',
    region: 'Nairobi, Kenya',
  },
  'artwork:release-transatlantic': {
    bg: 'from-[#3D121B] via-[#661928] to-[#191414]',
    accent: '#F0CE89',
    label: 'Collaborative Release',
    region: 'USA / Nigeria',
  },
  'artwork:release-thames': {
    bg: 'from-[#1E232A] via-[#2D3540] to-[#15181C]',
    accent: '#D8B467',
    label: 'Album Review Plate',
    region: 'United Kingdom',
  },
  'artwork:artist-thames': {
    bg: 'from-[#20242A] via-[#323943] to-[#16181C]',
    accent: '#E5C67E',
    label: 'Artist Dossier',
    region: 'London, UK',
  },
  'artwork:artist-atlanta': {
    bg: 'from-[#2A1916] via-[#49251F] to-[#161312]',
    accent: '#E6BD6D',
    label: 'Artist Dossier',
    region: 'Atlanta, USA',
  },
  'artwork:event-london': {
    bg: 'from-[#1C1A19] via-[#3B1820] to-[#121111]',
    accent: '#E2BA6A',
    label: 'Events Calendar',
    region: 'Southbank, London',
  },
};

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  aspectClass = 'aspect-[16/10]',
  className = '',
  eyebrow,
  caption,
  priority = false,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const isArtwork = !src || src.startsWith('artwork:') || hasError;
  const theme = ARTWORK_THEMES[src] || {
    bg: 'from-[#1F1B1A] via-[#3A1920] to-[#141312]',
    accent: '#D7B36A',
    label: eyebrow || 'Gospel News House',
    region: 'Editorial Archive',
  };

  return (
    <figure className={`block ${className}`}>
      <div
        className={`relative w-full overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] ${aspectClass}`}
      >
        {isArtwork ? (
          <div
            className={`w-full h-full bg-gradient-to-br ${theme.bg} text-[#FAF8F4] p-5 sm:p-6 flex flex-col justify-between relative select-none`}
            role="img"
            aria-label={alt}
          >
            <div
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 80% 20%, rgba(229,198,126,0.45), transparent 55%)',
              }}
            />
            <div className="relative flex items-center justify-between border-b border-white/15 pb-2.5 text-[10px] font-mono uppercase tracking-[0.18em] text-white/75">
              <span>{theme.label}</span>
              <span style={{ color: theme.accent }}>GNH</span>
            </div>
            <div className="relative my-auto py-3">
              <p className="font-editorial text-lg sm:text-xl leading-snug text-[#FAF8F4] line-clamp-3">
                {alt}
              </p>
            </div>
            <div className="relative flex items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-mono uppercase tracking-[0.16em] text-white/65">
              <span>{theme.region}</span>
              <span>Editorial Plate</span>
            </div>
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 text-xs leading-relaxed text-[#5C5852] border-b border-[#E4E0D8] pb-2">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

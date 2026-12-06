import { useState } from 'react';
import { Disc3, Music2, Radio, Sparkles } from 'lucide-react';

interface MediaArtworkProps {
  src?: string;
  alt: string;
  title?: string;
  subtitle?: string;
  className?: string;
  aspectClass?: string;
}

export function MediaArtwork({
  src,
  alt,
  title,
  subtitle,
  className = '',
  aspectClass = 'aspect-square',
}: MediaArtworkProps) {
  const [failed, setFailed] = useState(false);

  const isArtworkKey = !src || src.startsWith('artwork:') || failed;

  if (!isArtworkKey && src) {
    return (
      <div className={`relative overflow-hidden bg-neutral-900 ${aspectClass} ${className}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const variant = src?.replace('artwork:', '') || 'gold-vinyl';

  const paletteMap: Record<string, { bg: string; accent: string; ink: string; icon: typeof Disc3 }> = {
    'gold-vinyl': {
      bg: 'from-[#14120E] via-[#1E1910] to-[#0B0B0C]',
      accent: 'text-[#D9A441] border-[#D9A441]/30',
      ink: 'text-white',
      icon: Disc3,
    },
    'ivory-hymn': {
      bg: 'from-[#F6F3EC] via-[#ECE5D5] to-[#DFD5BE]',
      accent: 'text-[#8C621B] border-[#8C621B]/25',
      ink: 'text-[#181612]',
      icon: Music2,
    },
    'crimson-choir': {
      bg: 'from-[#1C0D10] via-[#2C1216] to-[#11080A]',
      accent: 'text-[#E1A84E] border-[#E1A84E]/30',
      ink: 'text-white',
      icon: Radio,
    },
    'obsidian-wave': {
      bg: 'from-[#0F1115] via-[#191D24] to-[#090A0D]',
      accent: 'text-[#D9A441] border-[#D9A441]/25',
      ink: 'text-white',
      icon: Sparkles,
    },
  };

  const style = paletteMap[variant] || paletteMap['gold-vinyl'];
  const Icon = style.icon;

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br ${style.bg} p-4 ${aspectClass} ${className}`}
      role="img"
      aria-label={alt}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 200 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <circle cx="160" cy="40" r="88" fill="none" stroke="currentColor" strokeWidth="0.7" className={style.accent} />
        <circle cx="160" cy="40" r="60" fill="none" stroke="currentColor" strokeWidth="0.7" className={style.accent} />
        <circle cx="160" cy="40" r="32" fill="none" stroke="currentColor" strokeWidth="0.7" className={style.accent} />
      </svg>
      <div className={`relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider uppercase ${style.accent}`}>
        <span>GNH Edition</span>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className={`relative z-10 mt-auto ${style.ink}`}>
        {title && (
          <p className="font-display text-sm font-bold leading-snug line-clamp-2 headline-balance">
            {title}
          </p>
        )}
        {subtitle && (
          <p className="mt-0.5 text-xs opacity-75 truncate">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { ArtistRegion } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

const REGIONS: ('All' | ArtistRegion)[] = [
  'All',
  'West Africa',
  'Southern Africa',
  'East Africa',
  'UK & Europe',
  'North America',
];

export const ArtistsPage: React.FC = () => {
  const { data } = usePublication();
  const [region, setRegion] = useState<'All' | ArtistRegion>('All');

  const filtered = useMemo(() => {
    if (region === 'All') return data.artists;
    return data.artists.filter((a) => a.region === region);
  }, [data.artists, region]);

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Artist Discovery
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            African &amp; International Gospel Artists
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Editorial profiles, regional worship collectives, choral ensembles, and songwriters
            featured in Gospel News House.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {REGIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRegion(item)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  region === item
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </header>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((artist) => (
            <article
              key={artist.id}
              className="bg-white border border-[#E4E0D8] p-5 flex flex-col justify-between group"
            >
              <div>
                <Link to={`/artists/${artist.slug}`} className="block">
                  <EditorialImage
                    src={artist.photo}
                    alt={artist.name}
                    aspectClass="aspect-[4/3]"
                  />
                </Link>
                <p className="mt-4 text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                  {artist.city}, {artist.country} · {artist.region}
                </p>
                <Link to={`/artists/${artist.slug}`} className="block mt-1">
                  <h2 className="font-editorial text-2xl font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                    {artist.name}
                  </h2>
                </Link>
                <p className="mt-1 text-xs font-mono text-[#5C5852]">
                  {artist.genres.join(' · ')}
                </p>
                <p className="mt-3 text-sm text-[#5C5852] leading-relaxed">{artist.shortBio}</p>
              </div>
              <Link
                to={`/artists/${artist.slug}`}
                className="mt-5 pt-3 border-t border-[#E4E0D8] inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#161513] hover:text-[#8B1E2D]"
              >
                <span>Open Artist Dossier</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { sanitizeAdTargetUrl } from '../services/supabaseAdsService';
import { AdCampaign, AdSlotLocation } from '../types';

interface AdSlotProps {
  slot: AdSlotLocation;
  className?: string;
}

function isCampaignScheduledNow(ad: AdCampaign): boolean {
  if (!ad.active) return false;
  const todayStr = new Date().toISOString().slice(0, 10);
  if (ad.startDate && ad.startDate > todayStr) return false;
  if (ad.endDate && ad.endDate < todayStr) return false;
  return true;
}

export const AdSlot: React.FC<AdSlotProps> = ({ slot, className = '' }) => {
  const { data } = usePublication();
  const ad = data.ads.find((item) => item.slot === slot && isCampaignScheduledNow(item));

  if (!ad) return null;

  const safeTargetUrl = sanitizeAdTargetUrl(ad.targetUrl);
  const isExternal = safeTargetUrl.startsWith('http://') || safeTargetUrl.startsWith('https://');

  const ActionLink: React.FC<{ children: React.ReactNode; linkClass: string }> = ({
    children,
    linkClass,
  }) =>
    isExternal ? (
      <a
        href={safeTargetUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className={linkClass}
      >
        {children}
      </a>
    ) : (
      <Link to={safeTargetUrl} className={linkClass}>
        {children}
      </Link>
    );

  if (slot === 'header' || slot === 'footer') {
    return (
      <aside
        aria-label={`Advertisement: ${ad.name}`}
        className={`bg-[#F3EFE7] border border-[#E4E0D8] px-4 py-3 ${className}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {ad.imageUrl && (
              <ActionLink linkClass="w-24 sm:w-28 h-14 shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] block hover:opacity-90 transition-opacity">
                <img
                  src={ad.imageUrl}
                  alt={ad.headline}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </ActionLink>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#6E6961] mb-1">
                <span>Advertisement</span>
                <span>·</span>
                <span>{ad.advertiser}</span>
              </div>
              <p className="font-editorial text-sm sm:text-base font-semibold text-[#161513] leading-snug">
                {ad.headline}
              </p>
              {ad.copy && (
                <p className="text-xs text-[#5C5852] mt-0.5 line-clamp-1">{ad.copy}</p>
              )}
            </div>
          </div>
          <ActionLink linkClass="shrink-0 inline-flex items-center gap-1.5 border border-[#161513] bg-white px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#161513] hover:bg-[#8B1E2D] hover:text-white hover:border-[#8B1E2D] transition-colors">
            <span>{ad.ctaLabel}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </ActionLink>
        </div>
      </aside>
    );
  }

  if (slot === 'sidebar') {
    return (
      <aside
        aria-label={`Advertisement: ${ad.name}`}
        className={`bg-white border border-[#E4E0D8] p-5 ${className}`}
      >
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#6E6961] pb-2.5 border-b border-[#E4E0D8]">
          <span>Advertisement</span>
          <span>{ad.advertiser}</span>
        </div>
        {ad.imageUrl && (
          <ActionLink linkClass="mt-3 aspect-[16/9] overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] block hover:opacity-95 transition-opacity">
            <img
              src={ad.imageUrl}
              alt={ad.headline}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </ActionLink>
        )}
        <h3 className="mt-3 font-editorial text-lg font-semibold leading-snug text-[#161513]">
          {ad.headline}
        </h3>
        {ad.copy && <p className="mt-2 text-xs leading-relaxed text-[#5C5852]">{ad.copy}</p>}
        <ActionLink linkClass="mt-4 w-full inline-flex items-center justify-center gap-1.5 bg-[#161513] text-[#FAF8F4] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D] transition-colors">
          <span>{ad.ctaLabel}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </ActionLink>
      </aside>
    );
  }

  // home_editorial or in_article
  return (
    <aside
      aria-label={`Advertisement: ${ad.name}`}
      className={`bg-white border border-[#E4E0D8] border-t-2 border-t-[#8B1E2D] p-5 sm:p-6 ${className}`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 max-w-3xl">
          {ad.imageUrl && (
            <ActionLink linkClass="w-full sm:w-44 aspect-[16/10] shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] block hover:opacity-95 transition-opacity">
              <img
                src={ad.imageUrl}
                alt={ad.headline}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </ActionLink>
          )}
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#6E6961]">
              <span>Advertisement</span>
              <span>·</span>
              <span>{ad.advertiser}</span>
            </div>
            <h3 className="mt-1.5 font-editorial text-xl font-semibold text-[#161513] leading-snug">
              {ad.headline}
            </h3>
            {ad.copy && (
              <p className="mt-1.5 text-sm text-[#5C5852] leading-relaxed">{ad.copy}</p>
            )}
          </div>
        </div>
        <ActionLink linkClass="shrink-0 inline-flex items-center gap-2 bg-[#8B1E2D] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] transition-colors">
          <span>{ad.ctaLabel}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </ActionLink>
      </div>
    </aside>
  );
};

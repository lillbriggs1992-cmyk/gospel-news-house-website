import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  title,
  subtitle,
  actionLabel,
  actionTo,
}) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b-2 border-[#161513] mb-6">
    <div>
      <h2 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-[#161513] uppercase">
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-xs sm:text-sm text-[#5C5852]">{subtitle}</p>}
    </div>
    {actionLabel && actionTo && (
      <Link
        to={actionTo}
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#8B1E2D] hover:text-[#161513] transition-colors shrink-0"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    )}
  </div>
);

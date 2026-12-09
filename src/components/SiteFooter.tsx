import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Youtube, Facebook } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { AdSlot } from './AdSlot';
import { BrandLogo } from './MastheadHeader';

export const SiteFooter: React.FC = () => {
  const { data, subscribeNewsletter } = usePublication();
  const [quickEmail, setQuickEmail] = useState('');
  const [quickConfirmation, setQuickConfirmation] = useState<string | null>(null);

  const handleQuickSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEmail.trim() || !quickEmail.includes('@')) return;
    const res = subscribeNewsletter(quickEmail.trim());
    setQuickConfirmation(
      res.alreadySubscribed ? 'Already subscribed.' : 'Subscribed to GNH updates.',
    );
    setQuickEmail('');
  };

  return (
    <footer className="bg-[#FAF8F4] border-t border-[#161513]/20 mt-14">
      {/* Footer Ad Placement */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <AdSlot slot="footer" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#E4E0D8]">
          {/* Brand & Positioning */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/">
              <BrandLogo />
            </Link>
            <p className="text-sm text-[#5C5852] leading-relaxed max-w-md">
              Gospel News House (GNH) is an independent African and international gospel news and
              entertainment publication covering gospel music, artists, ministries, interviews,
              events, and community updates across Nigeria, Ghana, South Africa, Kenya, the UK, and
              the USA.
            </p>

            {/* Footer Mini Newsletter */}
            <form onSubmit={handleQuickSubscribe} className="pt-2 max-w-sm">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#161513] mb-2">
                Newsletter Signup
              </p>
              <div className="flex">
                <input
                  type="email"
                  required
                  value={quickEmail}
                  onChange={(e) => setQuickEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full bg-white border border-[#E4E0D8] px-3 py-2 text-xs text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
                />
                <button
                  type="submit"
                  className="bg-[#161513] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D] transition-colors shrink-0"
                >
                  Join
                </button>
              </div>
              {quickConfirmation && (
                <p className="mt-1.5 text-xs text-[#8B1E2D] font-medium">{quickConfirmation}</p>
              )}
            </form>
          </div>

          {/* Publication Sections */}
          <div className="md:col-span-2">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#161513] pb-2 border-b border-[#E4E0D8]">
              Sections
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#5C5852]">
              <li>
                <Link to="/news" className="hover:text-[#8B1E2D] transition-colors">
                  News
                </Link>
              </li>
              <li>
                <Link to="/music" className="hover:text-[#8B1E2D] transition-colors">
                  Gospel Music
                </Link>
              </li>
              <li>
                <Link to="/artists" className="hover:text-[#8B1E2D] transition-colors">
                  Artists
                </Link>
              </li>
              <li>
                <Link to="/interviews" className="hover:text-[#8B1E2D] transition-colors">
                  Interviews
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-[#8B1E2D] transition-colors">
                  Events &amp; Concerts
                </Link>
              </li>
              <li>
                <Link to="/videos" className="hover:text-[#8B1E2D] transition-colors">
                  Videos
                </Link>
              </li>
              <li>
                <Link to="/charts" className="hover:text-[#8B1E2D] transition-colors">
                  Gospel Charts
                </Link>
              </li>
            </ul>
          </div>

          {/* House & Commercial */}
          <div className="md:col-span-2">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#161513] pb-2 border-b border-[#E4E0D8]">
              Publication
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#5C5852]">
              <li>
                <Link to="/about" className="hover:text-[#8B1E2D] transition-colors">
                  About GNH
                </Link>
              </li>
              <li>
                <Link to="/authors" className="hover:text-[#8B1E2D] transition-colors">
                  Journalists &amp; Authors
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#8B1E2D] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/advertise" className="hover:text-[#8B1E2D] transition-colors">
                  Advertise With Us
                </Link>
              </li>
              <li>
                <Link to="/submit" className="hover:text-[#8B1E2D] transition-colors">
                  Submit a Story
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#8B1E2D] transition-colors font-medium text-[#161513]">
                  Admin Desk
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Social */}
          <div className="md:col-span-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#161513] pb-2 border-b border-[#E4E0D8]">
              Standards &amp; Follow
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#5C5852]">
              <li>
                <Link to="/policy/editorial" className="hover:text-[#8B1E2D] transition-colors">
                  Editorial Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/privacy" className="hover:text-[#8B1E2D] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/terms" className="hover:text-[#8B1E2D] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>

            <div className="mt-5 flex items-center gap-3">
              <a
                href={data.settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="p-2 border border-[#E4E0D8] bg-white text-[#161513] hover:border-[#8B1E2D] hover:text-[#8B1E2D] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={data.settings.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="p-2 border border-[#E4E0D8] bg-white text-[#161513] hover:border-[#8B1E2D] hover:text-[#8B1E2D] transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href={data.settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="p-2 border border-[#E4E0D8] bg-white text-[#161513] hover:border-[#8B1E2D] hover:text-[#8B1E2D] transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5C5852]">
          <p>© {new Date().getFullYear()} Gospel News House (GNH). All editorial rights reserved.</p>
          <p className="font-mono text-[11px]">
            Editorial Desk: {data.settings.editorialEmail} · Frontend Preview Mode
          </p>
        </div>
      </div>
    </footer>
  );
};

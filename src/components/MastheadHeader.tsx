import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, X, Youtube, Instagram, Facebook, Mail } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatMastheadDate } from '../services/contentRepository';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'News', to: '/news' },
  { label: 'Gospel Music', to: '/music' },
  { label: 'Artists', to: '/artists' },
  { label: 'Interviews', to: '/interviews' },
  { label: 'Events', to: '/events' },
  { label: 'Videos', to: '/videos' },
  { label: 'Gospel Charts', to: '/charts' },
];

export const BrandLogo: React.FC<{ inverted?: boolean }> = ({ inverted = false }) => (
  <span className="inline-flex items-center gap-3">
    <span className="w-10 h-10 sm:w-11 sm:h-11 bg-[#161513] border border-[#C49A45]/50 overflow-hidden shrink-0 flex items-center justify-center">
      <img
        src="/assets/aistudio/IMG-20261206-WA0006_f8d20205.jpg"
        alt="Gospel News House GNH Emblem"
        className="w-full h-full object-cover"
      />
    </span>
    <span className="flex flex-col leading-none">
      <span
        className={`font-editorial text-lg sm:text-2xl font-bold tracking-tight ${
          inverted ? 'text-[#FAF8F4]' : 'text-[#161513]'
        }`}
      >
        GOSPEL NEWS HOUSE
      </span>
      <span
        className={`mt-1 text-[10px] font-mono uppercase tracking-[0.22em] ${
          inverted ? 'text-[#D7B36A]' : 'text-[#8B1E2D]'
        }`}
      >
        GNH · Faith, Music &amp; Culture
      </span>
    </span>
  </span>
);

export const MastheadHeader: React.FC = () => {
  const { data } = usePublication();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubscribeClick = () => {
    const el = document.getElementById('newsletter');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/#newsletter');
    }
    setMobileOpen(false);
  };

  return (
    <>
      {/* Slim Top Information Bar */}
      <div className="bg-[#161513] text-[#FAF8F4] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono uppercase tracking-[0.12em] text-[#D7B36A] shrink-0">
              {formatMastheadDate()}
            </span>
            <span className="hidden md:inline text-white/35">|</span>
            <span className="hidden md:inline text-white/80 truncate">
              {data.settings.tagline}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <Link
              to="/submit"
              className="hidden sm:inline text-white/80 hover:text-white transition-colors"
            >
              Submit a Story
            </Link>
            <Link
              to="/advertise"
              className="hidden sm:inline text-white/80 hover:text-white transition-colors"
            >
              Advertise
            </Link>
            <Link
              to="/admin"
              className="font-mono uppercase tracking-[0.12em] text-[#D7B36A] hover:text-white transition-colors"
            >
              Admin
            </Link>
            <span className="hidden sm:inline text-white/25">|</span>
            <div className="hidden sm:flex items-center gap-2.5 text-white/75">
              <a
                href={data.settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GNH on Instagram"
                className="hover:text-white transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
              </a>
              <a
                href={data.settings.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GNH on YouTube"
                className="hover:text-white transition-colors"
              >
                <Youtube className="w-3.5 h-3.5" />
              </a>
              <a
                href={data.settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GNH on Facebook"
                className="hover:text-white transition-colors"
              >
                <Facebook className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Main Header & Navigation */}
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/98 backdrop-blur-[2px] border-b border-[#161513]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Brand Row */}
          <div className="h-16 sm:h-[72px] flex items-center justify-between gap-4 border-b border-[#E4E0D8]">
            <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
              <BrandLogo />
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Desktop Social Icons */}
              <div className="hidden lg:flex items-center gap-2 mr-1 text-[#5C5852]">
                <a
                  href={data.settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="p-1.5 hover:text-[#8B1E2D] transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href={data.settings.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="p-1.5 hover:text-[#8B1E2D] transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
                <a
                  href={data.settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="p-1.5 hover:text-[#8B1E2D] transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              </div>

              {/* Search Toggle */}
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Toggle search"
                className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-medium text-[#161513] hover:border-[#161513] transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Search</span>
              </button>

              {/* Subscribe Button */}
              <button
                type="button"
                onClick={handleSubscribeClick}
                className="hidden sm:inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Subscribe</span>
              </button>

              {/* Mobile Hamburger */}
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="lg:hidden p-2 border border-[#E4E0D8] bg-white text-[#161513]"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Search Bar Drawer */}
          {searchOpen && (
            <form
              onSubmit={handleSearchSubmit}
              className="py-3 border-b border-[#E4E0D8] flex items-center gap-2 bg-[#FAF8F4]"
            >
              <Search className="w-4 h-4 text-[#5C5852] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles, gospel artists, music releases, events or keywords..."
                className="w-full bg-white border border-[#E4E0D8] px-3 py-2 text-sm text-[#161513] focus:outline-none focus:border-[#8B1E2D]"
              />
              <button
                type="submit"
                className="shrink-0 bg-[#161513] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D] transition-colors"
              >
                Find
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-2 text-[#5C5852] hover:text-[#161513]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Desktop Single-Line Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center justify-between h-11"
          >
            <div className="flex items-center gap-6 overflow-x-auto">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap py-2.5 border-b-2 transition-colors ${
                      isActive
                        ? 'border-[#8B1E2D] text-[#8B1E2D]'
                        : 'border-transparent text-[#161513] hover:text-[#8B1E2D]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-[#5C5852]">
              <Link to="/submit" className="hover:text-[#8B1E2D] transition-colors whitespace-nowrap">
                Submit Release
              </Link>
              <Link to="/advertise" className="hover:text-[#8B1E2D] transition-colors whitespace-nowrap">
                Advertise
              </Link>
            </div>
          </nav>

          {/* Mobile Drawer */}
          {mobileOpen && (
            <nav
              aria-label="Mobile navigation"
              className="lg:hidden py-4 border-b border-[#E4E0D8] space-y-1 bg-[#FAF8F4]"
            >
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] border-b border-[#E4E0D8]/60 ${
                      isActive ? 'text-[#8B1E2D] bg-white' : 'text-[#161513]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-3 flex flex-wrap gap-2 px-2">
                <button
                  type="button"
                  onClick={handleSubscribeClick}
                  className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
                >
                  Subscribe
                </button>
                <Link
                  to="/submit"
                  onClick={() => setMobileOpen(false)}
                  className="border border-[#161513] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
                >
                  Submit Story
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="border border-[#E4E0D8] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
                >
                  Admin
                </Link>
              </div>
            </nav>
          )}
        </div>
      </header>
    </>
  );
};

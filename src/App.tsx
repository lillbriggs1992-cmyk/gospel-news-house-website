import React, { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { PublicationProvider } from './context/PublicationContext';
import { MastheadHeader } from './components/MastheadHeader';
import { BreakingTicker } from './components/BreakingTicker';
import { SiteFooter } from './components/SiteFooter';
import { HomePage } from './pages/HomePage';
import { ArticlePage } from './pages/ArticlePage';
import { CategoryPage } from './pages/CategoryPage';
import { MusicPage } from './pages/MusicPage';
import { ReleaseDetailPage } from './pages/ReleaseDetailPage';
import { ArtistsPage } from './pages/ArtistsPage';
import { ArtistDetailPage } from './pages/ArtistDetailPage';
import { AuthorsPage } from './pages/AuthorsPage';
import { AuthorDetailPage } from './pages/AuthorDetailPage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { VideosPage } from './pages/VideosPage';
import { VideoDetailPage } from './pages/VideoDetailPage';
import { ChartsPage } from './pages/ChartsPage';
import { SearchPage } from './pages/SearchPage';
import { AdvertisePage } from './pages/AdvertisePage';
import { SubmitStoryPage } from './pages/SubmitStoryPage';
import { EditorialInfoPage } from './pages/EditorialInfoPage';
import { AdminPage } from './pages/AdminPage';

const ScrollManager: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
};

const NotFoundPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 py-20 text-center">
    <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">404</p>
    <h1 className="mt-2 font-editorial text-4xl font-bold text-[#161513]">Page Not Found</h1>
    <p className="mt-3 text-sm text-[#5C5852]">
      The section or story you requested could not be found in the Gospel News House archive.
    </p>
    <Link
      to="/"
      className="mt-6 inline-block bg-[#161513] text-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#8B1E2D]"
    >
      Back to Front Page
    </Link>
  </div>
);

export default function App() {
  return (
    <PublicationProvider>
      <ScrollManager />
      <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#161513]">
        <MastheadHeader />
        <BreakingTicker />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/news" element={<CategoryPage forcedSlug="all" />} />
            <Route path="/interviews" element={<CategoryPage forcedSlug="interviews" />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/article/:slug" element={<ArticlePage />} />
            <Route path="/music" element={<MusicPage />} />
            <Route path="/music/:slug" element={<ReleaseDetailPage />} />
            <Route path="/artists" element={<ArtistsPage />} />
            <Route path="/artists/:slug" element={<ArtistDetailPage />} />
            <Route path="/authors" element={<AuthorsPage />} />
            <Route path="/authors/:slug" element={<AuthorDetailPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:slug" element={<EventDetailPage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/videos/:slug" element={<VideoDetailPage />} />
            <Route path="/charts" element={<ChartsPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/advertise" element={<AdvertisePage />} />
            <Route path="/submit" element={<SubmitStoryPage />} />
            <Route path="/about" element={<EditorialInfoPage variant="about" />} />
            <Route path="/contact" element={<EditorialInfoPage variant="contact" />} />
            <Route
              path="/policy/editorial"
              element={<EditorialInfoPage variant="editorial" />}
            />
            <Route path="/policy/privacy" element={<EditorialInfoPage variant="privacy" />} />
            <Route path="/policy/terms" element={<EditorialInfoPage variant="terms" />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <SiteFooter />
      </div>
    </PublicationProvider>
  );
}

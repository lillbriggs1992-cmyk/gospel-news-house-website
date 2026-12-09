import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Globe } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate, slugify } from '../services/contentRepository';
import {
  matchArticleToAuthor,
  sanitizeAuthorUrl,
} from '../services/supabaseAuthorsService';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

export const AuthorDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { authorsDirectory, publishedArticles } = usePublication();
  const [photoFailed, setPhotoFailed] = useState(false);

  const author = useMemo(() => {
    if (!slug) return undefined;
    const normalized = slug.trim().toLowerCase();
    return authorsDirectory.find(
      (au) =>
        au.slug.toLowerCase() === normalized ||
        au.id.toLowerCase() === normalized ||
        slugify(au.name) === normalized,
    );
  }, [authorsDirectory, slug]);

  useEffect(() => {
    setPhotoFailed(false);
  }, [author?.id, author?.photo]);

  const authorArticles = useMemo(() => {
    if (!author) return [];
    // publishedArticles strictly contains status === 'published' (excludes drafts, scheduled, archived)
    return publishedArticles.filter((article) => matchArticleToAuthor(article, author));
  }, [author, publishedArticles]);

  useEffect(() => {
    if (!author) return;
    const prevTitle = document.title;
    document.title = `${author.name} — Journalist Profile | Gospel News House`;
    return () => {
      document.title = prevTitle;
    };
  }, [author]);

  if (!author) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
          Newsroom Archive
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-bold text-[#161513]">
          Journalist Profile Not Found
        </h1>
        <p className="mt-3 text-sm text-[#5C5852]">
          The requested contributor dossier could not be located in the Gospel News House directory.
        </p>
        <Link
          to="/authors"
          className="mt-6 inline-flex items-center gap-2 bg-[#161513] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Journalists &amp; Authors</span>
        </Link>
      </div>
    );
  }

  const officialWebsite = sanitizeAuthorUrl(author.socialLinks?.website);
  const socialLinks = [
    { key: 'x', label: 'X / Twitter', url: sanitizeAuthorUrl(author.socialLinks?.x) },
    { key: 'instagram', label: 'Instagram', url: sanitizeAuthorUrl(author.socialLinks?.instagram) },
    { key: 'facebook', label: 'Facebook', url: sanitizeAuthorUrl(author.socialLinks?.facebook) },
    { key: 'linkedin', label: 'LinkedIn', url: sanitizeAuthorUrl(author.socialLinks?.linkedin) },
    { key: 'youtube', label: 'YouTube', url: sanitizeAuthorUrl(author.socialLinks?.youtube) },
  ].filter((item): item is { key: string; label: string; url: string } => Boolean(item.url));

  const showPhoto = Boolean(author.photo && !author.photo.startsWith('artwork:') && !photoFailed);

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/authors"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852] hover:text-[#8B1E2D]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Journalists &amp; Authors</span>
        </Link>

        {/* Journalist Masthead Dossier */}
        <header className="mt-6 bg-white border border-[#E4E0D8] border-t-2 border-t-[#161513] p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-start gap-6 sm:gap-8">
            <div className="w-32 h-32 sm:w-40 sm:h-40 shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] flex items-center justify-center">
              {showPhoto ? (
                <img
                  src={author.photo}
                  alt={author.name}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-editorial text-4xl font-bold text-[#5C5852]">
                  {author.name.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D] font-semibold">
                {author.role} · {author.country} ·{' '}
                <span className="tabular-nums">
                  {authorArticles.length} Published{' '}
                  {authorArticles.length === 1 ? 'Article' : 'Articles'}
                </span>
              </p>

              <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513] headline-balance">
                {author.name}
              </h1>

              <p className="mt-4 text-base text-[#22201D] leading-relaxed max-w-3xl">
                {author.bio}
              </p>

              {(officialWebsite || socialLinks.length > 0) && (
                <div className="mt-6 pt-5 border-t border-[#E4E0D8] flex flex-wrap gap-2.5 text-xs font-mono uppercase tracking-[0.12em]">
                  {officialWebsite && (
                    <a
                      href={officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[#161513] text-white border border-[#161513] px-3.5 py-2 hover:bg-[#8B1E2D] hover:border-[#8B1E2D] transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {socialLinks.map((social) => (
                    <a
                      key={social.key}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-[#E4E0D8] bg-[#FAF8F4] px-3.5 py-2 text-[#161513] hover:border-[#161513] transition-colors"
                    >
                      <span>{social.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Published Articles Archive */}
        <section className="mt-10">
          <div className="pb-3 border-b-2 border-[#161513] flex items-baseline justify-between gap-4">
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#161513]">
              Published Reporting by {author.name}
            </h2>
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852] tabular-nums shrink-0">
              {authorArticles.length} {authorArticles.length === 1 ? 'Story' : 'Stories'}
            </span>
          </div>

          {authorArticles.length === 0 ? (
            <div className="mt-6 bg-white border border-[#E4E0D8] p-8 text-center">
              <p className="font-editorial text-xl text-[#161513]">
                No published articles archived under this byline yet.
              </p>
              <Link
                to="/news"
                className="mt-3 inline-block text-xs font-mono uppercase tracking-[0.14em] text-[#8B1E2D] underline"
              >
                Browse Latest Gospel News
              </Link>
            </div>
          ) : (
            <div className="mt-6 divide-y divide-[#E4E0D8] bg-white border border-[#E4E0D8] px-5 sm:px-6">
              {authorArticles.map((article) => (
                <article key={article.id} className="py-6 group">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    <Link to={`/article/${article.slug}`} className="md:col-span-4 block">
                      <EditorialImage
                        src={article.featuredImage}
                        alt={article.title}
                        aspectClass="aspect-[16/10]"
                      />
                    </Link>

                    <div className="md:col-span-8">
                      <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                        <Link
                          to={`/category/${article.categorySlug}`}
                          className="text-[#8B1E2D] font-semibold hover:underline"
                        >
                          {article.categoryName}
                        </Link>{' '}
                        · Published {formatEditorialDate(article.publishedAt)} ·{' '}
                        {article.readTimeMinutes} min read
                      </p>

                      <Link to={`/article/${article.slug}`} className="block mt-1.5">
                        <h3 className="font-editorial text-2xl font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors leading-snug">
                          {article.title}
                        </h3>
                      </Link>

                      <p className="mt-2 text-sm text-[#5C5852] leading-relaxed">
                        {article.excerpt}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>

      <NewsletterBand />
    </div>
  );
};

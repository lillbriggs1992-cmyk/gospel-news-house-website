import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Copy, Share2 } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate, slugify } from '../services/contentRepository';
import { resolveAuthorForArticle } from '../services/supabaseAuthorsService';
import { parseCleanHtmlToBlocks } from '../utils/articleContent';
import { AdSlot } from '../components/AdSlot';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';
import { RichText } from '../components/RichText';
import { YouTubeEmbed } from '../components/YouTubeEmbed';

export const ArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { publishedArticles, data, authorsDirectory, supabaseArticlesState } = usePublication();
  const [copied, setCopied] = useState(false);

  const articleIndex = publishedArticles.findIndex((a) => a.slug === slug);
  const article = articleIndex >= 0 ? publishedArticles[articleIndex] : undefined;

  const matchedAuthor = useMemo(
    () => (article ? resolveAuthorForArticle(article, authorsDirectory) : undefined),
    [article, authorsDirectory],
  );
  const resolvedAuthorName = matchedAuthor?.name || article?.authorName || 'GNH Editorial Desk';
  const resolvedAuthorRole = matchedAuthor?.role || article?.authorRole || 'Staff Correspondent';
  const resolvedAuthorBio = matchedAuthor?.bio || article?.authorBio || '';
  const resolvedAuthorPhoto = matchedAuthor?.photo || article?.authorImage;
  const resolvedAuthorSlug =
    matchedAuthor?.slug ||
    article?.authorSlug ||
    slugify(resolvedAuthorName) ||
    'editorial-desk';

  const renderedBlocks = useMemo(() => {
    if (!article) return [];
    if (article.blocks && article.blocks.length > 0) return article.blocks;
    if (article.contentHtml) return parseCleanHtmlToBlocks(article.contentHtml);
    return [];
  }, [article]);

  useEffect(() => {
    if (!article) return;
    void supabaseArticlesState.recordArticleView(article);
    // Record at most once per viewed article ID
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article?.id]);

  useEffect(() => {
    if (!article) return;
    const prevTitle = document.title;
    const seoTitle = `${article.seoTitle || article.title} | Gospel News House`;
    const seoDescription = article.seoDescription || article.excerpt || article.subtitle;

    document.title = seoTitle;

    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') ?? null;
    if (metaDesc && seoDescription) {
      metaDesc.setAttribute('content', seoDescription);
    }

    const ogTitle = document.querySelector('meta[property="og:title"]');
    const prevOgTitle = ogTitle?.getAttribute('content') ?? null;
    if (ogTitle) {
      ogTitle.setAttribute('content', seoTitle);
    }

    const ogDesc = document.querySelector('meta[property="og:description"]');
    const prevOgDesc = ogDesc?.getAttribute('content') ?? null;
    if (ogDesc && seoDescription) {
      ogDesc.setAttribute('content', seoDescription);
    }

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc !== null) metaDesc.setAttribute('content', prevDesc);
      if (ogTitle && prevOgTitle !== null) ogTitle.setAttribute('content', prevOgTitle);
      if (ogDesc && prevOgDesc !== null) ogDesc.setAttribute('content', prevOgDesc);
    };
  }, [article]);

  const previousArticle =
    articleIndex >= 0 && articleIndex + 1 < publishedArticles.length
      ? publishedArticles[articleIndex + 1]
      : undefined;
  const nextArticle = articleIndex > 0 ? publishedArticles[articleIndex - 1] : undefined;

  const relatedStories = useMemo(() => {
    if (!article) return [];
    return publishedArticles
      .filter((a) => a.id !== article.id && a.categorySlug === article.categorySlug)
      .slice(0, 3);
  }, [article, publishedArticles]);

  const moreFromAuthor = useMemo(() => {
    if (!article) return [];
    return publishedArticles
      .filter((a) => a.id !== article.id && a.authorName === article.authorName)
      .slice(0, 3);
  }, [article, publishedArticles]);

  const relatedArtists = useMemo(() => {
    if (!article?.relatedArtistSlugs?.length) return [];
    return data.artists.filter((ar) => article.relatedArtistSlugs?.includes(ar.slug));
  }, [article, data.artists]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
          Article Not Found
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-bold text-[#161513]">
          This story is unavailable or still in editorial draft.
        </h1>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 bg-[#161513] text-white px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Front Page</span>
        </Link>
      </div>
    );
  }

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(article.title);
  const splitAfterBlock = Math.max(1, Math.floor(renderedBlocks.length / 2));

  return (
    <div>
      <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header Column */}
        <header className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852]">
            <Link
              to={`/category/${article.categorySlug}`}
              className="text-[#8B1E2D] font-semibold hover:underline"
            >
              {article.categoryName}
            </Link>
            <span>·</span>
            <span>{article.readTimeMinutes} min read</span>
            {(article.viewCount ?? 0) > 0 && (
              <>
                <span>·</span>
                <span>{article.viewCount} views</span>
              </>
            )}
          </div>

          <h1 className="mt-3 font-editorial text-3xl sm:text-5xl font-bold leading-[1.1] tracking-tight text-[#161513] headline-balance">
            {article.title}
          </h1>

          {article.subtitle && (
            <p className="mt-4 text-lg sm:text-xl text-[#43403B] leading-relaxed">
              {article.subtitle}
            </p>
          )}

          {/* Author & Dates Row */}
          <div className="mt-6 pt-5 border-t border-b border-[#E4E0D8] py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                to={`/authors/${resolvedAuthorSlug}`}
                className="w-10 h-10 overflow-hidden border border-[#E4E0D8] bg-[#ECE7DD] shrink-0 flex items-center justify-center hover:border-[#8B1E2D] transition-colors"
              >
                {resolvedAuthorPhoto && !resolvedAuthorPhoto.startsWith('artwork:') ? (
                  <img
                    src={resolvedAuthorPhoto}
                    alt={resolvedAuthorName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-editorial text-sm font-bold text-[#5C5852]">
                    {resolvedAuthorName.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </Link>
              <div>
                <p className="text-sm font-semibold text-[#161513]">
                  By{' '}
                  <Link
                    to={`/authors/${resolvedAuthorSlug}`}
                    className="hover:text-[#8B1E2D] underline underline-offset-4 decoration-[#E4E0D8]"
                  >
                    {resolvedAuthorName}
                  </Link>{' '}
                  <span className="font-normal text-[#5C5852]">— {resolvedAuthorRole}</span>
                </p>
                <p className="mt-1 text-xs font-mono text-[#5C5852]">
                  Published {formatEditorialDate(article.publishedAt)}
                  {article.updatedAt ? ` · Updated ${formatEditorialDate(article.updatedAt)}` : ''}
                </p>
              </div>
            </div>

            {/* Social Sharing */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-[#5C5852] font-mono uppercase tracking-[0.12em] mr-1">
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-3 py-1.5 hover:border-[#161513] transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#8B1E2D]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
              <a
                href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#E4E0D8] bg-white px-3 py-1.5 hover:border-[#161513] transition-colors"
              >
                X / Twitter
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#E4E0D8] bg-white px-3 py-1.5 hover:border-[#161513] transition-colors"
              >
                Facebook
              </a>
              <a
                href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-[#E4E0D8] bg-white px-3 py-1.5 hover:border-[#161513] transition-colors"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </header>

        {/* Body + Sidebar Grid */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8">
            <EditorialImage
              src={article.featuredImage}
              alt={article.title}
              aspectClass="aspect-[16/10]"
              caption={article.featuredImageCaption}
              priority
            />

            {/* Article Body Blocks */}
            <div className="mt-8 space-y-6 text-base sm:text-[17px] leading-[1.75] text-[#22201D]">
              {renderedBlocks.map((block, index) => (
                <React.Fragment key={index}>
                  {index === splitAfterBlock && (
                    <div className="my-8">
                      <AdSlot slot="in_article" />
                    </div>
                  )}

                  {block.type === 'paragraph' && (
                    <p>
                      <RichText text={block.text} />
                    </p>
                  )}

                  {block.type === 'subheading' && (
                    <h2 className="pt-4 font-editorial text-2xl sm:text-3xl font-bold text-[#161513] leading-snug">
                      <RichText text={block.text} />
                    </h2>
                  )}

                  {block.type === 'subheading_h3' && (
                    <h3 className="pt-3 font-editorial text-xl sm:text-2xl font-bold text-[#161513] leading-snug">
                      <RichText text={block.text} />
                    </h3>
                  )}

                  {block.type === 'quote' && (
                    <blockquote className="my-6 bg-white border-t-2 border-b border-[#8B1E2D] border-b-[#E4E0D8] px-6 py-5">
                      <p className="font-editorial text-xl sm:text-2xl italic text-[#161513] leading-relaxed">
                        “<RichText text={block.text} />”
                      </p>
                      {block.attribution && (
                        <footer className="mt-2 text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                          — {block.attribution}
                        </footer>
                      )}
                    </blockquote>
                  )}

                  {block.type === 'bullet_list' && (
                    <ul className="space-y-2.5 pl-5 list-disc marker:text-[#8B1E2D]">
                      {block.items.map((item, i) => (
                        <li key={i}>
                          <RichText text={item} />
                        </li>
                      ))}
                    </ul>
                  )}

                  {block.type === 'ordered_list' && (
                    <ol className="space-y-2.5 pl-6 list-decimal marker:text-[#8B1E2D] marker:font-mono">
                      {block.items.map((item, i) => (
                        <li key={i}>
                          <RichText text={item} />
                        </li>
                      ))}
                    </ol>
                  )}

                  {block.type === 'image' && (
                    <div className="my-7">
                      <EditorialImage
                        src={block.url}
                        alt={block.caption || article.title}
                        aspectClass="aspect-[16/10]"
                        caption={block.caption}
                      />
                    </div>
                  )}

                  {block.type === 'youtube' && (
                    <YouTubeEmbed
                      url={block.url}
                      title={block.caption || article.title}
                      caption={block.caption}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Tags */}
            {article.tags.length > 0 && (
              <div className="mt-10 pt-5 border-t border-[#E4E0D8] flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                <span className="text-[#161513] font-semibold mr-1">Topics:</span>
                {article.tags.map((tag, idx) => (
                  <React.Fragment key={tag}>
                    <Link
                      to={`/search?q=${encodeURIComponent(tag)}`}
                      className="hover:text-[#8B1E2D] underline underline-offset-4 decoration-[#E4E0D8]"
                    >
                      {tag}
                    </Link>
                    {idx < article.tags.length - 1 && <span>·</span>}
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Author Box */}
            <section className="mt-8 bg-white border border-[#E4E0D8] p-6 flex items-start gap-4">
              <Link
                to={`/authors/${resolvedAuthorSlug}`}
                className="w-14 h-14 overflow-hidden border border-[#E4E0D8] bg-[#ECE7DD] shrink-0 flex items-center justify-center hover:border-[#8B1E2D] transition-colors"
              >
                {resolvedAuthorPhoto && !resolvedAuthorPhoto.startsWith('artwork:') ? (
                  <img
                    src={resolvedAuthorPhoto}
                    alt={resolvedAuthorName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-editorial text-xl font-bold text-[#5C5852]">
                    {resolvedAuthorName.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </Link>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D]">
                  About the Writer
                </p>
                <h3 className="mt-1 font-editorial text-xl font-bold text-[#161513]">
                  <Link
                    to={`/authors/${resolvedAuthorSlug}`}
                    className="hover:text-[#8B1E2D] transition-colors"
                  >
                    {resolvedAuthorName}
                  </Link>
                </h3>
                <p className="text-xs font-mono text-[#5C5852]">
                  {resolvedAuthorRole}
                  {matchedAuthor?.country ? ` · ${matchedAuthor.country}` : ''}
                </p>
                <p className="mt-2.5 text-sm text-[#5C5852] leading-relaxed">{resolvedAuthorBio}</p>
                <Link
                  to={`/authors/${resolvedAuthorSlug}`}
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-[0.12em] text-[#8B1E2D] hover:underline"
                >
                  <span>View Author Profile &amp; Articles</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </section>

            {/* Previous / Next Navigation */}
            <nav
              aria-label="Article navigation"
              className="mt-8 pt-6 border-t-2 border-[#161513] grid grid-cols-1 sm:grid-cols-2 gap-6"
            >
              <div>
                {previousArticle && (
                  <Link to={`/article/${previousArticle.slug}`} className="group block">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Previous Story</span>
                    </span>
                    <p className="mt-1 font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                      {previousArticle.title}
                    </p>
                  </Link>
                )}
              </div>
              <div className="sm:text-right">
                {nextArticle && (
                  <Link to={`/article/${nextArticle.slug}`} className="group block">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                      <span>Next Story</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    <p className="mt-1 font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors">
                      {nextArticle.title}
                    </p>
                  </Link>
                )}
              </div>
            </nav>
          </div>

          {/* Article Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <AdSlot slot="sidebar" />

            {relatedArtists.length > 0 && (
              <div className="bg-white border border-[#E4E0D8] p-5">
                <h3 className="font-editorial text-lg font-bold text-[#161513] pb-2 border-b border-[#161513]">
                  Featured Artists in This Story
                </h3>
                <div className="mt-3 space-y-3">
                  {relatedArtists.map((ar) => (
                    <Link
                      key={ar.id}
                      to={`/artists/${ar.slug}`}
                      className="block pb-3 border-b border-[#E4E0D8] last:border-b-0 last:pb-0 group"
                    >
                      <p className="text-sm font-bold text-[#161513] group-hover:text-[#8B1E2D]">
                        {ar.name}
                      </p>
                      <p className="text-xs text-[#5C5852]">
                        {ar.city}, {ar.country}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {moreFromAuthor.length > 0 && (
              <div className="bg-white border border-[#E4E0D8] p-5">
                <h3 className="font-editorial text-lg font-bold text-[#161513] pb-2 border-b border-[#161513]">
                  <Link
                    to={`/authors/${resolvedAuthorSlug}`}
                    className="hover:text-[#8B1E2D] transition-colors"
                  >
                    More From {resolvedAuthorName}
                  </Link>
                </h3>
                <ul className="mt-3 divide-y divide-[#E4E0D8]">
                  {moreFromAuthor.map((story) => (
                    <li key={story.id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        to={`/article/${story.slug}`}
                        className="font-editorial text-base font-bold text-[#161513] hover:text-[#8B1E2D] block leading-snug"
                      >
                        {story.title}
                      </Link>
                      <p className="mt-1 text-[11px] font-mono text-[#5C5852]">
                        {formatEditorialDate(story.publishedAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>

        {/* Related Stories */}
        {relatedStories.length > 0 && (
          <section className="mt-14 pt-8 border-t-2 border-[#161513]">
            <h2 className="font-editorial text-2xl font-bold uppercase text-[#161513] mb-6">
              Related Stories in {article.categoryName}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedStories.map((rel) => (
                <article key={rel.id} className="bg-white border border-[#E4E0D8] p-4 group">
                  <Link to={`/article/${rel.slug}`} className="block">
                    <EditorialImage
                      src={rel.featuredImage}
                      alt={rel.title}
                      aspectClass="aspect-[16/10]"
                    />
                  </Link>
                  <p className="mt-3 text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                    {rel.categoryName} · {formatEditorialDate(rel.publishedAt)}
                  </p>
                  <Link to={`/article/${rel.slug}`} className="block mt-1">
                    <h3 className="font-editorial text-lg font-bold text-[#161513] group-hover:text-[#8B1E2D] leading-snug">
                      {rel.title}
                    </h3>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}
      </article>

      <NewsletterBand />
    </div>
  );
};

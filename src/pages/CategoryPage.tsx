import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePublication } from '../context/PublicationContext';
import { formatEditorialDate, slugify } from '../services/contentRepository';
import { resolveAuthorForArticle } from '../services/supabaseAuthorsService';
import { AdSlot } from '../components/AdSlot';
import { EditorialImage } from '../components/EditorialImage';
import { NewsletterBand } from '../components/NewsletterBand';

export const CategoryPage: React.FC<{ forcedSlug?: string }> = ({ forcedSlug }) => {
  const params = useParams<{ slug?: string }>();
  const activeSlug = forcedSlug || params.slug || 'all';
  const { data, authorsDirectory, publishedArticles } = usePublication();
  const [visibleCount, setVisibleCount] = useState(6);

  const activeCategory = data.categories.find((c) => c.slug === activeSlug);

  const filteredArticles = useMemo(() => {
    if (activeSlug === 'all') return publishedArticles;
    return publishedArticles.filter((a) => a.categorySlug === activeSlug);
  }, [activeSlug, publishedArticles]);

  const pageTitle = activeCategory ? activeCategory.name : 'All Gospel News & Features';
  const pageDescription = activeCategory
    ? activeCategory.description
    : 'Comprehensive reporting across African and international gospel news, new music reviews, interviews, ministry updates, and events.';

  const visibleArticles = filteredArticles.slice(0, visibleCount);
  const hasMore = visibleCount < filteredArticles.length;

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
                Gospel News House Desk
              </p>
              <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
                {pageTitle}
              </h1>
              <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
                {pageDescription}
              </p>
            </div>
            {activeCategory?.imageUrl && !activeCategory.imageUrl.startsWith('artwork:') && (
              <div className="w-full sm:w-52 aspect-[16/10] border border-[#E4E0D8] bg-[#ECE7DD] overflow-hidden shrink-0">
                <img
                  src={activeCategory.imageUrl}
                  alt={activeCategory.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Category Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              to="/news"
              className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                activeSlug === 'all'
                  ? 'bg-[#161513] text-white border-[#161513]'
                  : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
              }`}
            >
              All Stories
            </Link>
            {data.categories
              .filter((cat) => cat.isActive !== false)
              .map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                  activeSlug === cat.slug
                    ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                    : 'bg-white text-[#161513] border-[#E4E0D8] hover:border-[#161513]'
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </header>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8">
            {visibleArticles.length === 0 ? (
              <div className="bg-white border border-[#E4E0D8] p-8 text-center">
                <p className="font-editorial text-xl text-[#161513]">
                  No published stories in this category yet.
                </p>
                <Link
                  to="/news"
                  className="mt-4 inline-block text-xs font-mono uppercase tracking-[0.14em] text-[#8B1E2D] underline"
                >
                  View All Stories
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#E4E0D8]">
                {visibleArticles.map((article) => {
                  const matchedAuthor = resolveAuthorForArticle(article, authorsDirectory);
                  const authorSlug =
                    matchedAuthor?.slug ||
                    article.authorSlug ||
                    slugify(article.authorName);
                  const authorName = matchedAuthor?.name || article.authorName;
                  const authorPhoto = matchedAuthor?.photo || article.authorImage;

                  return (
                    <article key={article.id} className="py-6 first:pt-0 group">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                        <Link to={`/article/${article.slug}`} className="sm:col-span-5 block">
                          <EditorialImage
                            src={article.featuredImage}
                            alt={article.title}
                            aspectClass="aspect-[16/10]"
                          />
                        </Link>
                        <div className="sm:col-span-7">
                          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                            <span className="text-[#8B1E2D] font-semibold">
                              {article.categoryName}
                            </span>{' '}
                            · {formatEditorialDate(article.publishedAt)}
                          </p>
                          <Link to={`/article/${article.slug}`} className="block mt-1.5">
                            <h2 className="font-editorial text-2xl font-bold text-[#161513] group-hover:text-[#8B1E2D] transition-colors leading-snug">
                              {article.title}
                            </h2>
                          </Link>
                          <p className="mt-2 text-sm text-[#5C5852] leading-relaxed">
                            {article.excerpt}
                          </p>
                          <Link
                            to={`/authors/${authorSlug}`}
                            className="mt-3 inline-flex items-center gap-2 text-xs text-[#5C5852] hover:text-[#8B1E2D] transition-colors"
                          >
                            {authorPhoto && !authorPhoto.startsWith('artwork:') && (
                              <img
                                src={authorPhoto}
                                alt={authorName}
                                referrerPolicy="no-referrer"
                                className="w-5 h-5 object-cover border border-[#E4E0D8] shrink-0"
                              />
                            )}
                            <span className="font-mono uppercase tracking-[0.1em] text-[11px]">
                              By {authorName}
                            </span>
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {hasMore && (
              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 4)}
                  className="border border-[#161513] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#161513] hover:bg-[#161513] hover:text-white transition-colors"
                >
                  Load More Stories
                </button>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <AdSlot slot="sidebar" />
            <div className="bg-white border border-[#E4E0D8] p-5">
              <h3 className="font-editorial text-lg font-bold text-[#161513] pb-2 border-b border-[#161513]">
                Submit News or Press Release
              </h3>
              <p className="mt-2.5 text-sm text-[#5C5852] leading-relaxed">
                Have verified ministry news, single release details, or event announcements?
              </p>
              <Link
                to="/submit"
                className="mt-4 inline-block bg-[#8B1E2D] text-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522]"
              >
                Submit a Story
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};

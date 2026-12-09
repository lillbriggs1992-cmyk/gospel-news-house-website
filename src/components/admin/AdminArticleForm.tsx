import React, { useMemo, useState } from 'react';
import { Lock, Plus, RefreshCw } from 'lucide-react';
import {
  Article,
  ArticleAuthorOption,
  ArticleStatus,
  CategoryItem,
} from '../../types';
import { slugify } from '../../services/contentRepository';
import { ArticleMutationInput } from '../../services/supabaseArticlesService';
import { StaffRole } from '../../services/supabaseAuthService';
import {
  blocksToCleanHtml,
  estimateReadTimeMinutes,
  parseCleanHtmlToBlocks,
  stripHtmlToPlainText,
} from '../../utils/articleContent';
import { ArticleRichTextEditor } from './ArticleRichTextEditor';
import { MediaImageUpload } from './MediaImageUpload';

interface AdminArticleFormProps {
  initial?: Article;
  categories: CategoryItem[];
  authors: ArticleAuthorOption[];
  userRole: StaffRole | null;
  defaultAuthorName?: string | null;
  defaultAuthorId?: string | null;
  saving?: boolean;
  serverError?: string | null;
  onSave: (input: ArticleMutationInput) => Promise<void> | void;
  onCancel: () => void;
}

const DEFAULT_HERO_IMAGE = '/src/assets/images/hero_gospel_worship_1796586508979.jpg';

export const AdminArticleForm: React.FC<AdminArticleFormProps> = ({
  initial,
  categories,
  authors,
  userRole,
  defaultAuthorName,
  defaultAuthorId,
  saving = false,
  serverError = null,
  onSave,
  onCancel,
}) => {
  const isAuthorOnly = userRole === 'author';
  const defaultCat = categories[0] || { id: '', slug: 'gospel-news', name: 'Gospel News' };

  const initialHtml = useMemo(() => {
    if (initial?.contentHtml?.trim()) return initial.contentHtml;
    if (initial?.blocks?.length) return blocksToCleanHtml(initial.blocks);
    return '<p></p>';
  }, [initial]);

  const [title, setTitle] = useState(initial?.title || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(initial?.slug));
  const [subtitle, setSubtitle] = useState(initial?.subtitle || '');
  const [excerpt, setExcerpt] = useState(initial?.excerpt || '');
  const [contentHtml, setContentHtml] = useState(initialHtml);
  const [categorySlug, setCategorySlug] = useState(initial?.categorySlug || defaultCat.slug);

  const [selectedAuthorId, setSelectedAuthorId] = useState(
    initial?.authorId || defaultAuthorId || '',
  );
  const [authorName, setAuthorName] = useState(
    initial?.authorName || defaultAuthorName || 'GNH Editorial Desk',
  );
  const [authorRole, setAuthorRole] = useState(initial?.authorRole || 'Staff Correspondent');
  const [authorBio, setAuthorBio] = useState(
    initial?.authorBio || 'Staff reporter covering African and international gospel news.',
  );
  const [authorImage, setAuthorImage] = useState(initial?.authorImage || '');

  const [readTimeMinutes, setReadTimeMinutes] = useState(
    initial?.readTimeMinutes || estimateReadTimeMinutes(initialHtml),
  );
  const [readTimeTouched, setReadTimeTouched] = useState(Boolean(initial?.readTimeMinutes));

  const [featuredImage, setFeaturedImage] = useState(
    initial?.featuredImage || DEFAULT_HERO_IMAGE,
  );
  const [featuredImageCaption, setFeaturedImageCaption] = useState(
    initial?.featuredImageCaption || '',
  );
  const [tagsInput, setTagsInput] = useState((initial?.tags || []).join(', '));

  const [status, setStatus] = useState<ArticleStatus>(
    isAuthorOnly ? 'draft' : initial?.status || 'draft',
  );
  const [publishedAt, setPublishedAt] = useState(
    initial?.publishedAt
      ? initial.publishedAt.slice(0, 16)
      : new Date().toISOString().slice(0, 16),
  );
  const [scheduledAt, setScheduledAt] = useState(
    initial?.scheduledAt ? initial.scheduledAt.slice(0, 16) : '',
  );

  const [isBreaking, setIsBreaking] = useState(
    isAuthorOnly ? false : initial?.isBreaking || false,
  );
  const [isFeaturedLead, setIsFeaturedLead] = useState(
    isAuthorOnly ? false : initial?.isFeaturedLead || false,
  );
  const [isFeaturedSecondary, setIsFeaturedSecondary] = useState(
    isAuthorOnly ? false : initial?.isFeaturedSecondary || false,
  );
  const [isTrending, setIsTrending] = useState(
    isAuthorOnly ? false : Boolean(initial?.isTrending ?? initial?.isTopStory),
  );

  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription || '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!slugManuallyEdited) {
      setSlug(slugify(nextTitle));
    }
  };

  const selectableAuthors = useMemo(
    () => authors.filter((au) => au.isActive !== false || au.id === selectedAuthorId),
    [authors, selectedAuthorId],
  );

  const handleAuthorSelect = (authorId: string) => {
    setSelectedAuthorId(authorId);
    const matched = authors.find((a) => a.id === authorId);
    if (matched) {
      setAuthorName(matched.name);
      setAuthorRole(matched.role);
      setAuthorBio(matched.bio);
      setAuthorImage(matched.photo || '');
    }
  };

  const handleContentChange = (nextHtml: string) => {
    setContentHtml(nextHtml);
    if (!readTimeTouched) {
      setReadTimeMinutes(estimateReadTimeMinutes(nextHtml));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!title.trim()) {
      setValidationError('Article headline is required.');
      return;
    }

    const effectiveStatus: ArticleStatus = isAuthorOnly ? 'draft' : status;
    if (effectiveStatus === 'scheduled' && !scheduledAt) {
      setValidationError('Please select a scheduled publication date and time.');
      return;
    }

    const plainBody = stripHtmlToPlainText(contentHtml);
    if (!plainBody && !excerpt.trim()) {
      setValidationError('Please write article content or an excerpt before saving.');
      return;
    }

    const selectedCategory =
      categories.find((c) => c.slug === categorySlug) || defaultCat;
    const finalSlug = slug.trim() ? slugify(slug) : slugify(title);
    const parsedBlocks = parseCleanHtmlToBlocks(contentHtml);

    await onSave({
      slug: finalSlug,
      title: title.trim(),
      subtitle: subtitle.trim() || excerpt.trim(),
      excerpt: excerpt.trim() || plainBody.slice(0, 190),
      contentHtml,
      blocks:
        parsedBlocks.length > 0
          ? parsedBlocks
          : [{ type: 'paragraph', text: excerpt.trim() || title.trim() }],
      categoryId: selectedCategory.id || undefined,
      categorySlug: selectedCategory.slug,
      categoryName: selectedCategory.name,
      authorId: selectedAuthorId || undefined,
      authorName: authorName.trim() || 'GNH Editorial Desk',
      authorRole: authorRole.trim() || 'Staff Correspondent',
      authorBio: authorBio.trim(),
      authorImage: authorImage.trim() || undefined,
      publishedAt: new Date(publishedAt || Date.now()).toISOString(),
      scheduledAt:
        effectiveStatus === 'scheduled' && scheduledAt
          ? new Date(scheduledAt).toISOString()
          : undefined,
      readTimeMinutes: Math.max(1, Number(readTimeMinutes) || 4),
      featuredImage: featuredImage.trim() || DEFAULT_HERO_IMAGE,
      featuredImageCaption: featuredImageCaption.trim(),
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      status: effectiveStatus,
      isBreaking: isAuthorOnly ? false : isBreaking,
      isFeaturedLead: isAuthorOnly ? false : isFeaturedLead,
      isFeaturedSecondary: isAuthorOnly ? false : isFeaturedSecondary,
      isTopStory: isAuthorOnly ? false : isTrending,
      isTrending: isAuthorOnly ? false : isTrending,
      seoTitle: seoTitle.trim() || undefined,
      seoDescription: seoDescription.trim() || undefined,
    });
  };

  const displaySlug = slug.trim() ? slugify(slug) : slugify(title) || 'article-slug';

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="bg-white border border-[#E4E0D8] p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E0D8]">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8B1E2D]">
            Gospel News House · Story Desk
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#161513]">
            {initial ? 'Edit Editorial Story' : 'Compose New Article'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="border border-[#E4E0D8] px-4 py-2 text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852] hover:border-[#161513] hover:text-[#161513]"
        >
          Back to Newsroom
        </button>
      </div>

      {isAuthorOnly && (
        <div className="px-4 py-3 border border-[#E4E0D8] bg-[#FAF8F4] text-xs text-[#43403B] flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#8B1E2D] shrink-0 mt-0.5" />
          <span>
            <strong className="text-[#161513]">Author Draft Workflow:</strong> You can compose and
            edit your own story drafts and upload article photography. Publishing, scheduling, and
            homepage placement controls are managed by editors and administrators.
          </span>
        </div>
      )}

      {(validationError || serverError) && (
        <div
          role="alert"
          className="px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
        >
          {validationError || serverError}
        </div>
      )}

      {/* Headline, Slug & Category */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Headline *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Enter compelling newsroom headline..."
            className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-lg font-editorial font-bold focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold uppercase tracking-[0.1em]">
              URL Slug
            </label>
            <button
              type="button"
              onClick={() => {
                setSlugManuallyEdited(false);
                setSlug(slugify(title));
              }}
              className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-[#8B1E2D] hover:underline"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              <span>Sync from Title</span>
            </button>
          </div>
          <input
            type="text"
            value={slug}
            onChange={(e) => {
              setSlugManuallyEdited(true);
              setSlug(e.target.value);
            }}
            placeholder={slugify(title) || 'story-url-slug'}
            className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Category *
          </label>
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#8B1E2D]"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
                {cat.isActive === false ? ' (Inactive)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Subtitle / Deck
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Optional secondary deck shown under the headline..."
            className="w-full border border-[#E4E0D8] px-3.5 py-2 text-sm focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Excerpt / Story Summary *
          </label>
          <textarea
            rows={2}
            required
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Concise summary for homepage cards, category feeds, and newsletter digests..."
            className="w-full border border-[#E4E0D8] px-3.5 py-2 text-sm focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>
      </div>

      {/* Featured Image & Caption */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#E4E0D8]">
        <MediaImageUpload
          label="Featured Article Image"
          folder="articles"
          value={featuredImage}
          onChange={setFeaturedImage}
          required
          allowRemove={false}
          previewAspectClass="aspect-[16/10]"
        />

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Featured Image Caption / Credit
            </label>
            <input
              type="text"
              value={featuredImageCaption}
              onChange={(e) => setFeaturedImageCaption(e.target.value)}
              placeholder="Photo credit or contextual caption..."
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Nigeria, Worship, Choir"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Read Time (mins)
              </label>
              <input
                type="number"
                min={1}
                max={45}
                value={readTimeMinutes}
                onChange={(e) => {
                  setReadTimeTouched(true);
                  setReadTimeMinutes(Number(e.target.value));
                }}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Newsroom Rich-Text Content Editor */}
      <div className="pt-4 border-t border-[#E4E0D8] space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-mono uppercase tracking-[0.14em] font-semibold text-[#161513]">
            Full Article Content *
          </label>
          <span className="text-[11px] font-mono text-[#5C5852]">
            Saved cleanly to public.articles
          </span>
        </div>
        <ArticleRichTextEditor
          editorKey={initial?.id || 'new-article'}
          value={contentHtml}
          onChange={handleContentChange}
        />
      </div>

      {/* Author & Publishing Workflow */}
      <div className="space-y-4 pt-4 border-t border-[#E4E0D8]">
        <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#161513] font-semibold">
          Byline &amp; Publishing Workflow
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {selectableAuthors.length > 0 && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Author Profile (public.authors)
              </label>
              <select
                value={selectedAuthorId}
                onChange={(e) => handleAuthorSelect(e.target.value)}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                <option value="">Custom / Manual Byline</option>
                {selectableAuthors.map((au) => (
                  <option key={au.id} value={au.id}>
                    {au.name} ({au.role}){au.isActive === false ? ' [Inactive]' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Author Display Name
            </label>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Publication Status
            </label>
            <select
              value={isAuthorOnly ? 'draft' : status}
              disabled={isAuthorOnly}
              onChange={(e) => setStatus(e.target.value as ArticleStatus)}
              className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm disabled:bg-[#FAF8F4] disabled:text-[#5C5852]"
            >
              <option value="draft">Draft</option>
              {!isAuthorOnly && <option value="published">Published</option>}
              {!isAuthorOnly && <option value="scheduled">Scheduled</option>}
              {!isAuthorOnly && <option value="archived">Archived</option>}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              {status === 'scheduled' ? 'Scheduled At (scheduled_at) *' : 'Publish Timestamp'}
            </label>
            {status === 'scheduled' && !isAuthorOnly ? (
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full border border-[#8B1E2D] px-3 py-2 text-xs font-mono"
              />
            ) : (
              <input
                type="datetime-local"
                disabled={isAuthorOnly}
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono disabled:bg-[#FAF8F4]"
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Author Role / Bureau
              </label>
              <input
                type="text"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Author Short Bio
              </label>
              <textarea
                rows={2}
                value={authorBio}
                onChange={(e) => setAuthorBio(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <MediaImageUpload
            label="Author Profile Photo"
            folder="authors"
            value={authorImage}
            onChange={setAuthorImage}
            allowRemove
            previewAspectClass="aspect-square max-w-[140px]"
          />
        </div>
      </div>

      {/* Editorial Placement Toggles (Editors & Admins only) */}
      {!isAuthorOnly && (
        <div className="bg-[#FAF8F4] border border-[#E4E0D8] p-4">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#161513] font-semibold mb-3">
            Editorial Placement Controls
          </p>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeaturedLead}
                onChange={(e) => setIsFeaturedLead(e.target.checked)}
                className="accent-[#8B1E2D]"
              />
              <span>Featured (Lead Hero)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isBreaking}
                onChange={(e) => setIsBreaking(e.target.checked)}
                className="accent-[#8B1E2D]"
              />
              <span>Breaking News</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="accent-[#8B1E2D]"
              />
              <span>Trending / Top Story</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeaturedSecondary}
                onChange={(e) => setIsFeaturedSecondary(e.target.checked)}
                className="accent-[#8B1E2D]"
              />
              <span>Hero Secondary Dispatch</span>
            </label>
          </div>
        </div>
      )}

      {/* SEO Metadata & Search Preview */}
      <div className="pt-4 border-t border-[#E4E0D8] space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#161513] font-semibold">
            SEO &amp; Search Snippet Metadata
          </p>
          <span className="text-[11px] font-mono text-[#5C5852]">
            Slug: /article/{displaySlug}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold uppercase tracking-[0.1em]">
                SEO Title
              </label>
              <span className="text-[10px] font-mono text-[#5C5852]">
                {(seoTitle || title).length}/60 chars
              </span>
            </div>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder={title || 'Defaults to article headline'}
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold uppercase tracking-[0.1em]">
                Meta Description
              </label>
              <span className="text-[10px] font-mono text-[#5C5852]">
                {(seoDescription || excerpt).length}/160 chars
              </span>
            </div>
            <textarea
              rows={2}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder={excerpt || 'Defaults to article excerpt'}
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="bg-[#FAF8F4] border border-[#E4E0D8] p-3.5 space-y-1">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
            Search Engine Preview
          </p>
          <p className="text-sm font-semibold text-[#1a0dab] truncate">
            {seoTitle.trim() || title.trim() || 'Article Headline'} | Gospel News House
          </p>
          <p className="text-[11px] font-mono text-[#006621] truncate">
            https://gospelnewshouse.com/article/{displaySlug}
          </p>
          <p className="text-xs text-[#545454] line-clamp-2">
            {seoDescription.trim() ||
              excerpt.trim() ||
              'Article summary will appear here for search engines and social previews.'}
          </p>
        </div>
      </div>

      <div className="pt-4 border-t border-[#E4E0D8] flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="border border-[#E4E0D8] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#6E1522] disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>
            {saving
              ? 'Saving...'
              : isAuthorOnly
                ? initial
                  ? 'Update Draft'
                  : 'Save Draft'
                : initial
                  ? 'Update Story'
                  : status === 'published'
                    ? 'Publish Story'
                    : status === 'scheduled'
                      ? 'Schedule Story'
                      : status === 'archived'
                        ? 'Archive Story'
                        : 'Save Draft'}
          </span>
        </button>
      </div>
    </form>
  );
};

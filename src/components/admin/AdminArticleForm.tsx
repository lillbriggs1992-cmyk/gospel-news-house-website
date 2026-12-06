import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Article, ArticleBlock, ArticleStatus, CategoryItem } from '../../types';
import { slugify } from '../../services/contentRepository';

interface AdminArticleFormProps {
  initial?: Article;
  categories: CategoryItem[];
  onSave: (article: Omit<Article, 'id' | 'slug'> & { id?: string; slug?: string }) => void;
  onCancel: () => void;
}

const IMAGE_PRESETS = [
  { label: 'Worship Sanctuary (16:9)', url: '/src/assets/images/hero_gospel_worship_1796586508979.jpg' },
  { label: 'Choir Live Ministration', url: '/src/assets/images/choir_live_ministration_1796586509691.jpg' },
  { label: 'Studio Session', url: '/src/assets/images/studio_recording_session_1796586509057.jpg' },
  { label: 'Afro-Gospel Album Art', url: '/src/assets/images/album_afrogospel_cover_1796586509280.jpg' },
  { label: 'Acoustic Hymn Art', url: '/src/assets/images/acoustic_hymn_cover_1796586509451.jpg' },
];

export const AdminArticleForm: React.FC<AdminArticleFormProps> = ({
  initial,
  categories,
  onSave,
  onCancel,
}) => {
  const defaultCat = categories[0] || { slug: 'gospel-news', name: 'Gospel News' };
  const [title, setTitle] = useState(initial?.title || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [subtitle, setSubtitle] = useState(initial?.subtitle || '');
  const [excerpt, setExcerpt] = useState(initial?.excerpt || '');
  const [categorySlug, setCategorySlug] = useState(initial?.categorySlug || defaultCat.slug);
  const [authorName, setAuthorName] = useState(initial?.authorName || 'GNH Editorial Desk');
  const [authorRole, setAuthorRole] = useState(initial?.authorRole || 'Staff Correspondent');
  const [authorBio, setAuthorBio] = useState(
    initial?.authorBio || 'Staff reporter covering African and international gospel news.',
  );
  const [readTimeMinutes, setReadTimeMinutes] = useState(initial?.readTimeMinutes || 5);
  const [featuredImage, setFeaturedImage] = useState(
    initial?.featuredImage || IMAGE_PRESETS[0].url,
  );
  const [featuredImageCaption, setFeaturedImageCaption] = useState(
    initial?.featuredImageCaption || '',
  );
  const [tagsInput, setTagsInput] = useState((initial?.tags || []).join(', '));
  const [status, setStatus] = useState<ArticleStatus>(initial?.status || 'published');
  const [publishedAt, setPublishedAt] = useState(
    initial?.publishedAt ? initial.publishedAt.slice(0, 16) : new Date().toISOString().slice(0, 16),
  );
  const [scheduledAt, setScheduledAt] = useState(
    initial?.scheduledAt ? initial.scheduledAt.slice(0, 16) : '',
  );
  const [isBreaking, setIsBreaking] = useState(initial?.isBreaking || false);
  const [isFeaturedLead, setIsFeaturedLead] = useState(initial?.isFeaturedLead || false);
  const [isFeaturedSecondary, setIsFeaturedSecondary] = useState(
    initial?.isFeaturedSecondary || false,
  );
  const [isTopStory, setIsTopStory] = useState(initial?.isTopStory || false);
  const [blocks, setBlocks] = useState<ArticleBlock[]>(
    initial?.blocks?.length
      ? initial.blocks
      : [{ type: 'paragraph', text: '' }],
  );

  const handleLocalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFeaturedImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const addBlock = (type: ArticleBlock['type']) => {
    setBlocks((prev) => {
      if (type === 'paragraph') return [...prev, { type: 'paragraph', text: '' }];
      if (type === 'subheading') return [...prev, { type: 'subheading', text: '' }];
      if (type === 'quote') return [...prev, { type: 'quote', text: '', attribution: '' }];
      if (type === 'bullet_list') return [...prev, { type: 'bullet_list', items: [''] }];
      if (type === 'image')
        return [...prev, { type: 'image', url: IMAGE_PRESETS[2].url, caption: '' }];
      return [...prev, { type: 'youtube', url: '', caption: '' }];
    });
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    setBlocks((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeBlock = (index: number) => {
    setBlocks((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const updateBlock = (index: number, next: ArticleBlock) => {
    setBlocks((prev) => prev.map((b, i) => (i === index ? next : b)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const selectedCategory =
      categories.find((c) => c.slug === categorySlug) || defaultCat;
    const cleanedBlocks = blocks.filter((b) => {
      if (b.type === 'bullet_list') return b.items.some((i) => i.trim());
      if (b.type === 'image' || b.type === 'youtube') return b.url.trim().length > 0;
      return b.text.trim().length > 0;
    });

    onSave({
      id: initial?.id,
      slug: slug.trim() ? slugify(slug) : slugify(title),
      title: title.trim(),
      subtitle: subtitle.trim() || excerpt.trim(),
      excerpt: excerpt.trim() || subtitle.trim(),
      categorySlug: selectedCategory.slug,
      categoryName: selectedCategory.name,
      authorName: authorName.trim() || 'GNH Editorial Desk',
      authorRole: authorRole.trim() || 'Correspondent',
      authorBio: authorBio.trim(),
      publishedAt: new Date(publishedAt || Date.now()).toISOString(),
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      readTimeMinutes: Number(readTimeMinutes) || 4,
      featuredImage: featuredImage.trim() || IMAGE_PRESETS[0].url,
      featuredImageCaption: featuredImageCaption.trim(),
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      blocks:
        cleanedBlocks.length > 0
          ? cleanedBlocks
          : [{ type: 'paragraph', text: excerpt.trim() || title.trim() }],
      status,
      isBreaking,
      isFeaturedLead,
      isFeaturedSecondary,
      isTopStory,
      relatedArtistSlugs: initial?.relatedArtistSlugs || [],
      sampleReadScore: initial?.sampleReadScore || 75,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#E4E0D8] p-6 space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[#E4E0D8]">
        <h3 className="font-editorial text-2xl font-bold text-[#161513]">
          {initial ? 'Edit Editorial Story' : 'Compose New Article'}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852] hover:text-[#161513]"
        >
          Cancel
        </button>
      </div>

      {/* Headline & Meta */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Headline *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-base font-editorial focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            URL Slug (auto-generated if blank)
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder={slugify(title) || 'story-url-slug'}
            className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Category
          </label>
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#8B1E2D]"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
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
            className="w-full border border-[#E4E0D8] px-3.5 py-2 text-sm focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Feed Summary / Excerpt *
          </label>
          <textarea
            rows={2}
            required
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="w-full border border-[#E4E0D8] px-3.5 py-2 text-sm focus:outline-none focus:border-[#8B1E2D]"
          />
        </div>
      </div>

      {/* Author & Scheduling */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#E4E0D8]">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Author Name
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
            Publication Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ArticleStatus)}
            className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Publish Date
          </label>
          <input
            type="datetime-local"
            value={publishedAt}
            onChange={(e) => setPublishedAt(e.target.value)}
            className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
        </div>
      </div>

      {status === 'scheduled' && (
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Scheduled Release Timestamp
          </label>
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
        </div>
      )}

      {/* Placement Flags */}
      <div className="bg-[#FAF8F4] border border-[#E4E0D8] p-4">
        <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#161513] font-semibold mb-3">
          Editorial Placement Controls
        </p>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isBreaking}
              onChange={(e) => setIsBreaking(e.target.checked)}
              className="accent-[#8B1E2D]"
            />
            <span>Breaking News Ticker</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeaturedLead}
              onChange={(e) => setIsFeaturedLead(e.target.checked)}
              className="accent-[#8B1E2D]"
            />
            <span>Homepage Lead Hero</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeaturedSecondary}
              onChange={(e) => setIsFeaturedSecondary(e.target.checked)}
              className="accent-[#8B1E2D]"
            />
            <span>Hero Secondary Story</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isTopStory}
              onChange={(e) => setIsTopStory(e.target.checked)}
              className="accent-[#8B1E2D]"
            />
            <span>Top Stories Section</span>
          </label>
        </div>
      </div>

      {/* Featured Image & Tags */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E4E0D8]">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
            Featured Photo URL or Preset
          </label>
          <input
            type="text"
            value={featuredImage}
            onChange={(e) => setFeaturedImage(e.target.value)}
            className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {IMAGE_PRESETS.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => setFeaturedImage(p.url)}
                className="border border-[#E4E0D8] bg-[#FAF8F4] px-2 py-1 text-[10px] hover:border-[#8B1E2D]"
              >
                {p.label}
              </button>
            ))}
          </div>
          <label className="mt-2 block text-[11px] text-[#5C5852]">
            Or upload local photo for session preview:
            <input
              type="file"
              accept="image/*"
              onChange={handleLocalImageUpload}
              className="mt-1 block text-xs"
            />
          </label>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Photo Caption
            </label>
            <input
              type="text"
              value={featuredImageCaption}
              onChange={(e) => setFeaturedImageCaption(e.target.value)}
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
                onChange={(e) => setReadTimeMinutes(Number(e.target.value))}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Structured Article Body Builder */}
      <div className="pt-4 border-t border-[#E4E0D8] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-mono uppercase tracking-[0.14em] font-semibold text-[#161513]">
              Article Body Blocks
            </h4>
            <p className="text-xs text-[#5C5852]">
              Supports [inline links](/artists/adaeze-nwachukwu), subheadings, quotes, bullet lists,
              photos, and YouTube embeds.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['paragraph', '+ Paragraph'],
                ['subheading', '+ Subheading'],
                ['quote', '+ Quote'],
                ['bullet_list', '+ Bullets'],
                ['image', '+ Photo'],
                ['youtube', '+ YouTube'],
              ] as const
            ).map(([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => addBlock(type)}
                className="border border-[#E4E0D8] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium hover:border-[#8B1E2D]"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {blocks.map((block, idx) => (
            <div key={idx} className="border border-[#E4E0D8] bg-[#FAF8F4] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                <span>
                  Block {idx + 1} · {block.type.replace('_', ' ')}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveBlock(idx, -1)}
                    className="p-1 hover:text-[#161513]"
                    aria-label="Move block up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(idx, 1)}
                    className="p-1 hover:text-[#161513]"
                    aria-label="Move block down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(idx)}
                    className="p-1 text-[#8B1E2D] hover:text-[#161513]"
                    aria-label="Remove block"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {(block.type === 'paragraph' || block.type === 'subheading') && (
                <textarea
                  rows={block.type === 'subheading' ? 1 : 3}
                  value={block.text}
                  onChange={(e) =>
                    updateBlock(idx, { ...block, text: e.target.value })
                  }
                  placeholder={
                    block.type === 'subheading'
                      ? 'Section subheading...'
                      : 'Write paragraph text (optional [link label](https://...))'
                  }
                  className="w-full bg-white border border-[#E4E0D8] px-3 py-2 text-sm"
                />
              )}

              {block.type === 'quote' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <textarea
                    rows={2}
                    value={block.text}
                    onChange={(e) =>
                      updateBlock(idx, { ...block, text: e.target.value })
                    }
                    placeholder="Editorial pull quote..."
                    className="sm:col-span-2 bg-white border border-[#E4E0D8] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={block.attribution || ''}
                    onChange={(e) =>
                      updateBlock(idx, { ...block, attribution: e.target.value })
                    }
                    placeholder="Attribution / Speaker"
                    className="bg-white border border-[#E4E0D8] px-3 py-2 text-sm"
                  />
                </div>
              )}

              {block.type === 'bullet_list' && (
                <textarea
                  rows={3}
                  value={block.items.join('\n')}
                  onChange={(e) =>
                    updateBlock(idx, {
                      type: 'bullet_list',
                      items: e.target.value.split('\n'),
                    })
                  }
                  placeholder="One bullet point per line..."
                  className="w-full bg-white border border-[#E4E0D8] px-3 py-2 text-sm"
                />
              )}

              {(block.type === 'image' || block.type === 'youtube') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={block.url}
                    onChange={(e) =>
                      updateBlock(idx, { ...block, url: e.target.value })
                    }
                    placeholder={
                      block.type === 'youtube'
                        ? 'https://www.youtube.com/watch?v=...'
                        : '/src/assets/images/... or https://...'
                    }
                    className="bg-white border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={block.caption || ''}
                    onChange={(e) =>
                      updateBlock(idx, { ...block, caption: e.target.value })
                    }
                    placeholder="Caption (optional)"
                    className="bg-white border border-[#E4E0D8] px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-[#E4E0D8] flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="border border-[#E4E0D8] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em]"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#6E1522]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{initial ? 'Update Story' : 'Save Story'}</span>
        </button>
      </div>
    </form>
  );
};

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { usePublication } from '../../context/PublicationContext';
import { formatEditorialDate, slugify } from '../../services/contentRepository';
import {
  DEFAULT_VIDEO_THUMBNAIL,
  getYouTubeThumbnailFromUrl,
  isValidVideoUrlInput,
  parseSafeVideoEmbed,
  VIDEO_CATEGORY_OPTIONS,
  VIDEO_TYPE_OPTIONS,
} from '../../services/supabaseVideosService';
import { VideoEntry, VideoStatus } from '../../types';
import { MediaImageUpload } from './MediaImageUpload';

export const AdminVideosTab: React.FC = () => {
  const { data, supabaseVideosState } = usePublication();
  const {
    status,
    loading,
    mutating,
    error: loadError,
    schemaWarnings,
    videos: liveVideos,
    retest,
    createVideo,
    updateVideo,
    patchVideoFlags,
    deleteVideo,
  } = supabaseVideosState;

  const videos = status === 'connected' ? liveVideos : data.videos;

  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [editingEntry, setEditingEntry] = useState<VideoEntry | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoType, setVideoType] = useState<string>('Music Video');
  const [category, setCategory] = useState<string>('Music Video');
  const [selectedArtistId, setSelectedArtistId] = useState<string>('');
  const [artistName, setArtistName] = useState<string>('');
  const [publishedAt, setPublishedAt] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [duration, setDuration] = useState<string>('05:00');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [previousThumbnailUrl, setPreviousThumbnailUrl] = useState<string | undefined>(undefined);
  const [videoStatus, setVideoStatus] = useState<VideoStatus>('published');
  const [featured, setFeatured] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [artistFilter, setArtistFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | VideoStatus>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const parsedPreview = useMemo(() => parseSafeVideoEmbed(videoUrl), [videoUrl]);
  const detectedYouTubeThumb = useMemo(() => getYouTubeThumbnailFromUrl(videoUrl), [videoUrl]);

  const categoryChoices = useMemo(() => {
    const set = new Set<string>(VIDEO_CATEGORY_OPTIONS);
    data.categories
      .filter((c) => c.isActive !== false)
      .forEach((c) => {
        if (c.name.trim()) set.add(c.name.trim());
      });
    return Array.from(set);
  }, [data.categories]);

  const availableCategoriesFilter = useMemo(() => {
    const set = new Set<string>();
    videos.forEach((v) => {
      if (v.category?.trim()) set.add(v.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [videos]);

  const availableArtistsFilter = useMemo(() => {
    const set = new Set<string>();
    videos.forEach((v) => {
      if (v.artistOrSubject?.trim()) set.add(v.artistOrSubject.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = videos.filter((v) => {
      const effectiveStatus: VideoStatus = v.status === 'draft' ? 'draft' : 'published';
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false;
      if (categoryFilter !== 'All' && v.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (
        artistFilter !== 'All' &&
        v.artistOrSubject.toLowerCase() !== artistFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hit =
          v.title.toLowerCase().includes(q) ||
          v.artistOrSubject.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.slug.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const timeA = new Date(a.publishedAt).getTime() || 0;
      const timeB = new Date(b.publishedAt).getTime() || 0;
      return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [videos, searchQuery, categoryFilter, artistFilter, statusFilter, sortOrder]);

  const resetForm = () => {
    setEditId(undefined);
    setEditingEntry(undefined);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setDescription('');
    setVideoUrl('');
    setVideoType('Music Video');
    setCategory('Music Video');
    setSelectedArtistId('');
    setArtistName('');
    setPublishedAt(new Date().toISOString().slice(0, 10));
    setDuration('05:00');
    setThumbnailUrl('');
    setPreviousThumbnailUrl(undefined);
    setVideoStatus('published');
    setFeatured(false);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched && !editId) {
      setSlug(slugify(val));
    }
  };

  const handleArtistDropdownChange = (artistId: string) => {
    setSelectedArtistId(artistId);
    const matched = data.artists.find((a) => a.id === artistId);
    if (matched) {
      setArtistName(matched.name);
    }
  };

  const handleEdit = (video: VideoEntry) => {
    setEditId(video.id);
    setEditingEntry(video);
    setTitle(video.title);
    setSlug(video.slug);
    setSlugTouched(true);
    setDescription(video.description || '');
    setVideoUrl(video.youtubeUrl || '');
    setVideoType(video.videoType || video.category || 'Music Video');
    setCategory(video.category || 'Music Video');
    const matchedArtist = data.artists.find(
      (a) =>
        (video.artistId && a.id === video.artistId) ||
        a.name.toLowerCase() === video.artistOrSubject.toLowerCase(),
    );
    setSelectedArtistId(matchedArtist?.id || video.artistId || '');
    setArtistName(video.artistOrSubject || '');
    setPublishedAt((video.publishedAt || '').slice(0, 10) || new Date().toISOString().slice(0, 10));
    setDuration(video.duration || '05:00');
    setThumbnailUrl(video.thumbnail || '');
    setPreviousThumbnailUrl(video.thumbnail);
    setVideoStatus(video.status === 'draft' ? 'draft' : 'published');
    setFeatured(Boolean(video.featured));
    setFeedback(null);
  };

  const handleUseYouTubeThumbnail = () => {
    if (!detectedYouTubeThumb) return;
    setThumbnailUrl(detectedYouTubeThumb);
    setFeedback({
      type: 'success',
      text: 'Retrieved YouTube thumbnail preview. Save the video to store this thumbnail URL, or upload a custom image instead.',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'Video title is required.' });
      return;
    }

    if (!isValidVideoUrlInput(videoUrl)) {
      setFeedback({
        type: 'error',
        text: 'Please provide a valid video URL starting with https:// or http:// (YouTube, Vimeo, or an external platform link).',
      });
      return;
    }

    const matchedCategory = data.categories.find(
      (c) => c.name.toLowerCase() === category.trim().toLowerCase() || c.slug === category,
    );
    const matchedArtist = data.artists.find(
      (a) =>
        (selectedArtistId && a.id === selectedArtistId) ||
        a.name.toLowerCase() === artistName.trim().toLowerCase(),
    );

    const effectiveThumbnail =
      thumbnailUrl.trim() || detectedYouTubeThumb || DEFAULT_VIDEO_THUMBNAIL;

    const res = editId
      ? await updateVideo(
          editId,
          {
            slug: slug.trim() ? slugify(slug) : slugify(title),
            title: title.trim(),
            description: description.trim() || title.trim(),
            videoUrl: videoUrl.trim(),
            videoType: videoType.trim() || category.trim() || 'Music Video',
            category: category.trim() || 'Music Video',
            categoryId: matchedCategory?.id,
            categorySlug: matchedCategory?.slug || slugify(category.trim() || 'music-video'),
            artistId: matchedArtist?.id || selectedArtistId || undefined,
            artistSlug: matchedArtist?.slug,
            artistOrSubject: artistName.trim() || matchedArtist?.name || 'Gospel News House',
            publishedAt: publishedAt || new Date().toISOString().slice(0, 10),
            duration: duration.trim() || '04:30',
            thumbnailUrl: effectiveThumbnail,
            status: videoStatus,
            featured,
          },
          previousThumbnailUrl,
        )
      : await createVideo({
          slug: slug.trim() ? slugify(slug) : slugify(title),
          title: title.trim(),
          description: description.trim() || title.trim(),
          videoUrl: videoUrl.trim(),
          videoType: videoType.trim() || category.trim() || 'Music Video',
          category: category.trim() || 'Music Video',
          categoryId: matchedCategory?.id,
          categorySlug: matchedCategory?.slug || slugify(category.trim() || 'music-video'),
          artistId: matchedArtist?.id || selectedArtistId || undefined,
          artistSlug: matchedArtist?.slug,
          artistOrSubject: artistName.trim() || matchedArtist?.name || 'Gospel News House',
          publishedAt: publishedAt || new Date().toISOString().slice(0, 10),
          duration: duration.trim() || '04:30',
          thumbnailUrl: effectiveThumbnail,
          status: videoStatus,
          featured,
        });

    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.error || 'Unable to save video in public.videos.',
      });
      return;
    }

    setFeedback({
      type: 'success',
      text: res.warning
        ? res.warning
        : editId
          ? `Updated video “${res.video?.title || title.trim()}” in public.videos.`
          : `Saved video “${res.video?.title || title.trim()}” to public.videos.`,
    });
    resetForm();
  };

  const handleQuickPatch = async (
    video: VideoEntry,
    patch: { status?: VideoStatus; featured?: boolean },
  ) => {
    setFeedback(null);
    const res = await patchVideoFlags(video.id, patch);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.error || 'Unable to update video flags in public.videos.',
      });
      return;
    }
    setFeedback({
      type: 'success',
      text: res.warning || `Updated “${video.title}” in public.videos.`,
    });
  };

  const handleConfirmDelete = async (video: VideoEntry) => {
    setFeedback(null);
    const res = await deleteVideo(video);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.error || 'Unable to delete video from public.videos.',
      });
      return;
    }
    setConfirmDeleteId(null);
    if (editingEntry?.id === video.id) {
      resetForm();
    }
    setFeedback({
      type: 'success',
      text: `Deleted video “${video.title}” from public.videos.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Connection Status Bar */}
      <div className="bg-white border border-[#E4E0D8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
            GNH Video Desk · public.videos &amp; gnh-media/videos
          </p>
          <p className="mt-1 text-xs text-[#5C5852]">
            Status:{' '}
            <span className="font-mono font-semibold text-[#161513]">
              {status === 'connected'
                ? 'Connected to Supabase public.videos'
                : status === 'loading'
                  ? 'Checking Supabase connection...'
                  : status === 'unconfigured'
                    ? 'Supabase environment unconfigured'
                    : 'Connection error'}
            </span>
            {status === 'connected' && (
              <>
                {' '}
                · <span className="tabular-nums">{videos.length}</span> total videos
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void retest()}
          disabled={loading || mutating}
          className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-[#FAF8F4] px-3.5 py-2 text-xs font-mono uppercase hover:border-[#161513] disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Videos</span>
        </button>
      </div>

      {loadError && (
        <div
          role="alert"
          className="px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
        >
          <strong>Supabase Videos Error:</strong> {loadError}
        </div>
      )}

      {schemaWarnings.length > 0 && (
        <div className="px-4 py-3 border border-[#D7B36A] bg-[#FAF8F4] text-xs text-[#43403B] space-y-1">
          <div className="flex items-center gap-2 font-semibold text-[#161513]">
            <AlertTriangle className="w-4 h-4 text-[#8B1E2D] shrink-0" />
            <span>Database Schema Notice (public.videos)</span>
          </div>
          <ul className="list-disc pl-6 space-y-0.5">
            {schemaWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 border text-xs flex items-center justify-between gap-4 ${
            feedback.type === 'success'
              ? 'bg-[#FAF8F4] border-[#161513] text-[#161513]'
              : 'bg-[#FFF5F5] border-[#8B1E2D] text-[#8B1E2D]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-mono uppercase underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Video Editor Form */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-4"
        >
          <div className="pb-2 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
            <h3 className="font-editorial text-xl font-bold text-[#161513]">
              {editId ? 'Edit Video Entry' : 'Add Gospel Video'}
            </h3>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-mono uppercase text-[#8B1E2D] underline"
              >
                New Video
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Video Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Adaeze Nwachukwu — Rivers of Gratitude (Live)"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm focus:border-[#161513] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="rivers-of-gratitude-live"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono focus:border-[#161513] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-semibold uppercase tracking-[0.1em]">
                Video URL (YouTube, Vimeo, or External Link) *
              </label>
              {videoUrl.trim() && (
                <span
                  className={`text-[10px] font-mono uppercase ${
                    parsedPreview.valid ? 'text-[#1F6B43]' : 'text-[#8B1E2D]'
                  }`}
                >
                  {parsedPreview.valid
                    ? parsedPreview.platform === 'youtube'
                      ? 'YouTube Embed Ready'
                      : parsedPreview.platform === 'vimeo'
                        ? 'Vimeo Embed Ready'
                        : `External (${parsedPreview.hostLabel || 'Link'})`
                    : 'Invalid URL'}
                </span>
              )}
            </div>
            <input
              type="url"
              required
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
              className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono focus:border-[#161513] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Video Type
              </label>
              <select
                value={videoType}
                onChange={(e) => setVideoType(e.target.value)}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                {VIDEO_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                {categoryChoices.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Select Artist (Optional)
              </label>
              <select
                value={selectedArtistId}
                onChange={(e) => handleArtistDropdownChange(e.target.value)}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                <option value="">Custom / Guest Subject</option>
                {data.artists.map((artist) => (
                  <option key={artist.id} value={artist.id}>
                    {artist.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Artist / Subject Name *
              </label>
              <input
                type="text"
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Adaeze Nwachukwu"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm focus:border-[#161513] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Publish Date
              </label>
              <input
                type="date"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Duration
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="05:30"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Status
              </label>
              <select
                value={videoStatus}
                onChange={(e) => setVideoStatus(e.target.value as VideoStatus)}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          {/* Thumbnail Upload + Auto YouTube Thumbnail */}
          <div className="space-y-2">
            <MediaImageUpload
              label="Video Thumbnail (gnh-media/videos)"
              folder="videos"
              value={thumbnailUrl}
              onChange={setThumbnailUrl}
              allowRemove
              previewAspectClass="aspect-video"
              helperText="Saved to videos.thumbnail_url. Upload JPG, JPEG, PNG, or WebP up to 5MB."
            />

            {detectedYouTubeThumb && (
              <button
                type="button"
                onClick={handleUseYouTubeThumbnail}
                className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-[#FAF8F4] px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.1em] text-[#161513] hover:border-[#8B1E2D] hover:text-[#8B1E2D]"
              >
                <Wand2 className="w-3.5 h-3.5 text-[#8B1E2D]" />
                <span>Retrieve YouTube Thumbnail</span>
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Editorial Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a concise editorial summary of this video..."
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm focus:border-[#161513] focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#161513] cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="accent-[#8B1E2D]"
            />
            <span>Featured Video (Highlighted on Homepage &amp; /videos spotlight)</span>
          </label>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              disabled={mutating || status === 'unconfigured'}
              className="bg-[#8B1E2D] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] disabled:opacity-50"
            >
              {mutating ? 'Saving...' : editId ? 'Update Video' : 'Save Video'}
            </button>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="border border-[#E4E0D8] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#5C5852]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Videos List + Admin Filters */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#E4E0D8] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-12 relative">
              <Search className="w-3.5 h-3.5 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search videos by title, artist, or slug..."
                className="w-full border border-[#E4E0D8] pl-9 pr-3 py-2 text-xs focus:border-[#161513] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter videos by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="sm:col-span-4 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
            >
              <option value="All">All Categories</option>
              {availableCategoriesFilter.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter videos by artist"
              value={artistFilter}
              onChange={(e) => setArtistFilter(e.target.value)}
              className="sm:col-span-3 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
            >
              <option value="All">All Artists</option>
              {availableArtistsFilter.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter videos by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | VideoStatus)}
              className="sm:col-span-3 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>

            <select
              aria-label="Sort videos"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="sm:col-span-2 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>

          <div className="bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
            {loading ? (
              <div className="p-8 text-center text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                Loading videos from Supabase...
              </div>
            ) : filteredVideos.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5C5852]">
                {videos.length === 0
                  ? 'No videos found in public.videos yet.'
                  : 'No videos match your search or filters.'}
              </div>
            ) : (
              filteredVideos.map((vid) => {
                const isPublished = vid.status !== 'draft';
                return (
                  <div
                    key={vid.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-28 aspect-video shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8]">
                        <img
                          src={vid.thumbnail}
                          alt={vid.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                          <span
                            className={`font-semibold ${
                              isPublished ? 'text-[#8B1E2D]' : 'text-[#5C5852]'
                            }`}
                          >
                            {isPublished ? 'Published' : 'Draft'}
                          </span>{' '}
                          · {vid.category} · {formatEditorialDate(vid.publishedAt)} · {vid.duration}
                        </p>

                        <h4 className="mt-0.5 font-editorial text-lg font-bold text-[#161513] leading-snug">
                          {vid.title}
                        </h4>
                        <p className="text-xs text-[#5C5852]">
                          {vid.artistOrSubject} ·{' '}
                          <span className="font-mono text-[11px]">/videos/{vid.slug}</span>
                        </p>

                        <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-mono uppercase">
                          <button
                            type="button"
                            disabled={mutating || status !== 'connected'}
                            onClick={() =>
                              void handleQuickPatch(vid, {
                                status: isPublished ? 'draft' : 'published',
                              })
                            }
                            className={`px-2 py-1 border ${
                              isPublished
                                ? 'bg-[#8B1E2D] text-white border-[#8B1E2D]'
                                : 'bg-white border-[#E4E0D8] text-[#161513] hover:border-[#8B1E2D]'
                            }`}
                          >
                            {isPublished ? 'Published' : 'Publish'}
                          </button>

                          <button
                            type="button"
                            disabled={mutating || status !== 'connected'}
                            onClick={() =>
                              void handleQuickPatch(vid, { featured: !vid.featured })
                            }
                            className={`inline-flex items-center gap-1 px-2 py-1 border ${
                              vid.featured
                                ? 'bg-[#161513] text-white border-[#161513]'
                                : 'bg-[#FAF8F4] border-[#E4E0D8] text-[#5C5852]'
                            }`}
                          >
                            <Star className="w-3 h-3" />
                            <span>{vid.featured ? 'Featured' : 'Feature'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isPublished && (
                        <Link
                          to={`/videos/${vid.slug}`}
                          className="inline-flex items-center gap-1 border border-[#E4E0D8] px-2.5 py-1.5 text-xs hover:border-[#161513]"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => handleEdit(vid)}
                        className="p-2 border border-[#E4E0D8] hover:border-[#161513] disabled:opacity-40"
                        aria-label={`Edit ${vid.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteId === vid.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => void handleConfirmDelete(vid)}
                            aria-label={`Confirm delete ${vid.title}`}
                            className="inline-flex items-center gap-1 px-2 py-1.5 border border-[#8B1E2D] bg-[#8B1E2D] text-white text-[10px] font-mono uppercase"
                          >
                            <Check className="w-3 h-3" />
                            <span>Confirm</span>
                          </button>
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancel delete"
                            className="p-1.5 border border-[#E4E0D8] text-[#5C5852]"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => setConfirmDeleteId(vid.id)}
                          className="p-2 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D] disabled:opacity-40"
                          aria-label={`Delete ${vid.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

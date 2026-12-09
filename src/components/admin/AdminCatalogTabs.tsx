import React, { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Calendar, Check, ExternalLink, MapPin, Pencil, Plus, Power, RefreshCw, Search, Star, Trash2, UserPlus, X } from 'lucide-react';
import { usePublication } from '../../context/PublicationContext';
import { formatEditorialDate, slugify } from '../../services/contentRepository';
import {
  AD_PLACEMENT_OPTIONS,
  formatAdPlacementLabel,
} from '../../services/supabaseAdsService';
import {
  ALLOWED_DB_RELEASE_TYPES,
  dbReleaseTypeToDisplayLabel,
  DbReleaseType,
  extractValidStreamingPlatforms,
  isValidStreamingUrlInput,
  normalizeDbReleaseType,
  RELEASE_TYPE_OPTIONS,
} from '../../services/supabaseMusicService';
import { isValidArtistUrlInput } from '../../services/supabaseArtistsService';
import {
  getEffectiveTicketLink,
  isPastEvent,
  isValidEventUrlInput,
} from '../../services/supabaseEventsService';
import { MediaImageUpload } from './MediaImageUpload';
import { AdminVideosTab } from './AdminVideosTab';
import { testAndFetchAdEnquiries, updateAdEnquiryStatusInSupabase, deleteAdEnquiryInSupabase } from '../../services/supabaseAdEnquiriesService';
import {
  AdCampaign,
  AdEnquiry,
  AdSlotLocation,
  ArtistProfile,
  ArtistRegion,
  ChartCategoryKey,
  ChartEntry,
  EventStatus,
  GospelEvent,
  MusicRelease,
  ReleaseStatus,
  ReleaseType,
  StreamingPlatformLink,
  VideoCategory,
  VideoEntry,
} from '../../types';

const PRESET_COVERS = [
  '/src/assets/images/album_afrogospel_cover_1796586509280.jpg',
  '/src/assets/images/acoustic_hymn_cover_1796586509451.jpg',
  '/src/assets/images/hero_gospel_worship_1796586508979.jpg',
  '/src/assets/images/studio_recording_session_1796586509057.jpg',
  '/src/assets/images/choir_live_ministration_1796586509691.jpg',
];

/* ------------------ CATEGORIES TAB (SUPABASE public.categories) ------------------ */
export const AdminCategoriesTab: React.FC = () => {
  const { supabaseCategoriesState } = usePublication();
  const {
    status,
    loading,
    mutating,
    error: loadError,
    categories,
    retest,
    createCategory,
    updateCategory,
    toggleCategoryActive,
    deleteCategory,
  } = supabaseCategoriesState;

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const resetForm = () => {
    setEditId(undefined);
    setName('');
    setSlug('');
    setSlugTouched(false);
    setDescription('');
    setImageUrl('');
    setIsActive(true);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched && !editId) {
      setSlug(slugify(value));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setFeedback(null);

    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      description: description.trim(),
      imageUrl: imageUrl.trim() || undefined,
      isActive,
    };

    if (editId) {
      const res = await updateCategory(editId, payload);
      if (res.ok) {
        setFeedback({ type: 'success', text: `Category "${payload.name}" updated in Supabase.` });
        resetForm();
      } else {
        setFeedback({ type: 'error', text: res.error || 'Failed to update category.' });
      }
    } else {
      const res = await createCategory(payload);
      if (res.ok) {
        setFeedback({ type: 'success', text: `Category "${payload.name}" created in Supabase.` });
        resetForm();
      } else {
        setFeedback({ type: 'error', text: res.error || 'Failed to create category.' });
      }
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean, catName: string) => {
    setFeedback(null);
    const nextActive = !currentActive;
    const res = await toggleCategoryActive(id, nextActive);
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: `Category "${catName}" ${nextActive ? 'activated' : 'deactivated'}.`,
      });
    } else {
      setFeedback({ type: 'error', text: res.error || 'Unable to change category status.' });
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    setFeedback(null);
    const res = await deleteCategory(id);
    setConfirmDeleteId(null);
    if (res.ok) {
      if (editId === id) resetForm();
      setFeedback({ type: 'success', text: `Category "${catName}" deleted from Supabase.` });
    } else {
      setFeedback({ type: 'error', text: res.error || 'Unable to delete category.' });
    }
  };

  return (
    <div className="space-y-4">
      {/* Feedback & Query State Messages */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 px-4 py-3 border text-xs ${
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

      {loadError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
        >
          <span>
            <strong className="font-semibold uppercase tracking-[0.08em]">
              Supabase Categories Error:
            </strong>{' '}
            {loadError}
          </span>
          <button
            type="button"
            onClick={() => void retest()}
            disabled={loading}
            className="border border-[#8B1E2D] bg-white px-3 py-1.5 text-[11px] font-mono uppercase text-[#8B1E2D] hover:bg-[#8B1E2D] hover:text-white transition-colors shrink-0"
          >
            {loading ? 'Retrying...' : 'Retry Load'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-4 self-start"
        >
          <h3 className="font-editorial text-xl font-bold text-[#161513]">
            {editId ? 'Edit Category' : 'Add Editorial Category'}
          </h3>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Gospel Music"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              URL Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="auto-generated-from-name"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Editorial scope for this category..."
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>
          <MediaImageUpload
            label="Category Image"
            folder="categories"
            value={imageUrl}
            onChange={setImageUrl}
            allowRemove
          />
          <label className="flex items-center gap-2 text-xs text-[#161513] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#8B1E2D]"
            />
            <span>Active (visible on publication category listings)</span>
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={mutating || status === 'unconfigured'}
              className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] disabled:opacity-50"
            >
              {mutating
                ? 'Saving...'
                : editId
                  ? 'Update Category'
                  : 'Add Category'}
            </button>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="border border-[#E4E0D8] px-4 py-2 text-xs uppercase hover:border-[#161513]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#E4E0D8]">
          <div className="px-4 py-3 border-b border-[#E4E0D8] bg-[#FAF8F4] flex items-center justify-between gap-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
              {loading
                ? 'Loading categories from Supabase...'
                : `${categories.length} ${categories.length === 1 ? 'Category' : 'Categories'} · public.categories`}
            </p>
            <button
              type="button"
              onClick={() => void retest()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-3 py-1 text-[11px] font-mono uppercase text-[#161513] hover:border-[#161513] disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs font-mono uppercase tracking-[0.14em] text-[#5C5852]">
              Loading categories from Supabase...
            </div>
          ) : categories.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5C5852]">
              {status === 'connected'
                ? 'No categories found in public.categories yet. Add your first editorial category using the form.'
                : 'Categories will load here once Supabase connects cleanly.'}
            </div>
          ) : (
            <div className="divide-y divide-[#E4E0D8]">
              {categories.map((cat) => {
                const active = cat.isActive !== false;
                const confirmingDelete = confirmDeleteId === cat.id;

                return (
                  <div key={cat.id} className="p-4 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      {cat.imageUrl && !cat.imageUrl.startsWith('artwork:') && (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 object-cover border border-[#E4E0D8] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-editorial text-lg font-bold text-[#161513]">
                            {cat.name}
                          </p>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.12em] border ${
                              active
                                ? 'bg-[#161513] text-white border-[#161513]'
                                : 'bg-[#FAF8F4] text-[#5C5852] border-[#E4E0D8]'
                            }`}
                          >
                            {active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[#8B1E2D]">/category/{cat.slug}</p>
                        {cat.description && (
                          <p className="mt-1 text-xs text-[#5C5852]">{cat.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleToggleActive(cat.id, active, cat.name)}
                        title={active ? 'Deactivate category' : 'Activate category'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 border text-[11px] font-mono uppercase transition-colors disabled:opacity-50 ${
                          active
                            ? 'border-[#E4E0D8] text-[#5C5852] hover:border-[#161513] hover:text-[#161513]'
                            : 'border-[#8B1E2D] text-[#8B1E2D] hover:bg-[#8B1E2D] hover:text-white'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        <span>{active ? 'Deactivate' : 'Activate'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => {
                          setEditId(cat.id);
                          setName(cat.name);
                          setSlug(cat.slug);
                          setSlugTouched(true);
                          setDescription(cat.description);
                          setImageUrl(cat.imageUrl || '');
                          setIsActive(active);
                          setFeedback(null);
                        }}
                        className="p-1.5 border border-[#E4E0D8] hover:border-[#161513] disabled:opacity-50"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmingDelete ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => void handleDelete(cat.id, cat.name)}
                            className="p-1.5 bg-[#8B1E2D] text-white border border-[#8B1E2D] hover:bg-[#6E1522] disabled:opacity-50"
                            aria-label={`Confirm delete ${cat.name}`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1.5 border border-[#E4E0D8] hover:border-[#161513]"
                            aria-label="Cancel delete"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => setConfirmDeleteId(cat.id)}
                          className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D] disabled:opacity-50"
                          aria-label={`Delete ${cat.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------ MUSIC RELEASES TAB (SUPABASE public.music_releases + artists) ------------------ */
export const AdminReleasesTab: React.FC = () => {
  const {
    data,
    supabaseMusicState,
    supabaseArtistsState,
    upsertRelease,
    deleteRelease,
    upsertArtist,
  } = usePublication();
  const {
    status: dbStatus,
    loading: dbLoading,
    mutating,
    error: dbError,
    schemaWarnings,
    releases: dbReleases,
    artists: musicArtists,
    retest,
    createRelease,
    updateRelease,
    toggleReleaseFlags,
    deleteRelease: deleteReleaseFromDb,
    quickCreateArtist,
  } = supabaseMusicState;

  const isSupabaseMode = dbStatus !== 'unconfigured';
  const dbArtists =
    supabaseArtistsState.status === 'connected' && supabaseArtistsState.artists.length > 0
      ? supabaseArtistsState.artists
      : musicArtists;
  const releaseList = isSupabaseMode ? dbReleases : data.releases;
  const artistOptions = isSupabaseMode && dbArtists.length > 0 ? dbArtists : data.artists;

  const [editing, setEditing] = useState<MusicRelease | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  const [selectedArtistId, setSelectedArtistId] = useState('');
  const [artistName, setArtistName] = useState('');
  const [artistSlug, setArtistSlug] = useState('');

  // Inline quick-add artist drawer (writes to public.artists)
  const [showNewArtistForm, setShowNewArtistForm] = useState(false);
  const [newArtistName, setNewArtistName] = useState('');
  const [newArtistCountry, setNewArtistCountry] = useState('Nigeria');
  const [newArtistCity, setNewArtistCity] = useState('Lagos');
  const [newArtistRegion, setNewArtistRegion] = useState<ArtistRegion>('West Africa');
  const [newArtistLabel, setNewArtistLabel] = useState('');
  const [creatingArtist, setCreatingArtist] = useState(false);

  const [releaseType, setReleaseType] = useState<DbReleaseType>('single');
  const [releaseDate, setReleaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [genre, setGenre] = useState('Afro-Gospel');
  const [country, setCountry] = useState('Nigeria');
  const [label, setLabel] = useState('');
  const [coverImage, setCoverImage] = useState(PRESET_COVERS[0]);
  const [bannerImage, setBannerImage] = useState('');
  const [summary, setSummary] = useState('');
  const [reviewVerdict, setReviewVerdict] = useState('');

  // Streaming platforms
  const [spotify, setSpotify] = useState('');
  const [appleMusic, setAppleMusic] = useState('');
  const [youtubeMusic, setYoutubeMusic] = useState('');
  const [youtube, setYoutube] = useState('');
  const [audiomack, setAudiomack] = useState('');
  const [boomplay, setBoomplay] = useState('');
  const [otherPlatforms, setOtherPlatforms] = useState<StreamingPlatformLink[]>([]);

  const [releaseStatus, setReleaseStatus] = useState<ReleaseStatus>('published');
  const [featured, setFeatured] = useState(true);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Search, Filters & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [genreFilter, setGenreFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'published' | 'draft'>('ALL');
  const [sortBy, setSortBy] = useState<'release_date' | 'published_at'>('release_date');

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    releaseList.forEach((r) => {
      if (r.genre?.trim()) set.add(r.genre.trim());
    });
    return Array.from(set).sort();
  }, [releaseList]);

  const filteredReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...releaseList]
      .filter((r) => {
        if (q) {
          const hit =
            r.title.toLowerCase().includes(q) ||
            r.artistName.toLowerCase().includes(q) ||
            r.genre.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (typeFilter !== 'ALL' && r.releaseType !== typeFilter) return false;
        if (genreFilter !== 'ALL' && r.genre.toLowerCase() !== genreFilter.toLowerCase()) {
          return false;
        }
        const effectiveStatus = r.status ?? 'published';
        if (statusFilter !== 'ALL' && effectiveStatus !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'published_at') {
          const aPub = new Date(a.publishedAt || a.createdAt || a.releaseDate).getTime() || 0;
          const bPub = new Date(b.publishedAt || b.createdAt || b.releaseDate).getTime() || 0;
          return bPub - aPub;
        }
        return (new Date(b.releaseDate).getTime() || 0) - (new Date(a.releaseDate).getTime() || 0);
      });
  }, [releaseList, searchQuery, typeFilter, genreFilter, statusFilter, sortBy]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const handleSelectArtist = (idOrEmpty: string) => {
    setSelectedArtistId(idOrEmpty);
    const found = artistOptions.find((a) => a.id === idOrEmpty);
    if (found) {
      setArtistName(found.name);
      setArtistSlug(found.slug);
      if (!editing) {
        if (found.country) setCountry(found.country);
        if (found.genres[0]) setGenre(found.genres[0]);
        if (found.ministryOrLabel) setLabel(found.ministryOrLabel);
      }
    }
  };

  const handleCreateNewArtist = async () => {
    if (!newArtistName.trim()) {
      setFeedback({ type: 'error', text: 'Enter the new artist name first.' });
      return;
    }
    setFeedback(null);

    if (isSupabaseMode) {
      setCreatingArtist(true);
      const res = await quickCreateArtist({
        name: newArtistName.trim(),
        country: newArtistCountry.trim() || 'Nigeria',
        city: newArtistCity.trim() || 'Lagos',
        region: newArtistRegion,
        ministryOrLabel: newArtistLabel.trim() || 'Independent',
      });
      setCreatingArtist(false);

      if (!res.ok || !res.artist) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to add artist into public.artists.',
        });
        return;
      }

      setSelectedArtistId(res.artist.id);
      setArtistName(res.artist.name);
      setArtistSlug(res.artist.slug);
      setCountry(res.artist.country);
      if (res.artist.ministryOrLabel) setLabel(res.artist.ministryOrLabel);
      setNewArtistName('');
      setNewArtistLabel('');
      setShowNewArtistForm(false);
      void supabaseArtistsState.retest();
      setFeedback({
        type: 'success',
        text: `Artist "${res.artist.name}" saved to public.artists and selected.`,
      });
      return;
    }

    // Fallback when Supabase env vars are unconfigured
    const fallbackSlug = slugify(newArtistName.trim());
    upsertArtist({
      name: newArtistName.trim(),
      slug: fallbackSlug,
      country: newArtistCountry.trim() || 'Nigeria',
      city: newArtistCity.trim() || 'Lagos',
      region: newArtistRegion,
      genres: [genre || 'Gospel'],
      photo: '/src/assets/images/artist_portrait_1_1796586509127.jpg',
      shortBio: `${newArtistName.trim()} is a gospel recording artist catalogued on Gospel News House.`,
      fullBio: [`${newArtistName.trim()} is a gospel recording artist catalogued on Gospel News House.`],
      ministryOrLabel: newArtistLabel.trim() || 'Independent',
      socialLinks: {},
      featuredSpotlight: false,
    });
    setArtistName(newArtistName.trim());
    setArtistSlug(fallbackSlug);
    setCountry(newArtistCountry.trim() || 'Nigeria');
    setNewArtistName('');
    setShowNewArtistForm(false);
  };

  const loadForEdit = (r: MusicRelease) => {
    setEditing(r);
    setTitle(r.title);
    setSlug(r.slug);
    setSlugTouched(true);

    const matchedArtist =
      (r.artistId ? artistOptions.find((a) => a.id === r.artistId) : undefined) ||
      (r.artistSlug ? artistOptions.find((a) => a.slug === r.artistSlug) : undefined) ||
      artistOptions.find((a) => a.name.toLowerCase() === r.artistName.toLowerCase());

    setSelectedArtistId(matchedArtist?.id || '');
    setArtistName(r.artistName);
    setArtistSlug(r.artistSlug || matchedArtist?.slug || slugify(r.artistName));
    setReleaseType(normalizeDbReleaseType(r.releaseType) ?? 'single');
    setReleaseDate(r.releaseDate);
    setGenre(r.genre);
    setCountry(r.country);
    setLabel(r.label);
    setCoverImage(r.coverImage);
    setBannerImage(r.bannerImage || '');
    setSummary(r.summary);
    setReviewVerdict(r.reviewVerdict || '');
    setSpotify(r.streamingLinks.spotify || '');
    setAppleMusic(r.streamingLinks.appleMusic || '');
    setYoutubeMusic(r.streamingLinks.youtubeMusic || '');
    setYoutube(r.streamingLinks.youtube || '');
    setAudiomack(r.streamingLinks.audiomack || '');
    setBoomplay(r.streamingLinks.boomplay || '');
    setOtherPlatforms(r.streamingLinks.other ? [...r.streamingLinks.other] : []);
    setReleaseStatus(r.status ?? 'published');
    setFeatured(r.featured);
    setFeedback(null);
  };

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setSelectedArtistId('');
    setArtistName('');
    setArtistSlug('');
    setReleaseType('single');
    setReleaseDate(new Date().toISOString().slice(0, 10));
    setGenre('Afro-Gospel');
    setCountry('Nigeria');
    setLabel('');
    setCoverImage(PRESET_COVERS[0]);
    setBannerImage('');
    setSummary('');
    setReviewVerdict('');
    setSpotify('');
    setAppleMusic('');
    setYoutubeMusic('');
    setYoutube('');
    setAudiomack('');
    setBoomplay('');
    setOtherPlatforms([]);
    setReleaseStatus('published');
    setFeatured(true);
  };

  const handleAddOtherPlatform = () => {
    setOtherPlatforms((prev) => [...prev, { label: '', url: '' }]);
  };

  const handleOtherPlatformChange = (
    index: number,
    field: 'label' | 'url',
    value: string,
  ) => {
    setOtherPlatforms((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  };

  const handleRemoveOtherPlatform = (index: number) => {
    setOtherPlatforms((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'Release title is required.' });
      return;
    }
    if (!artistName.trim()) {
      setFeedback({ type: 'error', text: 'Select an existing artist or enter/create one.' });
      return;
    }
    if (!coverImage.trim()) {
      setFeedback({ type: 'error', text: 'Please upload cover artwork for this release.' });
      return;
    }

    const urlChecks: { label: string; value: string }[] = [
      { label: 'Spotify', value: spotify },
      { label: 'Apple Music', value: appleMusic },
      { label: 'YouTube Music', value: youtubeMusic },
      { label: 'YouTube', value: youtube },
      { label: 'Audiomack', value: audiomack },
      { label: 'Boomplay', value: boomplay },
    ];
    for (const check of urlChecks) {
      if (!isValidStreamingUrlInput(check.value)) {
        setFeedback({
          type: 'error',
          text: `${check.label} link must be a valid URL starting with https:// or http://`,
        });
        return;
      }
    }
    for (const custom of otherPlatforms) {
      if (custom.url.trim() && !isValidStreamingUrlInput(custom.url)) {
        setFeedback({
          type: 'error',
          text: `Streaming link for "${custom.label || 'Other platform'}" must start with https:// or http://`,
        });
        return;
      }
    }

    const validatedReleaseType = normalizeDbReleaseType(releaseType);
    if (!validatedReleaseType) {
      setFeedback({
        type: 'error',
        text: `Invalid release type. Select one of: ${ALLOWED_DB_RELEASE_TYPES.join(', ')}.`,
      });
      return;
    }
    const releaseTypeDisplay = dbReleaseTypeToDisplayLabel(validatedReleaseType);

    const cleanSlug = (slug.trim() ? slugify(slug) : slugify(title)) || slugify(title);
    const cleanedOther = otherPlatforms
      .filter((p) => p.url.trim())
      .map((p) => ({ label: p.label.trim() || 'Listen', url: p.url.trim() }));

    // Only pass artistId if selected directly from Supabase public.artists
    const matchedDbArtist = selectedArtistId
      ? dbArtists.find((a) => a.id === selectedArtistId)
      : undefined;

    if (isSupabaseMode) {
      const payload = {
        slug: cleanSlug,
        title: title.trim(),
        artistId: matchedDbArtist?.id,
        artistName: artistName.trim(),
        artistSlug: artistSlug.trim() || matchedDbArtist?.slug || slugify(artistName.trim()),
        releaseType: validatedReleaseType,
        releaseDate,
        coverImage: coverImage.trim(),
        bannerImage: bannerImage.trim() || undefined,
        genre: genre.trim() || 'Gospel',
        country: country.trim() || 'Nigeria',
        label: label.trim() || 'Independent',
        summary: summary.trim() || `${releaseTypeDisplay} by ${artistName.trim()}.`,
        reviewVerdict: reviewVerdict.trim() || undefined,
        streamingLinks: {
          spotify: spotify.trim() || undefined,
          appleMusic: appleMusic.trim() || undefined,
          youtubeMusic: youtubeMusic.trim() || undefined,
          youtube: youtube.trim() || undefined,
          audiomack: audiomack.trim() || undefined,
          boomplay: boomplay.trim() || undefined,
          other: cleanedOther.length > 0 ? cleanedOther : undefined,
        },
        status: releaseStatus,
        featured,
      };

      const res = editing
        ? await updateRelease(editing.id, payload, editing.coverImage)
        : await createRelease(payload);

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Could not save music release to Supabase.',
        });
        return;
      }

      resetForm();
      setFeedback({
        type: 'success',
        text: res.warning
          ? res.warning
          : `Music release "${res.release?.title}" ${editing ? 'updated' : 'saved'} in public.music_releases.`,
      });
      return;
    }

    upsertRelease({
      id: editing?.id,
      slug: cleanSlug,
      title: title.trim(),
      artistId: matchedDbArtist?.id,
      artistName: artistName.trim(),
      artistSlug: artistSlug.trim() || slugify(artistName.trim()),
      releaseType: releaseTypeDisplay,
      releaseDate,
      coverImage: coverImage.trim() || PRESET_COVERS[0],
      bannerImage: bannerImage.trim() || undefined,
      genre: genre.trim() || 'Gospel',
      country: country.trim() || 'Nigeria',
      label: label.trim() || 'Independent',
      summary: summary.trim() || `${releaseTypeDisplay} by ${artistName.trim()}.`,
      reviewVerdict: reviewVerdict.trim() || undefined,
      streamingLinks: {
        spotify: spotify.trim() || undefined,
        appleMusic: appleMusic.trim() || undefined,
        youtubeMusic: youtubeMusic.trim() || undefined,
        youtube: youtube.trim() || undefined,
        audiomack: audiomack.trim() || undefined,
        boomplay: boomplay.trim() || undefined,
        other: cleanedOther.length > 0 ? cleanedOther : undefined,
      },
      status: releaseStatus,
      featured,
    });
    resetForm();
    setFeedback({
      type: 'info',
      text: 'Saved release locally (configure Supabase environment variables to sync with public.music_releases).',
    });
  };

  const handleToggleFeatured = async (rel: MusicRelease) => {
    setFeedback(null);
    if (isSupabaseMode) {
      const res = await toggleReleaseFlags(rel.id, { featured: !rel.featured });
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to update featured release status.',
        });
      }
      return;
    }
    upsertRelease({ ...rel, featured: !rel.featured });
  };

  const handleToggleStatus = async (rel: MusicRelease) => {
    setFeedback(null);
    const nextStatus: ReleaseStatus = rel.status === 'draft' ? 'published' : 'draft';
    if (isSupabaseMode) {
      const res = await toggleReleaseFlags(rel.id, { status: nextStatus });
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to update release publication status.',
        });
      } else {
        setFeedback({
          type: 'success',
          text: `"${rel.title}" marked as ${nextStatus === 'published' ? 'Published' : 'Draft'}.`,
        });
      }
      return;
    }
    upsertRelease({ ...rel, status: nextStatus });
  };

  const handleConfirmDelete = async (rel: MusicRelease) => {
    setFeedback(null);
    if (isSupabaseMode) {
      const res = await deleteReleaseFromDb(rel);
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to delete release from public.music_releases.',
        });
        return;
      }
      setConfirmDeleteId(null);
      if (editing?.id === rel.id) resetForm();
      setFeedback({ type: 'success', text: `Deleted "${rel.title}" from public.music_releases.` });
      return;
    }

    deleteRelease(rel.id);
    setConfirmDeleteId(null);
    if (editing?.id === rel.id) resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Live Supabase Connection Banner */}
      <div className="bg-white border border-[#E4E0D8] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                dbStatus === 'connected'
                  ? 'bg-[#1F6B43]'
                  : dbStatus === 'error'
                    ? 'bg-[#8B1E2D]'
                    : 'bg-[#D7B36A]'
              }`}
            />
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] font-semibold text-[#161513]">
              Supabase public.music_releases &amp; public.artists —{' '}
              {dbStatus === 'connected'
                ? `Connected (${dbReleases.length} releases · ${dbArtists.length} artists)`
                : dbStatus === 'loading'
                  ? 'Connecting...'
                  : dbStatus === 'unconfigured'
                    ? 'Local Fallback Mode'
                    : 'Connection Error'}
            </span>
          </div>
          {dbError && <p className="mt-1 text-xs text-[#8B1E2D]">{dbError}</p>}
          {schemaWarnings.length > 0 && (
            <div className="mt-1.5 space-y-0.5">
              {schemaWarnings.map((warn, idx) => (
                <p key={idx} className="text-[11px] font-mono text-[#7C5B19]">
                  Note: {warn}
                </p>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            void retest();
            void supabaseArtistsState.retest();
          }}
          disabled={dbLoading}
          className="inline-flex items-center gap-1.5 border border-[#E4E0D8] px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.12em] hover:border-[#161513] disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Catalog</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 border text-xs flex items-start justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-[#FFF5F5] border-[#8B1E2D] text-[#8B1E2D]'
              : feedback.type === 'success'
                ? 'bg-[#F3FAF6] border-[#1F6B43] text-[#1F6B43]'
                : 'bg-[#FAF8F4] border-[#D7B36A] text-[#5C5852]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Release Create / Edit Form */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-4"
        >
          <div className="pb-3 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
            <h3 className="font-editorial text-xl font-bold text-[#161513]">
              {editing ? 'Edit Music Release' : 'Create Music Release'}
            </h3>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-mono uppercase text-[#5C5852] hover:text-[#161513]"
              >
                New Release
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Release Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Grace Upon Grace"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                  URL Slug
                </label>
                {slugTouched && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlugTouched(false);
                      setSlug(slugify(title));
                    }}
                    className="text-[10px] font-mono uppercase text-[#8B1E2D] hover:underline"
                  >
                    Auto-generate
                  </button>
                )}
              </div>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="grace-upon-grace"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>

            {/* Artist Selection + Inline Quick Artist Creator */}
            <div className="space-y-2 border border-[#E4E0D8] bg-[#FAF8F4] p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#161513] font-semibold">
                  Artist (from public.artists) *
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewArtistForm((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.1em] text-[#8B1E2D] hover:underline"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>{showNewArtistForm ? 'Close' : 'Add New Artist'}</span>
                </button>
              </div>

              <select
                value={selectedArtistId}
                onChange={(e) => handleSelectArtist(e.target.value)}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                <option value="">Select existing artist or type below...</option>
                {artistOptions.map((artist) => (
                  <option key={artist.id} value={artist.id}>
                    {artist.name} ({artist.country})
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                value={artistName}
                onChange={(e) => {
                  setArtistName(e.target.value);
                  setSelectedArtistId('');
                  setArtistSlug(slugify(e.target.value));
                }}
                placeholder="Artist display name (or featured collaboration credit) *"
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              />

              {showNewArtistForm && (
                <div className="mt-2 pt-2 border-t border-[#E4E0D8] space-y-2">
                  <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8B1E2D] font-semibold">
                    Quick-Add Artist to public.artists
                  </p>
                  <input
                    type="text"
                    value={newArtistName}
                    onChange={(e) => setNewArtistName(e.target.value)}
                    placeholder="New Artist Name *"
                    className="w-full border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newArtistCountry}
                      onChange={(e) => setNewArtistCountry(e.target.value)}
                      placeholder="Country"
                      className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={newArtistCity}
                      onChange={(e) => setNewArtistCity(e.target.value)}
                      placeholder="City"
                      className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newArtistRegion}
                      onChange={(e) => setNewArtistRegion(e.target.value as ArtistRegion)}
                      className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="West Africa">West Africa</option>
                      <option value="Southern Africa">Southern Africa</option>
                      <option value="East Africa">East Africa</option>
                      <option value="UK & Europe">UK &amp; Europe</option>
                      <option value="North America">North America</option>
                    </select>
                    <input
                      type="text"
                      value={newArtistLabel}
                      onChange={(e) => setNewArtistLabel(e.target.value)}
                      placeholder="Ministry / Label"
                      className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={creatingArtist}
                    onClick={() => void handleCreateNewArtist()}
                    className="bg-[#161513] text-white px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.12em] hover:bg-[#8B1E2D] disabled:opacity-50"
                  >
                    {creatingArtist ? 'Saving Artist...' : 'Save & Select Artist'}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Release Type
                </label>
                <select
                  value={releaseType}
                  onChange={(e) =>
                    setReleaseType(normalizeDbReleaseType(e.target.value) ?? 'single')
                  }
                  className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
                >
                  {RELEASE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Release Date
                </label>
                <input
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Genre
                </label>
                <input
                  type="text"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="Afro-Gospel"
                  className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Country
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Nigeria"
                  className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Record Label / Ministry
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Label or Ministry Imprint"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            {/* Cover Artwork Upload -> gnh-media/music-releases */}
            <MediaImageUpload
              label="Cover Artwork (gnh-media / music-releases)"
              folder="music-releases"
              value={coverImage}
              onChange={setCoverImage}
              required
              allowRemove={false}
              previewAspectClass="aspect-square max-w-[210px]"
            />

            <MediaImageUpload
              label="Slideshow Widescreen Banner (Optional)"
              folder="music-releases"
              value={bannerImage}
              onChange={setBannerImage}
              allowRemove
              previewAspectClass="aspect-[16/9]"
            />

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Description / Editorial Notes
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write release background, scripture inspiration, production notes..."
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Editorial Verdict (Optional)
              </label>
              <input
                type="text"
                value={reviewVerdict}
                onChange={(e) => setReviewVerdict(e.target.value)}
                placeholder="e.g. GNH Critic Pick — Standout vocal arrangement"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            {/* Streaming Links (saved to streaming_links JSONB) */}
            <div className="border-t border-[#E4E0D8] pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#161513] font-semibold">
                  Streaming Platforms
                </p>
                <span className="text-[10px] font-mono text-[#5C5852]">
                  Only valid links display publicly
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="url"
                  value={spotify}
                  onChange={(e) => setSpotify(e.target.value)}
                  placeholder="Spotify URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={appleMusic}
                  onChange={(e) => setAppleMusic(e.target.value)}
                  placeholder="Apple Music URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={youtubeMusic}
                  onChange={(e) => setYoutubeMusic(e.target.value)}
                  placeholder="YouTube Music URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={youtube}
                  onChange={(e) => setYoutube(e.target.value)}
                  placeholder="YouTube Video URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={audiomack}
                  onChange={(e) => setAudiomack(e.target.value)}
                  placeholder="Audiomack URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={boomplay}
                  onChange={(e) => setBoomplay(e.target.value)}
                  placeholder="Boomplay URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
              </div>

              {/* Other Streaming Platforms */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                    Other Streaming Platforms
                  </span>
                  <button
                    type="button"
                    onClick={handleAddOtherPlatform}
                    className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-[#8B1E2D] hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Platform</span>
                  </button>
                </div>
                {otherPlatforms.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => handleOtherPlatformChange(idx, 'label', e.target.value)}
                      placeholder="Platform (e.g. Tidal)"
                      className="col-span-4 border border-[#E4E0D8] px-2 py-1.5 text-xs"
                    />
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) => handleOtherPlatformChange(idx, 'url', e.target.value)}
                      placeholder="https://..."
                      className="col-span-7 border border-[#E4E0D8] px-2 py-1.5 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveOtherPlatform(idx)}
                      className="col-span-1 p-1.5 text-[#8B1E2D] hover:bg-[#FAF8F4]"
                      aria-label="Remove platform"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Publishing & Featured Controls */}
            <div className="border-t border-[#E4E0D8] pt-3 space-y-2.5">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Publication Status
                </label>
                <select
                  value={releaseStatus}
                  onChange={(e) => setReleaseStatus(e.target.value as ReleaseStatus)}
                  className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
                >
                  <option value="published">Published (Visible on Public Website)</option>
                  <option value="draft">Draft (Hidden from Public Website)</option>
                </select>
              </div>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-[#8B1E2D]"
                />
                <span>Featured Release &amp; Top 5 Slideshow Eligible</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={mutating}
              className="bg-[#8B1E2D] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] disabled:opacity-50"
            >
              {mutating
                ? 'Saving...'
                : editing
                  ? 'Save Changes'
                  : releaseStatus === 'draft'
                    ? 'Save Draft'
                    : 'Publish Release'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="border border-[#E4E0D8] px-4 py-2 text-xs uppercase hover:border-[#161513]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Release Catalog List + Search / Filters / Sort */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#E4E0D8] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search releases by title or artist..."
                  className="w-full border border-[#E4E0D8] pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'release_date' | 'published_at')}
                className="border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono"
              >
                <option value="release_date">Sort: Newest Release</option>
                <option value="published_at">Sort: Publication Date</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Types</option>
                <option value="Single">Single</option>
                <option value="Album">Album</option>
                <option value="EP">EP</option>
                <option value="Collaboration">Collaboration</option>
                <option value="Music Video">Music Video</option>
                <option value="Music Review">Music Review</option>
              </select>

              <select
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Genres</option>
                {availableGenres.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | 'published' | 'draft')
                }
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Statuses ({releaseList.length})</option>
                <option value="published">
                  Published ({releaseList.filter((r) => r.status !== 'draft').length})
                </option>
                <option value="draft">
                  Draft ({releaseList.filter((r) => r.status === 'draft').length})
                </option>
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
            {filteredReleases.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5C5852]">
                No music releases match the current filters.
              </div>
            ) : (
              filteredReleases.map((rel) => {
                const isDraft = rel.status === 'draft';
                const platforms = extractValidStreamingPlatforms(rel);

                return (
                  <div
                    key={rel.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={rel.coverImage}
                        alt={rel.title}
                        className="w-16 h-16 object-cover border border-[#E4E0D8] shrink-0 bg-[#FAF8F4]"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em]">
                          <span className="text-[#8B1E2D] font-semibold">{rel.releaseType}</span>
                          <span>·</span>
                          <span
                            className={`px-1.5 py-0.5 border ${
                              isDraft
                                ? 'bg-[#FAF8F4] border-[#D7B36A] text-[#7C5B19]'
                                : 'bg-[#F3FAF6] border-[#1F6B43]/40 text-[#1F6B43]'
                            }`}
                          >
                            {isDraft ? 'Draft' : 'Published'}
                          </span>
                          {rel.featured && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#161513] text-[#D7B36A]">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Featured</span>
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-editorial text-lg font-bold text-[#161513] leading-snug">
                          {rel.title}
                        </p>
                        <p className="text-xs text-[#43403B]">
                          {rel.artistName} · {rel.genre} · {formatEditorialDate(rel.releaseDate)}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#5C5852]">
                          <span>/{rel.slug}</span>
                          {platforms.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-[#161513]">
                                {platforms.map((p) => p.label).join(', ')}
                              </span>
                            </>
                          )}
                          {!isDraft && (
                            <a
                              href={`/music/${rel.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#8B1E2D] hover:underline ml-1"
                            >
                              <span>View</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleToggleStatus(rel)}
                        title={isDraft ? 'Publish release' : 'Move to draft'}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E4E0D8] text-[10px] font-mono uppercase hover:border-[#161513] disabled:opacity-50"
                      >
                        <Power className="w-3 h-3" />
                        <span>{isDraft ? 'Publish' : 'Set Draft'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleToggleFeatured(rel)}
                        className="px-2.5 py-1 border border-[#E4E0D8] text-[10px] font-mono uppercase hover:border-[#161513] disabled:opacity-50"
                      >
                        {rel.featured ? 'Unfeature' : 'Feature'}
                      </button>

                      <button
                        type="button"
                        onClick={() => loadForEdit(rel)}
                        className="p-1.5 border border-[#E4E0D8] hover:border-[#161513]"
                        aria-label={`Edit ${rel.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteId === rel.id ? (
                        <div className="inline-flex items-center gap-1 border border-[#8B1E2D] px-1.5 py-0.5 bg-[#FFF5F5]">
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => void handleConfirmDelete(rel)}
                            className="p-1 text-[#8B1E2D] hover:opacity-75"
                            aria-label="Confirm delete release"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1 text-[#5C5852] hover:opacity-75"
                            aria-label="Cancel delete release"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rel.id)}
                          className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D]"
                          aria-label={`Delete ${rel.title}`}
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

/* ------------------ ARTISTS TAB (SUPABASE public.artists) ------------------ */
const DEFAULT_ARTIST_AVATAR = '/src/assets/images/artist_portrait_1_1796586509127.jpg';

export const AdminArtistsTab: React.FC = () => {
  const {
    data,
    supabaseArtistsState,
    supabaseMusicState,
    upsertArtist,
    deleteArtist,
  } = usePublication();
  const {
    status: dbStatus,
    loading: dbLoading,
    mutating,
    error: dbError,
    schemaWarnings,
    artists: dbArtists,
    retest,
    createArtist,
    updateArtist,
    toggleArtistFlags,
    deleteArtist: deleteArtistFromDb,
  } = supabaseArtistsState;

  const isSupabaseMode = dbStatus !== 'unconfigured';
  const artistList = isSupabaseMode ? dbArtists : data.artists;

  const [editing, setEditing] = useState<ArtistProfile | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [country, setCountry] = useState('Nigeria');
  const [city, setCity] = useState('Lagos');
  const [region, setRegion] = useState<ArtistRegion>('West Africa');
  const [genres, setGenres] = useState('Afro-Gospel, Worship');
  const [ministryOrLabel, setMinistryOrLabel] = useState('');
  const [profileImage, setProfileImage] = useState(DEFAULT_ARTIST_AVATAR);
  const [coverImage, setCoverImage] = useState('');
  const [shortBio, setShortBio] = useState('');
  const [fullBioText, setFullBioText] = useState('');

  const [website, setWebsite] = useState('');
  const [instagram, setInstagram] = useState('');
  const [facebook, setFacebook] = useState('');
  const [youtube, setYoutube] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [xUrl, setXUrl] = useState('');
  const [spotify, setSpotify] = useState('');

  const [featuredSpotlight, setFeaturedSpotlight] = useState(false);
  const [verified, setVerified] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState<'ALL' | ArtistRegion>('ALL');
  const [badgeFilter, setBadgeFilter] = useState<'ALL' | 'featured' | 'verified'>('ALL');

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    artistList.forEach((a) => {
      if (a.country?.trim()) set.add(a.country.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [artistList]);

  const filteredArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artistList.filter((ar) => {
      if (countryFilter !== 'ALL' && ar.country.toLowerCase() !== countryFilter.toLowerCase()) {
        return false;
      }
      if (regionFilter !== 'ALL' && ar.region !== regionFilter) {
        return false;
      }
      if (badgeFilter === 'featured' && !ar.featuredSpotlight) return false;
      if (badgeFilter === 'verified' && !ar.verified) return false;
      if (q) {
        const hay = `${ar.name} ${ar.slug} ${ar.country} ${ar.city} ${ar.genres.join(' ')} ${ar.ministryOrLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [artistList, countryFilter, regionFilter, badgeFilter, searchQuery]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const loadForEdit = (a: ArtistProfile) => {
    setEditing(a);
    setName(a.name);
    setSlug(a.slug);
    setSlugTouched(true);
    setCountry(a.country);
    setCity(a.city);
    setRegion(a.region);
    setGenres(a.genres.join(', '));
    setMinistryOrLabel(a.ministryOrLabel);
    setProfileImage(a.photo);
    setCoverImage(a.coverImage || '');
    setShortBio(a.shortBio);
    setFullBioText((a.fullBio || []).join('\n\n'));
    setWebsite(a.socialLinks?.website || '');
    setInstagram(a.socialLinks?.instagram || '');
    setFacebook(a.socialLinks?.facebook || '');
    setYoutube(a.socialLinks?.youtube || '');
    setTiktok(a.socialLinks?.tiktok || '');
    setXUrl(a.socialLinks?.x || '');
    setSpotify(a.socialLinks?.spotify || '');
    setFeaturedSpotlight(Boolean(a.featuredSpotlight));
    setVerified(Boolean(a.verified));
    setFeedback(null);
  };

  const resetForm = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setSlugTouched(false);
    setCountry('Nigeria');
    setCity('Lagos');
    setRegion('West Africa');
    setGenres('Afro-Gospel, Worship');
    setMinistryOrLabel('');
    setProfileImage(DEFAULT_ARTIST_AVATAR);
    setCoverImage('');
    setShortBio('');
    setFullBioText('');
    setWebsite('');
    setInstagram('');
    setFacebook('');
    setYoutube('');
    setTiktok('');
    setXUrl('');
    setSpotify('');
    setFeaturedSpotlight(false);
    setVerified(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!name.trim()) {
      setFeedback({ type: 'error', text: 'Artist or choir name is required.' });
      return;
    }

    const urlChecks: { label: string; value: string }[] = [
      { label: 'Official Website', value: website },
      { label: 'Instagram', value: instagram },
      { label: 'Facebook', value: facebook },
      { label: 'YouTube', value: youtube },
      { label: 'TikTok', value: tiktok },
      { label: 'X', value: xUrl },
      { label: 'Spotify', value: spotify },
    ];
    for (const check of urlChecks) {
      if (!isValidArtistUrlInput(check.value)) {
        setFeedback({
          type: 'error',
          text: `${check.label} URL must start with https:// or http://`,
        });
        return;
      }
    }

    const cleanSlug = (slug.trim() ? slugify(slug) : slugify(name)) || slugify(name);
    const parsedGenres = genres
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);
    const cleanShortBio =
      shortBio.trim() ||
      `${name.trim()} — Gospel artist from ${city.trim() || country.trim()}.`;
    const parsedFullBio = fullBioText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const cleanProfileImage = profileImage.trim() || DEFAULT_ARTIST_AVATAR;

    const payload = {
      slug: cleanSlug,
      name: name.trim(),
      country: country.trim() || 'Nigeria',
      city: city.trim() || 'Lagos',
      region,
      genres: parsedGenres.length > 0 ? parsedGenres : ['Gospel'],
      profileImage: cleanProfileImage,
      coverImage: coverImage.trim() || undefined,
      shortBio: cleanShortBio,
      fullBio: parsedFullBio.length > 0 ? parsedFullBio : [cleanShortBio],
      ministryOrLabel: ministryOrLabel.trim() || 'Independent Ministry',
      socialLinks: {
        instagram: instagram.trim() || undefined,
        facebook: facebook.trim() || undefined,
        youtube: youtube.trim() || undefined,
        tiktok: tiktok.trim() || undefined,
        x: xUrl.trim() || undefined,
        spotify: spotify.trim() || undefined,
        website: website.trim() || undefined,
      },
      featuredSpotlight,
      verified,
    };

    if (isSupabaseMode) {
      const res = editing
        ? await updateArtist(
            editing.id,
            payload,
            editing.photo,
            editing.coverImage,
          )
        : await createArtist(payload);

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Could not save artist profile to Supabase.',
        });
        return;
      }

      void supabaseMusicState.retest();
      resetForm();
      setFeedback({
        type: 'success',
        text: res.warning
          ? res.warning
          : `Artist "${res.artist?.name}" ${editing ? 'updated' : 'saved'} in public.artists.`,
      });
      return;
    }

    upsertArtist({
      id: editing?.id,
      slug: payload.slug,
      name: payload.name,
      country: payload.country,
      city: payload.city,
      region: payload.region,
      genres: payload.genres,
      photo: payload.profileImage,
      coverImage: payload.coverImage,
      shortBio: payload.shortBio,
      fullBio: payload.fullBio,
      ministryOrLabel: payload.ministryOrLabel,
      socialLinks: payload.socialLinks,
      featuredSpotlight: payload.featuredSpotlight,
      verified: payload.verified,
    });
    resetForm();
    setFeedback({
      type: 'info',
      text: 'Saved artist locally (configure Supabase environment variables to sync with public.artists).',
    });
  };

  const handleToggleFeatured = async (ar: ArtistProfile) => {
    setFeedback(null);
    if (isSupabaseMode) {
      const res = await toggleArtistFlags(ar.id, { featuredSpotlight: !ar.featuredSpotlight });
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to update featured spotlight flag.',
        });
      } else {
        void supabaseMusicState.retest();
        setFeedback({
          type: 'success',
          text: res.warning
            ? res.warning
            : `"${ar.name}" ${!ar.featuredSpotlight ? 'added to' : 'removed from'} Artist Spotlight.`,
        });
      }
      return;
    }
    upsertArtist({ ...ar, featuredSpotlight: !ar.featuredSpotlight });
  };

  const handleToggleVerified = async (ar: ArtistProfile) => {
    setFeedback(null);
    if (isSupabaseMode) {
      const res = await toggleArtistFlags(ar.id, { verified: !ar.verified });
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to update verified badge status.',
        });
      } else {
        void supabaseMusicState.retest();
        setFeedback({
          type: 'success',
          text: res.warning
            ? res.warning
            : `"${ar.name}" marked as ${!ar.verified ? 'Verified' : 'Unverified'}.`,
        });
      }
      return;
    }
    upsertArtist({ ...ar, verified: !ar.verified });
  };

  const handleConfirmDelete = async (ar: ArtistProfile) => {
    setFeedback(null);
    if (isSupabaseMode) {
      const res = await deleteArtistFromDb(ar);
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to delete artist from public.artists.',
        });
        return;
      }
      setConfirmDeleteId(null);
      if (editing?.id === ar.id) resetForm();
      void supabaseMusicState.retest();
      setFeedback({
        type: 'success',
        text: `Deleted "${ar.name}" from public.artists.`,
      });
      return;
    }

    deleteArtist(ar.id);
    setConfirmDeleteId(null);
    if (editing?.id === ar.id) resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Live Supabase Connection Banner */}
      <div className="bg-white border border-[#E4E0D8] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                dbStatus === 'connected'
                  ? 'bg-[#1F6B43]'
                  : dbStatus === 'error'
                    ? 'bg-[#8B1E2D]'
                    : 'bg-[#D7B36A]'
              }`}
            />
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] font-semibold text-[#161513]">
              Supabase public.artists —{' '}
              {dbStatus === 'connected'
                ? `Connected (${dbArtists.length} artists)`
                : dbStatus === 'loading'
                  ? 'Connecting...'
                  : dbStatus === 'unconfigured'
                    ? 'Local Fallback Mode'
                    : 'Connection Error'}
            </span>
          </div>
          {dbError && <p className="mt-1 text-xs text-[#8B1E2D]">{dbError}</p>}
          {schemaWarnings.length > 0 && (
            <div className="mt-1.5 space-y-0.5">
              {schemaWarnings.map((warn, idx) => (
                <p key={idx} className="text-[11px] font-mono text-[#7C5B19]">
                  Note: {warn}
                </p>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void retest()}
          disabled={dbLoading}
          className="inline-flex items-center gap-1.5 border border-[#E4E0D8] px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.12em] hover:border-[#161513] disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Artists</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 border text-xs flex items-start justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-[#FFF5F5] border-[#8B1E2D] text-[#8B1E2D]'
              : feedback.type === 'success'
                ? 'bg-[#F3FAF6] border-[#1F6B43] text-[#1F6B43]'
                : 'bg-[#FAF8F4] border-[#D7B36A] text-[#5C5852]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Artist Create / Edit Form */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-4"
        >
          <div className="pb-3 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
            <h3 className="font-editorial text-xl font-bold text-[#161513]">
              {editing ? 'Edit Artist Profile' : 'Add Gospel Artist'}
            </h3>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-mono uppercase text-[#5C5852] hover:text-[#161513]"
              >
                New Artist
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Artist or Choir Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Adaeze Nwachukwu"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                  URL Slug
                </label>
                {slugTouched && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlugTouched(false);
                      setSlug(slugify(name));
                    }}
                    className="text-[10px] font-mono uppercase text-[#8B1E2D] hover:underline"
                  >
                    Auto-generate
                  </button>
                )}
              </div>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="adaeze-nwachukwu"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Nigeria"
                  className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Lagos"
                  className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Region
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as ArtistRegion)}
                  className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
                >
                  <option value="West Africa">West Africa</option>
                  <option value="Southern Africa">Southern Africa</option>
                  <option value="East Africa">East Africa</option>
                  <option value="UK & Europe">UK &amp; Europe</option>
                  <option value="North America">North America</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                  Ministry / Label
                </label>
                <input
                  type="text"
                  value={ministryOrLabel}
                  onChange={(e) => setMinistryOrLabel(e.target.value)}
                  placeholder="Independent Ministry"
                  className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Music Genres (comma separated)
              </label>
              <input
                type="text"
                value={genres}
                onChange={(e) => setGenres(e.target.value)}
                placeholder="Afro-Gospel, Contemporary Worship"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            {/* Artist Profile Picture & Cover Image Uploads -> gnh-media/artists */}
            <MediaImageUpload
              label="Artist Profile Photo (gnh-media / artists)"
              folder="artists"
              value={profileImage}
              onChange={setProfileImage}
              allowRemove
              previewAspectClass="aspect-[4/3] max-w-[240px]"
            />

            <MediaImageUpload
              label="Artist Cover Image (Optional)"
              folder="artists"
              value={coverImage}
              onChange={setCoverImage}
              allowRemove
              previewAspectClass="aspect-[16/9]"
            />

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Short Editorial Bio
              </label>
              <textarea
                rows={2}
                value={shortBio}
                onChange={(e) => setShortBio(e.target.value)}
                placeholder="One-sentence summary shown on artist cards and homepage spotlight..."
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Full Biography (Separate paragraphs with a blank line)
              </label>
              <textarea
                rows={4}
                value={fullBioText}
                onChange={(e) => setFullBioText(e.target.value)}
                placeholder="Full ministry journey, vocal background, discography highlights..."
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>

            {/* Official Website & Social Media Links */}
            <div className="border-t border-[#E4E0D8] pt-3 space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#161513] font-semibold">
                Official Website &amp; Social Media
              </p>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Official Website (https://...)"
                className="w-full border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="url"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="Instagram URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  placeholder="Facebook URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={youtube}
                  onChange={(e) => setYoutube(e.target.value)}
                  placeholder="YouTube URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={tiktok}
                  onChange={(e) => setTiktok(e.target.value)}
                  placeholder="TikTok URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={xUrl}
                  onChange={(e) => setXUrl(e.target.value)}
                  placeholder="X (Twitter) URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="url"
                  value={spotify}
                  onChange={(e) => setSpotify(e.target.value)}
                  placeholder="Spotify Artist URL (https://...)"
                  className="border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            </div>

            {/* Featured & Verified Controls */}
            <div className="border-t border-[#E4E0D8] pt-3 space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={featuredSpotlight}
                  onChange={(e) => setFeaturedSpotlight(e.target.checked)}
                  className="accent-[#8B1E2D]"
                />
                <span>Featured Artist (Homepage Spotlight)</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(e) => setVerified(e.target.checked)}
                  className="accent-[#8B1E2D]"
                />
                <span>Verified Artist Profile Badge</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={mutating}
              className="bg-[#8B1E2D] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] disabled:opacity-50"
            >
              {mutating ? 'Saving...' : editing ? 'Update Artist' : 'Save Artist'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="border border-[#E4E0D8] px-4 py-2 text-xs uppercase hover:border-[#161513]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Artist Profiles List + Search & Filters */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#E4E0D8] p-4 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search artists by name, country, genre, or ministry..."
                className="w-full border border-[#E4E0D8] pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                aria-label="Filter by country"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Countries</option>
                {availableCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by region"
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as 'ALL' | ArtistRegion)}
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Regions</option>
                <option value="West Africa">West Africa</option>
                <option value="Southern Africa">Southern Africa</option>
                <option value="East Africa">East Africa</option>
                <option value="UK & Europe">UK &amp; Europe</option>
                <option value="North America">North America</option>
              </select>

              <select
                aria-label="Filter by spotlight or verification"
                value={badgeFilter}
                onChange={(e) =>
                  setBadgeFilter(e.target.value as 'ALL' | 'featured' | 'verified')
                }
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Profiles ({artistList.length})</option>
                <option value="featured">
                  Featured ({artistList.filter((a) => a.featuredSpotlight).length})
                </option>
                <option value="verified">
                  Verified ({artistList.filter((a) => a.verified).length})
                </option>
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
            {filteredArtists.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5C5852]">
                No artist profiles match the current filters.
              </div>
            ) : (
              filteredArtists.map((ar) => {
                const socialCount = Object.values(ar.socialLinks || {}).filter(Boolean).length;

                return (
                  <div
                    key={ar.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={ar.photo}
                        alt={ar.name}
                        className="w-16 h-16 object-cover border border-[#E4E0D8] shrink-0 bg-[#FAF8F4]"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em]">
                          <span className="text-[#8B1E2D] font-semibold">
                            {ar.city}, {ar.country}
                          </span>
                          <span>·</span>
                          <span className="text-[#5C5852]">{ar.region}</span>
                          {ar.featuredSpotlight && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#161513] text-[#D7B36A]">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Featured</span>
                            </span>
                          )}
                          {ar.verified && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#F3FAF6] border border-[#1F6B43]/40 text-[#1F6B43]">
                              <BadgeCheck className="w-2.5 h-2.5" />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>

                        <p className="mt-1 font-editorial text-lg font-bold text-[#161513] leading-snug">
                          {ar.name}
                        </p>
                        <p className="text-xs text-[#43403B]">
                          {ar.genres.join(' · ')} · {ar.ministryOrLabel}
                        </p>
                        <p className="mt-1 text-xs text-[#5C5852] line-clamp-2">{ar.shortBio}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#5C5852]">
                          <span>/artists/{ar.slug}</span>
                          <span>·</span>
                          <span>{socialCount} links</span>
                          <a
                            href={`/artists/${ar.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[#8B1E2D] hover:underline ml-1"
                          >
                            <span>View Profile</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleToggleFeatured(ar)}
                        className="px-2.5 py-1 border border-[#E4E0D8] text-[10px] font-mono uppercase hover:border-[#161513] disabled:opacity-50"
                      >
                        {ar.featuredSpotlight ? 'Unfeature' : 'Feature'}
                      </button>

                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleToggleVerified(ar)}
                        className="px-2.5 py-1 border border-[#E4E0D8] text-[10px] font-mono uppercase hover:border-[#161513] disabled:opacity-50"
                      >
                        {ar.verified ? 'Unverify' : 'Verify'}
                      </button>

                      <button
                        type="button"
                        onClick={() => loadForEdit(ar)}
                        className="p-1.5 border border-[#E4E0D8] hover:border-[#161513]"
                        aria-label={`Edit ${ar.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteId === ar.id ? (
                        <div className="inline-flex items-center gap-1 border border-[#8B1E2D] px-1.5 py-0.5 bg-[#FFF5F5]">
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => void handleConfirmDelete(ar)}
                            className="p-1 text-[#8B1E2D] hover:opacity-75"
                            aria-label="Confirm delete artist"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1 text-[#5C5852] hover:opacity-75"
                            aria-label="Cancel delete artist"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ar.id)}
                          className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D]"
                          aria-label={`Delete ${ar.name}`}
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

/* ------------------ EVENTS TAB (SUPABASE public.events) ------------------ */
const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  published: 'Published',
  draft: 'Draft',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

const EVENT_STATUS_BADGE_CLASS: Record<EventStatus, string> = {
  published: 'bg-[#F3FAF6] border-[#1F6B43]/40 text-[#1F6B43]',
  draft: 'bg-[#FAF8F4] border-[#D7B36A] text-[#7C5B19]',
  cancelled: 'bg-[#FFF5F5] border-[#8B1E2D]/50 text-[#8B1E2D]',
  completed: 'bg-[#F0EFEA] border-[#5C5852]/40 text-[#43403B]',
};

export const AdminEventsTab: React.FC = () => {
  const { data, supabaseEventsState, upsertEvent, deleteEvent } = usePublication();
  const {
    status: dbStatus,
    loading: dbLoading,
    mutating,
    error: dbError,
    schemaWarnings,
    events: dbEvents,
    retest,
    createEvent,
    updateEvent,
    updateEventFlags,
    deleteEvent: deleteEventFromDb,
  } = supabaseEventsState;

  const isSupabaseMode = dbStatus !== 'unconfigured';
  const eventList = isSupabaseMode ? dbEvents : data.events;

  const [editing, setEditing] = useState<GospelEvent | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<GospelEvent['category']>('Worship Night');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [time, setTime] = useState('18:00 WAT');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('Lagos');
  const [country, setCountry] = useState('Nigeria');
  const [organizer, setOrganizer] = useState('');
  const [admission, setAdmission] = useState('');
  const [ticketUrl, setTicketUrl] = useState('');
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [posterImage, setPosterImage] = useState(PRESET_COVERS[2]);
  const [description, setDescription] = useState('');
  const [eventStatus, setEventStatus] = useState<EventStatus>('published');
  const [featured, setFeatured] = useState(true);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EventStatus>('ALL');
  const [timeframeFilter, setTimeframeFilter] = useState<'ALL' | 'upcoming' | 'past'>('ALL');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...eventList]
      .filter((evt) => {
        if (q) {
          const hit =
            evt.title.toLowerCase().includes(q) ||
            evt.venue.toLowerCase().includes(q) ||
            evt.city.toLowerCase().includes(q) ||
            evt.country.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (categoryFilter !== 'ALL' && evt.category !== categoryFilter) return false;
        const effectiveStatus = evt.status ?? 'published';
        if (statusFilter !== 'ALL' && effectiveStatus !== statusFilter) return false;
        if (timeframeFilter === 'upcoming' && isPastEvent(evt)) return false;
        if (timeframeFilter === 'past' && !isPastEvent(evt)) return false;
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.date).getTime() || 0;
        const tb = new Date(b.date).getTime() || 0;
        return sortOrder === 'asc' ? ta - tb : tb - ta;
      });
  }, [eventList, searchQuery, categoryFilter, statusFilter, timeframeFilter, sortOrder]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const loadForEdit = (evt: GospelEvent) => {
    setEditing(evt);
    setTitle(evt.title);
    setSlug(evt.slug);
    setSlugTouched(true);
    setCategory(evt.category);
    setDate(evt.date);
    setEndDate(evt.endDate || '');
    setTime(evt.time);
    setVenue(evt.venue);
    setCity(evt.city);
    setCountry(evt.country);
    setOrganizer(evt.organizer || '');
    setAdmission(evt.admission || '');
    setTicketUrl(evt.ticketUrl || '');
    setRegistrationUrl(evt.registrationUrl || '');
    setPosterImage(evt.posterImage);
    setDescription(evt.description);
    setEventStatus(evt.status ?? 'published');
    setFeatured(evt.featured);
    setFeedback(null);
  };

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setSlugTouched(false);
    setCategory('Worship Night');
    setDate(new Date().toISOString().slice(0, 10));
    setEndDate('');
    setTime('18:00 WAT');
    setVenue('');
    setCity('Lagos');
    setCountry('Nigeria');
    setOrganizer('');
    setAdmission('');
    setTicketUrl('');
    setRegistrationUrl('');
    setPosterImage(PRESET_COVERS[2]);
    setDescription('');
    setEventStatus('published');
    setFeatured(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'Event title is required.' });
      return;
    }
    if (!venue.trim()) {
      setFeedback({ type: 'error', text: 'Venue name is required.' });
      return;
    }
    if (!posterImage.trim()) {
      setFeedback({ type: 'error', text: 'Please upload an event banner image.' });
      return;
    }
    if (!isValidEventUrlInput(ticketUrl)) {
      setFeedback({
        type: 'error',
        text: 'Ticket URL must be a valid link starting with https:// or http://',
      });
      return;
    }
    if (!isValidEventUrlInput(registrationUrl)) {
      setFeedback({
        type: 'error',
        text: 'Registration URL must be a valid link starting with https:// or http://',
      });
      return;
    }
    if (endDate && endDate < date) {
      setFeedback({
        type: 'error',
        text: 'End date cannot be earlier than the event start date.',
      });
      return;
    }

    const cleanSlug = (slug.trim() ? slugify(slug) : slugify(title)) || slugify(title);

    if (isSupabaseMode) {
      const payload = {
        slug: cleanSlug,
        title: title.trim(),
        category,
        date,
        endDate: endDate.trim() || undefined,
        time: time.trim() || '18:00',
        venue: venue.trim(),
        city: city.trim() || 'Lagos',
        country: country.trim() || 'Nigeria',
        posterImage: posterImage.trim(),
        description: description.trim() || `${title.trim()} at ${venue.trim()}.`,
        ticketUrl: ticketUrl.trim() || undefined,
        registrationUrl: registrationUrl.trim() || undefined,
        organizer: organizer.trim() || undefined,
        admission: admission.trim() || undefined,
        status: eventStatus,
        featured,
      };

      const res = editing
        ? await updateEvent(editing.id, payload, editing.posterImage)
        : await createEvent(payload);

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to save event in Supabase public.events.',
        });
        return;
      }

      resetForm();
      setFeedback({
        type: 'success',
        text: res.warning
          ? res.warning
          : `Event "${res.event?.title}" ${editing ? 'updated' : 'saved'} in public.events.`,
      });
      return;
    }

    upsertEvent({
      id: editing?.id,
      slug: cleanSlug,
      title: title.trim(),
      category,
      date,
      endDate: endDate.trim() || undefined,
      time: time.trim() || '18:00',
      venue: venue.trim(),
      city: city.trim() || 'Lagos',
      country: country.trim() || 'Nigeria',
      posterImage: posterImage.trim() || PRESET_COVERS[2],
      description: description.trim() || `${title.trim()} at ${venue.trim()}.`,
      ticketUrl: ticketUrl.trim() || registrationUrl.trim() || '',
      registrationUrl: registrationUrl.trim() || undefined,
      organizer: organizer.trim() || undefined,
      admission: admission.trim() || undefined,
      status: eventStatus,
      featured,
    });
    resetForm();
    setFeedback({
      type: 'info',
      text: 'Saved event locally (configure Supabase environment variables to sync with public.events).',
    });
  };

  const handleQuickStatusChange = async (evt: GospelEvent, nextStatus: EventStatus) => {
    setFeedback(null);
    if (isSupabaseMode) {
      const res = await updateEventFlags(evt.id, { status: nextStatus });
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to update event status.',
        });
      } else {
        setFeedback({
          type: 'success',
          text: `"${evt.title}" updated to ${EVENT_STATUS_LABELS[nextStatus]}.`,
        });
      }
      return;
    }
    upsertEvent({ ...evt, status: nextStatus });
  };

  const handleConfirmDelete = async (evt: GospelEvent) => {
    setFeedback(null);
    if (isSupabaseMode) {
      const res = await deleteEventFromDb(evt);
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Unable to delete event from public.events.',
        });
        return;
      }
      setConfirmDeleteId(null);
      if (editing?.id === evt.id) resetForm();
      setFeedback({ type: 'success', text: `Deleted "${evt.title}" from public.events.` });
      return;
    }

    deleteEvent(evt.id);
    setConfirmDeleteId(null);
    if (editing?.id === evt.id) resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Live Supabase Connection Banner */}
      <div className="bg-white border border-[#E4E0D8] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                dbStatus === 'connected'
                  ? 'bg-[#1F6B43]'
                  : dbStatus === 'error'
                    ? 'bg-[#8B1E2D]'
                    : 'bg-[#D7B36A]'
              }`}
            />
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] font-semibold text-[#161513]">
              Supabase public.events —{' '}
              {dbStatus === 'connected'
                ? `Connected (${dbEvents.length} events)`
                : dbStatus === 'loading'
                  ? 'Connecting...'
                  : dbStatus === 'unconfigured'
                    ? 'Local Fallback Mode'
                    : 'Connection Error'}
            </span>
          </div>
          {dbError && <p className="mt-1 text-xs text-[#8B1E2D]">{dbError}</p>}
          {schemaWarnings.length > 0 && (
            <div className="mt-1.5 space-y-0.5">
              {schemaWarnings.map((warn, idx) => (
                <p key={idx} className="text-[11px] font-mono text-[#7C5B19]">
                  Note: {warn}
                </p>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void retest()}
          disabled={dbLoading}
          className="inline-flex items-center gap-1.5 border border-[#E4E0D8] px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.12em] hover:border-[#161513] disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Events</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 border text-xs flex items-start justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-[#FFF5F5] border-[#8B1E2D] text-[#8B1E2D]'
              : feedback.type === 'success'
                ? 'bg-[#F3FAF6] border-[#1F6B43] text-[#1F6B43]'
                : 'bg-[#FAF8F4] border-[#D7B36A] text-[#5C5852]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-3.5"
        >
          <div className="pb-3 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
            <h3 className="font-editorial text-xl font-bold text-[#161513]">
              {editing ? 'Edit Event' : 'Create Gospel Event'}
            </h3>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-mono uppercase text-[#5C5852] hover:text-[#161513]"
              >
                New Event
              </button>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
              Event Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Alabaster Night of Psalms & Brass"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                URL Slug
              </label>
              {slugTouched && (
                <button
                  type="button"
                  onClick={() => {
                    setSlugTouched(false);
                    setSlug(slugify(title));
                  }}
                  className="text-[10px] font-mono uppercase text-[#8B1E2D] hover:underline"
                >
                  Auto-generate
                </button>
              )}
            </div>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="alabaster-night-of-psalms"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GospelEvent['category'])}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                <option value="Worship Night">Worship Night</option>
                <option value="Concert">Concert</option>
                <option value="Conference">Conference</option>
                <option value="Festival">Festival</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                End Date (Optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Time
              </label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 18:00 WAT"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
              Venue / Auditorium *
            </label>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Venue name & street"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="border border-[#E4E0D8] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Country"
              className="border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              placeholder="Organizer / Host Ministry"
              className="border border-[#E4E0D8] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={admission}
              onChange={(e) => setAdmission(e.target.value)}
              placeholder="Admission (e.g. Free / Tickets)"
              className="border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2 border border-[#E4E0D8] bg-[#FAF8F4] p-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#161513] font-semibold">
              Tickets &amp; Registration Links
            </p>
            <input
              type="url"
              value={ticketUrl}
              onChange={(e) => setTicketUrl(e.target.value)}
              placeholder="Ticket Purchase URL (https://...)"
              className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono"
            />
            <input
              type="url"
              value={registrationUrl}
              onChange={(e) => setRegistrationUrl(e.target.value)}
              placeholder="Registration / RSVP URL (Optional, https://...)"
              className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono"
            />
          </div>

          <MediaImageUpload
            label="Event Banner (gnh-media / events)"
            folder="events"
            value={posterImage}
            onChange={setPosterImage}
            required
            allowRemove={false}
            previewAspectClass="aspect-[16/9]"
          />

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
              Event Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Line-up, worship ministers, schedule highlights, accessibility..."
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div className="border-t border-[#E4E0D8] pt-3 space-y-2.5">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] mb-1">
                Event Status
              </label>
              <select
                value={eventStatus}
                onChange={(e) => setEventStatus(e.target.value as EventStatus)}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
              >
                <option value="published">Published (Live on Calendar &amp; Listings)</option>
                <option value="draft">Draft (Hidden from Public Website)</option>
                <option value="cancelled">Cancelled (Shows Cancelled Notice)</option>
                <option value="completed">Completed (Shown in Past Events Archive)</option>
              </select>
            </div>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#8B1E2D]"
              />
              <span>Highlight as Featured Event</span>
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={mutating}
              className="bg-[#8B1E2D] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] disabled:opacity-50"
            >
              {mutating ? 'Saving...' : editing ? 'Save Changes' : 'Save Event'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="border border-[#E4E0D8] px-4 py-2 text-xs uppercase hover:border-[#161513]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Events Management List + Filters */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#E4E0D8] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events by title, venue, city, or country..."
                  className="w-full border border-[#E4E0D8] pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                className="border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono"
              >
                <option value="asc">Sort: Soonest Date First</option>
                <option value="desc">Sort: Latest Date First</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Categories</option>
                <option value="Worship Night">Worship Night</option>
                <option value="Concert">Concert</option>
                <option value="Conference">Conference</option>
                <option value="Festival">Festival</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | EventStatus)}
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Statuses ({eventList.length})</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>

              <select
                value={timeframeFilter}
                onChange={(e) =>
                  setTimeframeFilter(e.target.value as 'ALL' | 'upcoming' | 'past')
                }
                className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Dates</option>
                <option value="upcoming">Upcoming Only</option>
                <option value="past">Past / Completed</option>
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
            {filteredEvents.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5C5852]">
                No gospel events match the current filters.
              </div>
            ) : (
              filteredEvents.map((evt) => {
                const effectiveStatus: EventStatus = evt.status ?? 'published';
                const past = isPastEvent(evt);
                const validTicketLink = getEffectiveTicketLink(evt);

                return (
                  <div
                    key={evt.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={evt.posterImage}
                        alt={evt.title}
                        className="w-20 h-14 object-cover border border-[#E4E0D8] shrink-0 bg-[#FAF8F4]"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em]">
                          <span className="text-[#8B1E2D] font-semibold">{evt.category}</span>
                          <span>·</span>
                          <span
                            className={`px-1.5 py-0.5 border ${EVENT_STATUS_BADGE_CLASS[effectiveStatus]}`}
                          >
                            {EVENT_STATUS_LABELS[effectiveStatus]}
                          </span>
                          <span className="text-[#5C5852]">
                            · {past ? 'Past' : 'Upcoming'}
                          </span>
                          {evt.featured && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#161513] text-[#D7B36A]">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Featured</span>
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-editorial text-lg font-bold text-[#161513] leading-snug">
                          {evt.title}
                        </p>
                        <p className="text-xs text-[#43403B] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#8B1E2D]" />
                            {formatEditorialDate(evt.date)} · {evt.time}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#8B1E2D]" />
                            {evt.venue}, {evt.city}, {evt.country}
                          </span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#5C5852]">
                          <span>/events/{evt.slug}</span>
                          {validTicketLink && (
                            <>
                              <span>·</span>
                              <span className="text-[#1F6B43]">Ticket Link Active</span>
                            </>
                          )}
                          {effectiveStatus !== 'draft' && (
                            <a
                              href={`/events/${evt.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#8B1E2D] hover:underline ml-1"
                            >
                              <span>View</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <select
                        value={effectiveStatus}
                        disabled={mutating}
                        onChange={(e) =>
                          void handleQuickStatusChange(evt, e.target.value as EventStatus)
                        }
                        aria-label={`Change status for ${evt.title}`}
                        className="border border-[#E4E0D8] bg-white px-2 py-1 text-[10px] font-mono uppercase hover:border-[#161513] disabled:opacity-50"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="completed">Completed</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => loadForEdit(evt)}
                        className="p-1.5 border border-[#E4E0D8] hover:border-[#161513]"
                        aria-label={`Edit ${evt.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteId === evt.id ? (
                        <div className="inline-flex items-center gap-1 border border-[#8B1E2D] px-1.5 py-0.5 bg-[#FFF5F5]">
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => void handleConfirmDelete(evt)}
                            className="p-1 text-[#8B1E2D] hover:opacity-75"
                            aria-label="Confirm delete event"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1 text-[#5C5852] hover:opacity-75"
                            aria-label="Cancel delete event"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(evt.id)}
                          className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D]"
                          aria-label={`Delete ${evt.title}`}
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

/* ------------------ VIDEOS & CHARTS TAB ------------------ */
export const AdminVideosAndChartsTab: React.FC = () => {
  const { data, upsertChartEntry, deleteChartEntry } = usePublication();

  const [chartKey, setChartKey] = useState<ChartCategoryKey>('trending_songs');
  const [chartRank, setChartRank] = useState(1);
  const [chartTitle, setChartTitle] = useState('');
  const [chartSub, setChartSub] = useState('');
  const [chartMeta, setChartMeta] = useState('');

  const handleAddChart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chartTitle.trim()) return;
    upsertChartEntry({
      chartKey,
      rank: Number(chartRank) || 1,
      title: chartTitle.trim(),
      subtitle: chartSub.trim() || 'Gospel News House',
      meta: chartMeta.trim() || 'Editorial Sample',
      targetPath: chartKey === 'most_read_articles' ? '/news' : '/music',
    });
    setChartTitle('');
    setChartSub('');
    setChartMeta('');
  };

  return (
    <div className="space-y-8">
      {/* Videos (Supabase public.videos) */}
      <AdminVideosTab />

      {/* Charts Editor */}
      <div className="bg-white border border-[#E4E0D8] p-5 space-y-4">
        <div className="border-b border-[#E4E0D8] pb-3">
          <h3 className="font-editorial text-xl font-bold text-[#161513]">
            Demonstration Gospel Charts Manager
          </h3>
          <p className="text-xs text-[#5C5852]">
            Manage editorial sample chart entries across songs, artists, most-read stories, and
            recent albums.
          </p>
        </div>
        <form onSubmit={handleAddChart} className="grid grid-cols-1 sm:grid-cols-6 gap-2">
          <select
            value={chartKey}
            onChange={(e) => setChartKey(e.target.value as ChartCategoryKey)}
            className="sm:col-span-2 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
          >
            <option value="trending_songs">Trending Gospel Songs</option>
            <option value="popular_artists">Popular Gospel Artists</option>
            <option value="most_read_articles">Most-Read Articles</option>
            <option value="recent_albums">Recently Released Albums</option>
          </select>
          <input
            type="number"
            min={1}
            max={20}
            value={chartRank}
            onChange={(e) => setChartRank(Number(e.target.value))}
            className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
            placeholder="Rank"
          />
          <input
            type="text"
            required
            value={chartTitle}
            onChange={(e) => setChartTitle(e.target.value)}
            placeholder="Song / Artist / Title"
            className="border border-[#E4E0D8] px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={chartSub}
            onChange={(e) => setChartSub(e.target.value)}
            placeholder="Artist / Location"
            className="border border-[#E4E0D8] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 bg-[#161513] text-white px-3 py-2 text-xs font-semibold uppercase"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        <div className="divide-y divide-[#E4E0D8]">
          {data.charts
            .filter((c) => c.chartKey === chartKey)
            .sort((a, b) => a.rank - b.rank)
            .map((entry: ChartEntry) => (
              <div key={entry.id} className="py-2.5 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-[#8B1E2D] w-6">
                    #{entry.rank}
                  </span>
                  <span className="font-semibold">{entry.title}</span>
                  <span className="text-xs text-[#5C5852]">{entry.subtitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteChartEntry(entry.id)}
                  className="text-xs text-[#8B1E2D] hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

/* ------------------ ADVERTISEMENTS TAB (SUPABASE public.advertisements) ------------------ */
export const AdminAdsTab: React.FC = () => {
  const { data, supabaseAdsState, updateAdEnquiryStatus } = usePublication();
  const {
    status,
    loading,
    mutating,
    error: loadError,
    ads,
    retest,
    createAd,
    updateAd,
    toggleAdActive,
    deleteAd,
  } = supabaseAdsState;

  const [editing, setEditing] = useState<AdCampaign | null>(null);
  const [name, setName] = useState('');
  const [advertiser, setAdvertiser] = useState('');
  const [advertiserEmail, setAdvertiserEmail] = useState('');
  const [slot, setSlot] = useState<AdSlotLocation>('header');
  const [headline, setHeadline] = useState('');
  const [copy, setCopy] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Learn More');
  const [targetUrl, setTargetUrl] = useState('/advertise');
  const [imageUrl, setImageUrl] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [campaignStatus, setCampaignStatus] = useState('active');
  const [active, setActive] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [adEnquiries, setAdEnquiries] = useState<AdEnquiry[]>([]);
  const [enquiriesLoading, setEnquiriesLoading] = useState(true);

  const loadEnquiries = async () => {
    setEnquiriesLoading(true);
    const res = await testAndFetchAdEnquiries();
    setAdEnquiries(res.enquiries);
    setEnquiriesLoading(false);
  };

  useEffect(() => {
    void loadEnquiries();
  }, []);

  const handleUpdateEnquiryStatus = async (id: string, status: AdEnquiry['status']) => {
    const res = await updateAdEnquiryStatusInSupabase(id, status);
    if (res.ok) {
      void loadEnquiries();
    } else {
      setFeedback({ type: 'error', text: res.error || 'Failed to update enquiry status.' });
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    const res = await deleteAdEnquiryInSupabase(id);
    if (res.ok) {
      void loadEnquiries();
    } else {
      setFeedback({ type: 'error', text: res.error || 'Failed to delete enquiry.' });
    }
  };

  const resetForm = () => {
    setEditing(null);
    setName('');
    setAdvertiser('');
    setAdvertiserEmail('');
    setSlot('header');
    setHeadline('');
    setCopy('');
    setCtaLabel('Learn More');
    setTargetUrl('/advertise');
    setImageUrl('');
    setStartDate('');
    setEndDate('');
    setCampaignStatus('active');
    setActive(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !advertiser.trim()) return;
    setFeedback(null);

    if (startDate && endDate && endDate < startDate) {
      setFeedback({
        type: 'error',
        text: 'Campaign end date cannot be earlier than the start date.',
      });
      return;
    }

    const payload = {
      name: name.trim() || `${formatAdPlacementLabel(slot)} — ${advertiser.trim()}`,
      advertiser: advertiser.trim(),
      advertiserEmail: advertiserEmail.trim() || undefined,
      slot,
      headline: headline.trim(),
      copy: copy.trim(),
      ctaLabel: ctaLabel.trim() || 'Learn More',
      targetUrl: targetUrl.trim() || '/advertise',
      imageUrl: imageUrl.trim() || undefined,
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
      status: active ? (campaignStatus === 'paused' ? 'active' : campaignStatus) : 'paused',
      active,
    };

    if (editing) {
      const res = await updateAd(editing.id, payload);
      if (res.ok) {
        setFeedback({
          type: 'success',
          text: `Advertisement "${payload.headline}" updated in Supabase.`,
        });
        resetForm();
      } else {
        setFeedback({ type: 'error', text: res.error || 'Failed to update advertisement.' });
      }
    } else {
      const res = await createAd(payload);
      if (res.ok) {
        setFeedback({
          type: 'success',
          text: `Advertisement "${payload.headline}" saved to Supabase.`,
        });
        resetForm();
      } else {
        setFeedback({ type: 'error', text: res.error || 'Failed to save advertisement.' });
      }
    }
  };

  const handleToggleActive = async (ad: AdCampaign) => {
    setFeedback(null);
    const nextActive = !ad.active;
    const res = await toggleAdActive(ad.id, nextActive);
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: `Campaign "${ad.headline}" ${nextActive ? 'enabled' : 'paused'}.`,
      });
    } else {
      setFeedback({ type: 'error', text: res.error || 'Unable to update campaign status.' });
    }
  };

  const handleDelete = async (ad: AdCampaign) => {
    setFeedback(null);
    const res = await deleteAd(ad.id);
    setConfirmDeleteId(null);
    if (res.ok) {
      if (editing?.id === ad.id) resetForm();
      setFeedback({
        type: 'success',
        text: `Advertisement "${ad.headline}" deleted from Supabase.`,
      });
    } else {
      setFeedback({ type: 'error', text: res.error || 'Unable to delete advertisement.' });
    }
  };

  return (
    <div className="space-y-8">
      {/* Feedback & Query State Messages */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 px-4 py-3 border text-xs ${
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

      {loadError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
        >
          <span>
            <strong className="font-semibold uppercase tracking-[0.08em]">
              Supabase Advertisements Error:
            </strong>{' '}
            {loadError}
          </span>
          <button
            type="button"
            onClick={() => void retest()}
            disabled={loading}
            className="border border-[#8B1E2D] bg-white px-3 py-1.5 text-[11px] font-mono uppercase text-[#8B1E2D] hover:bg-[#8B1E2D] hover:text-white transition-colors shrink-0"
          >
            {loading ? 'Retrying...' : 'Retry Load'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-3.5 self-start"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4E0D8]">
            <h3 className="font-editorial text-xl font-bold text-[#161513]">
              {editing ? 'Edit Ad Placement' : 'Configure Ad Placement'}
            </h3>
            <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#5C5852]">
              public.advertisements
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Placement *
            </label>
            <select
              value={slot}
              onChange={(e) => setSlot(e.target.value as AdSlotLocation)}
              className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
            >
              {AD_PLACEMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Campaign Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kingdom Voices Live Tour"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Advertiser / Sponsor *
              </label>
              <input
                type="text"
                required
                value={advertiser}
                onChange={(e) => setAdvertiser(e.target.value)}
                placeholder="Sponsor name"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Advertiser Email
              </label>
              <input
                type="email"
                value={advertiserEmail}
                onChange={(e) => setAdvertiserEmail(e.target.value)}
                placeholder="sponsor@example.com"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Ad Headline *
            </label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Ad headline shown on banner"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Supporting Copy
            </label>
            <textarea
              rows={2}
              value={copy}
              onChange={(e) => setCopy(e.target.value)}
              placeholder="Short supporting message for the advert..."
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                CTA Button Label
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Learn More"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Destination URL *
              </label>
              <input
                type="text"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://advertiser.com or /advertise"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <MediaImageUpload
            label="Advertisement Banner Image"
            folder="advertisements"
            value={imageUrl}
            onChange={setImageUrl}
            allowRemove
            previewAspectClass="aspect-[16/9]"
            helperText="JPG, JPEG, PNG, or WebP · Max 5 MB"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => {
                  const next = e.target.checked;
                  setActive(next);
                  setCampaignStatus(next ? 'active' : 'paused');
                }}
                className="accent-[#8B1E2D]"
              />
              <span>Active Campaign</span>
            </label>

            <select
              aria-label="Campaign status"
              value={campaignStatus}
              onChange={(e) => {
                const nextStatus = e.target.value;
                setCampaignStatus(nextStatus);
                setActive(nextStatus === 'active');
              }}
              className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs font-mono uppercase"
            >
              <option value="active">Status: Active</option>
              <option value="paused">Status: Paused</option>
              <option value="scheduled">Status: Scheduled</option>
              <option value="ended">Status: Ended</option>
            </select>
          </div>

          {editing && (
            <div className="px-3 py-2 bg-[#FAF8F4] border border-[#E4E0D8] flex items-center justify-between text-[11px] font-mono text-[#5C5852]">
              <span>Impressions: {editing.impressions ?? 0}</span>
              <span>Clicks: {editing.clicks ?? 0}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={mutating || status === 'unconfigured'}
              className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] disabled:opacity-50"
            >
              {mutating
                ? 'Saving...'
                : editing
                  ? 'Update Placement'
                  : 'Save Ad Placement'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="border border-[#E4E0D8] px-4 py-2 text-xs uppercase hover:border-[#161513]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#E4E0D8]">
          <div className="px-5 py-3.5 border-b border-[#E4E0D8] flex items-center justify-between gap-3 bg-[#FAF8F4]">
            <div>
              <h3 className="font-editorial text-lg font-bold text-[#161513]">
                Live Advertisements ({ads.length})
              </h3>
              <p className="text-[11px] font-mono text-[#5C5852]">
                Source: Supabase <code className="text-[#161513]">public.advertisements</code> ·{' '}
                {status === 'connected'
                  ? 'Connected'
                  : status === 'loading'
                    ? 'Loading...'
                    : status === 'unconfigured'
                      ? 'Env vars missing'
                      : 'Connection error'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void retest()}
              disabled={loading || mutating}
              className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-3 py-1.5 text-[11px] font-mono uppercase hover:border-[#161513] disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852]">
              Loading advertisements from Supabase...
            </div>
          ) : ads.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5C5852]">
              No advertisements found in <code className="font-mono">public.advertisements</code>.
              Create your first placement on the left.
            </div>
          ) : (
            <div className="divide-y divide-[#E4E0D8]">
              {ads.map((ad) => (
                <div
                  key={ad.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {ad.imageUrl && (
                      <div className="w-24 h-14 shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8]">
                        <img
                          src={ad.imageUrl}
                          alt={ad.headline}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                        Placement: {formatAdPlacementLabel(ad.slot)} ·{' '}
                        {ad.active ? 'Active' : ad.status || 'Paused'}
                      </p>
                      <p className="font-editorial text-lg font-bold text-[#161513] truncate">
                        {ad.headline}
                      </p>
                      <p className="text-xs text-[#5C5852] break-all">
                        {ad.advertiser}
                        {ad.advertiserEmail ? ` (${ad.advertiserEmail})` : ''} → {ad.targetUrl}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#5C5852]">
                        <span>{ad.impressions ?? 0} impressions</span>
                        <span>·</span>
                        <span>{ad.clicks ?? 0} clicks</span>
                        {(ad.startDate || ad.endDate) && (
                          <>
                            <span>·</span>
                            <span>
                              {ad.startDate || 'Now'} → {ad.endDate || 'Ongoing'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() => void handleToggleActive(ad)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E4E0D8] text-[11px] font-mono uppercase hover:border-[#161513] disabled:opacity-50"
                    >
                      <Power className="w-3 h-3" />
                      <span>{ad.active ? 'Pause' : 'Enable'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() => {
                        setEditing(ad);
                        setName(ad.name);
                        setAdvertiser(ad.advertiser);
                        setAdvertiserEmail(ad.advertiserEmail || '');
                        setSlot(ad.slot);
                        setHeadline(ad.headline);
                        setCopy(ad.copy);
                        setCtaLabel(ad.ctaLabel);
                        setTargetUrl(ad.targetUrl);
                        setImageUrl(ad.imageUrl || '');
                        setStartDate(ad.startDate || '');
                        setEndDate(ad.endDate || '');
                        setCampaignStatus(ad.status || (ad.active ? 'active' : 'paused'));
                        setActive(ad.active);
                        setFeedback(null);
                      }}
                      className="p-1.5 border border-[#E4E0D8] hover:border-[#161513] disabled:opacity-50"
                      aria-label={`Edit ${ad.headline}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === ad.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => void handleDelete(ad)}
                          aria-label={`Confirm delete ${ad.headline}`}
                          className="inline-flex items-center gap-1 px-2 py-1 border border-[#8B1E2D] bg-[#8B1E2D] text-white text-[10px] font-mono uppercase"
                        >
                          <Check className="w-3 h-3" />
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => setConfirmDeleteId(null)}
                          aria-label="Cancel delete"
                          className="p-1 border border-[#E4E0D8] text-[#5C5852]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => setConfirmDeleteId(ad.id)}
                        className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D] disabled:opacity-50"
                        aria-label={`Delete ${ad.headline}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Commercial Enquiries */}
      <div className="bg-white border border-[#E4E0D8] p-5">
        <h3 className="font-editorial text-xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
          Advertising Enquiries ({adEnquiries.length})
        </h3>
        {enquiriesLoading ? (
          <p className="py-4 text-xs font-mono text-[#5C5852]">Loading enquiries from public.ad_enquiries...</p>
        ) : adEnquiries.length === 0 ? (
          <p className="py-4 text-xs text-[#5C5852]">No advertising enquiries found in public.ad_enquiries.</p>
        ) : (
          <div className="divide-y divide-[#E4E0D8]">
            {adEnquiries.map((enq) => (
              <div key={enq.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D]">
                    {enq.placementInterest} · {enq.budgetRange} · Status: {enq.status}
                  </p>
                  <p className="font-semibold text-sm text-[#161513]">
                    {enq.companyName} ({enq.contactName} — {enq.email})
                  </p>
                  <p className="mt-1 text-xs text-[#5C5852]">{enq.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {(['New', 'Under Review', 'Approved', 'Declined'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleUpdateEnquiryStatus(enq.id, st)}
                      className={`px-2.5 py-1 border text-[11px] font-mono uppercase ${
                        enq.status === st
                          ? 'border-[#8B1E2D] text-[#8B1E2D] font-bold'
                          : 'border-[#E4E0D8] text-[#5C5852]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => void handleDeleteEnquiry(enq.id)}
                    className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D] hover:border-[#8B1E2D]"
                    aria-label="Delete enquiry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Check, Pencil, Plus, Power, RefreshCw, Trash2, X } from 'lucide-react';
import { usePublication } from '../../context/PublicationContext';
import { formatEditorialDate, slugify } from '../../services/contentRepository';
import {
  AdCampaign,
  AdSlotLocation,
  ArtistProfile,
  ArtistRegion,
  ChartCategoryKey,
  ChartEntry,
  GospelEvent,
  MusicRelease,
  ReleaseType,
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

/* ------------------ MUSIC RELEASES TAB ------------------ */
export const AdminReleasesTab: React.FC = () => {
  const { data, upsertRelease, deleteRelease } = usePublication();
  const [editing, setEditing] = useState<MusicRelease | null>(null);
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [releaseType, setReleaseType] = useState<ReleaseType>('Single');
  const [releaseDate, setReleaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [genre, setGenre] = useState('Afro-Gospel');
  const [country, setCountry] = useState('Nigeria');
  const [label, setLabel] = useState('');
  const [coverImage, setCoverImage] = useState(PRESET_COVERS[0]);
  const [summary, setSummary] = useState('');
  const [spotify, setSpotify] = useState('https://open.spotify.com');
  const [youtube, setYoutube] = useState('https://youtube.com');
  const [boomplay, setBoomplay] = useState('https://www.boomplay.com');
  const [featured, setFeatured] = useState(true);

  const loadForEdit = (r: MusicRelease) => {
    setEditing(r);
    setTitle(r.title);
    setArtistName(r.artistName);
    setReleaseType(r.releaseType);
    setReleaseDate(r.releaseDate);
    setGenre(r.genre);
    setCountry(r.country);
    setLabel(r.label);
    setCoverImage(r.coverImage);
    setSummary(r.summary);
    setSpotify(r.streamingLinks.spotify || '');
    setYoutube(r.streamingLinks.youtube || '');
    setBoomplay(r.streamingLinks.boomplay || '');
    setFeatured(r.featured);
  };

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setArtistName('');
    setLabel('');
    setSummary('');
    setFeatured(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artistName.trim()) return;
    upsertRelease({
      id: editing?.id,
      slug: editing?.slug,
      title: title.trim(),
      artistName: artistName.trim(),
      artistSlug: editing?.artistSlug,
      releaseType,
      releaseDate,
      coverImage: coverImage.trim() || PRESET_COVERS[0],
      genre: genre.trim() || 'Gospel',
      country: country.trim() || 'Nigeria',
      label: label.trim() || 'Independent',
      summary: summary.trim() || `${releaseType} by ${artistName.trim()}.`,
      reviewVerdict: editing?.reviewVerdict,
      streamingLinks: {
        ...editing?.streamingLinks,
        spotify: spotify.trim() || undefined,
        youtube: youtube.trim() || undefined,
        boomplay: boomplay.trim() || undefined,
      },
      featured,
    });
    resetForm();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSave} className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#161513]">
          {editing ? 'Edit Music Release' : 'Publish Music Release'}
        </h3>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Release Title *"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <input
          type="text"
          required
          value={artistName}
          onChange={(e) => setArtistName(e.target.value)}
          placeholder="Artist Name *"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={releaseType}
            onChange={(e) => setReleaseType(e.target.value as ReleaseType)}
            className="border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
          >
            <option value="Single">Single</option>
            <option value="Album">Album</option>
            <option value="EP">EP</option>
            <option value="Music Video">Music Video</option>
            <option value="Collaboration">Collaboration</option>
            <option value="Music Review">Music Review</option>
          </select>
          <input
            type="date"
            value={releaseDate}
            onChange={(e) => setReleaseDate(e.target.value)}
            className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="Country"
            className="border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="Genre"
            className="border border-[#E4E0D8] px-3 py-2 text-sm"
          />
        </div>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Record Label / Ministry"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={coverImage}
          onChange={(e) => setCoverImage(e.target.value)}
          placeholder="Cover Artwork URL"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
        />
        <textarea
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Editorial release summary..."
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="url"
            value={boomplay}
            onChange={(e) => setBoomplay(e.target.value)}
            placeholder="Boomplay Link"
            className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
          <input
            type="url"
            value={spotify}
            onChange={(e) => setSpotify(e.target.value)}
            placeholder="Spotify Link"
            className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
          <input
            type="url"
            value={youtube}
            onChange={(e) => setYoutube(e.target.value)}
            placeholder="YouTube Link"
            className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm pt-1">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="accent-[#8B1E2D]"
          />
          <span>Feature in Top 5 Newly Published Slideshow</span>
        </label>
        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
          >
            {editing ? 'Update Release' : 'Add Release'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="border border-[#E4E0D8] px-4 py-2 text-xs uppercase"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-7 bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
        {data.releases.map((rel) => (
          <div key={rel.id} className="p-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                {rel.releaseType} · {formatEditorialDate(rel.releaseDate)} · {rel.country}
                {rel.featured ? ' · Slideshow Eligible' : ''}
              </p>
              <p className="font-editorial text-lg font-bold text-[#161513]">{rel.title}</p>
              <p className="text-xs text-[#5C5852]">
                {rel.artistName} — {rel.genre}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => upsertRelease({ ...rel, featured: !rel.featured })}
                className="px-2.5 py-1 border border-[#E4E0D8] text-[10px] font-mono uppercase hover:border-[#161513]"
              >
                {rel.featured ? 'Unfeature' : 'Slideshow'}
              </button>
              <button
                type="button"
                onClick={() => loadForEdit(rel)}
                className="p-1.5 border border-[#E4E0D8] hover:border-[#161513]"
                aria-label="Edit release"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteRelease(rel.id)}
                className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D]"
                aria-label="Delete release"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------ ARTISTS TAB ------------------ */
export const AdminArtistsTab: React.FC = () => {
  const { data, upsertArtist, deleteArtist } = usePublication();
  const [editing, setEditing] = useState<ArtistProfile | null>(null);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [city, setCity] = useState('Lagos');
  const [region, setRegion] = useState<ArtistRegion>('West Africa');
  const [genres, setGenres] = useState('Afro-Gospel, Worship');
  const [ministryOrLabel, setMinistryOrLabel] = useState('');
  const [photo, setPhoto] = useState(PRESET_COVERS[2]);
  const [shortBio, setShortBio] = useState('');
  const [featuredSpotlight, setFeaturedSpotlight] = useState(true);

  const loadForEdit = (a: ArtistProfile) => {
    setEditing(a);
    setName(a.name);
    setCountry(a.country);
    setCity(a.city);
    setRegion(a.region);
    setGenres(a.genres.join(', '));
    setMinistryOrLabel(a.ministryOrLabel);
    setPhoto(a.photo);
    setShortBio(a.shortBio);
    setFeaturedSpotlight(a.featuredSpotlight);
  };

  const resetForm = () => {
    setEditing(null);
    setName('');
    setMinistryOrLabel('');
    setShortBio('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    upsertArtist({
      id: editing?.id,
      slug: editing?.slug,
      name: name.trim(),
      country: country.trim(),
      city: city.trim(),
      region,
      genres: genres
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
      photo: photo.trim() || PRESET_COVERS[2],
      shortBio: shortBio.trim() || `${name.trim()} — Gospel artist from ${country}.`,
      fullBio: editing?.fullBio?.length
        ? editing.fullBio
        : [shortBio.trim() || `${name.trim()} ministers from ${city}, ${country}.`],
      ministryOrLabel: ministryOrLabel.trim() || 'Independent Ministry',
      socialLinks: editing?.socialLinks || { instagram: 'https://instagram.com' },
      featuredSpotlight,
    });
    resetForm();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSave} className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#161513]">
          {editing ? 'Edit Artist Profile' : 'Add Gospel Artist'}
        </h3>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Artist or Choir Name *"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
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
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value as ArtistRegion)}
          className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
        >
          <option value="West Africa">West Africa</option>
          <option value="Southern Africa">Southern Africa</option>
          <option value="East Africa">East Africa</option>
          <option value="UK & Europe">UK & Europe</option>
          <option value="North America">North America</option>
        </select>
        <input
          type="text"
          value={genres}
          onChange={(e) => setGenres(e.target.value)}
          placeholder="Genres (comma separated)"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={ministryOrLabel}
          onChange={(e) => setMinistryOrLabel(e.target.value)}
          placeholder="Ministry / Record Label"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={photo}
          onChange={(e) => setPhoto(e.target.value)}
          placeholder="Artist Photo URL"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
        />
        <textarea
          rows={3}
          value={shortBio}
          onChange={(e) => setShortBio(e.target.value)}
          placeholder="Editorial biography summary..."
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={featuredSpotlight}
            onChange={(e) => setFeaturedSpotlight(e.target.checked)}
            className="accent-[#8B1E2D]"
          />
          <span>Feature in Homepage Artist Spotlight</span>
        </label>
        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
          >
            {editing ? 'Update Artist' : 'Save Artist'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="border border-[#E4E0D8] px-4 py-2 text-xs uppercase"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-7 bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
        {data.artists.map((ar) => (
          <div key={ar.id} className="p-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                {ar.city}, {ar.country} · {ar.region}
                {ar.featuredSpotlight ? ' · Spotlight' : ''}
              </p>
              <p className="font-editorial text-lg font-bold text-[#161513]">{ar.name}</p>
              <p className="text-xs text-[#5C5852]">{ar.shortBio}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => loadForEdit(ar)}
                className="p-1.5 border border-[#E4E0D8] hover:border-[#161513]"
                aria-label="Edit artist"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteArtist(ar.id)}
                className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D]"
                aria-label="Delete artist"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------ EVENTS TAB ------------------ */
export const AdminEventsTab: React.FC = () => {
  const { data, upsertEvent, deleteEvent } = usePublication();
  const [editing, setEditing] = useState<GospelEvent | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GospelEvent['category']>('Worship Night');
  const [date, setDate] = useState('2027-03-14');
  const [time, setTime] = useState('18:00 WAT');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('Lagos');
  const [country, setCountry] = useState('Nigeria');
  const [ticketUrl, setTicketUrl] = useState('https://gospelnewshouse.com/events');
  const [posterImage, setPosterImage] = useState(PRESET_COVERS[2]);
  const [description, setDescription] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !venue.trim()) return;
    upsertEvent({
      id: editing?.id,
      slug: editing?.slug,
      title: title.trim(),
      category,
      date,
      time: time.trim() || '18:00',
      venue: venue.trim(),
      city: city.trim(),
      country: country.trim(),
      posterImage: posterImage.trim() || PRESET_COVERS[2],
      description: description.trim() || `${title.trim()} at ${venue.trim()}.`,
      ticketUrl: ticketUrl.trim() || 'https://gospelnewshouse.com',
      featured: true,
    });
    setEditing(null);
    setTitle('');
    setVenue('');
    setDescription('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSave} className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-3">
        <h3 className="font-editorial text-xl font-bold text-[#161513]">
          {editing ? 'Edit Event' : 'Add Gospel Event'}
        </h3>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event Title *"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as GospelEvent['category'])}
            className="border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
          >
            <option value="Worship Night">Worship Night</option>
            <option value="Concert">Concert</option>
            <option value="Conference">Conference</option>
            <option value="Festival">Festival</option>
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            placeholder="Time (e.g. 18:00 GMT)"
            className="border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Venue *"
            className="border border-[#E4E0D8] px-3 py-2 text-sm"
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
        <input
          type="url"
          value={ticketUrl}
          onChange={(e) => setTicketUrl(e.target.value)}
          placeholder="Ticket / Registration URL"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
        />
        <input
          type="text"
          value={posterImage}
          onChange={(e) => setPosterImage(e.target.value)}
          placeholder="Poster Image URL"
          className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
        />
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Event overview..."
          className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
        >
          {editing ? 'Update Event' : 'Save Event'}
        </button>
      </form>

      <div className="lg:col-span-7 bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
        {data.events.map((evt) => (
          <div key={evt.id} className="p-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                {evt.category} · {formatEditorialDate(evt.date)}
              </p>
              <p className="font-editorial text-lg font-bold text-[#161513]">{evt.title}</p>
              <p className="text-xs text-[#5C5852]">
                {evt.venue}, {evt.city}, {evt.country}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditing(evt);
                  setTitle(evt.title);
                  setCategory(evt.category);
                  setDate(evt.date);
                  setTime(evt.time);
                  setVenue(evt.venue);
                  setCity(evt.city);
                  setCountry(evt.country);
                  setTicketUrl(evt.ticketUrl);
                  setPosterImage(evt.posterImage);
                  setDescription(evt.description);
                }}
                className="p-1.5 border border-[#E4E0D8]"
                aria-label="Edit event"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteEvent(evt.id)}
                className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D]"
                aria-label="Delete event"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------ VIDEOS & CHARTS TAB ------------------ */
export const AdminVideosAndChartsTab: React.FC = () => {
  const { data, upsertVideo, deleteVideo, upsertChartEntry, deleteChartEntry } = usePublication();
  const [vTitle, setVTitle] = useState('');
  const [vCat, setVCat] = useState<VideoCategory>('Music Video');
  const [vArtist, setVArtist] = useState('');
  const [vUrl, setVUrl] = useState('');
  const [vDuration, setVDuration] = useState('05:30');
  const [vThumb, setVThumb] = useState(PRESET_COVERS[2]);
  const [vDesc, setVDesc] = useState('');
  const [editVid, setEditVid] = useState<VideoEntry | null>(null);

  const [chartKey, setChartKey] = useState<ChartCategoryKey>('trending_songs');
  const [chartRank, setChartRank] = useState(1);
  const [chartTitle, setChartTitle] = useState('');
  const [chartSub, setChartSub] = useState('');
  const [chartMeta, setChartMeta] = useState('');

  const handleSaveVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vTitle.trim() || !vUrl.trim()) return;
    upsertVideo({
      id: editVid?.id,
      slug: editVid?.slug,
      title: vTitle.trim(),
      category: vCat,
      artistOrSubject: vArtist.trim() || 'GNH Featured',
      publishedAt: new Date().toISOString().slice(0, 10),
      duration: vDuration.trim() || '04:00',
      thumbnail: vThumb.trim() || PRESET_COVERS[2],
      youtubeUrl: vUrl.trim(),
      description: vDesc.trim() || vTitle.trim(),
      featured: true,
    });
    setEditVid(null);
    setVTitle('');
    setVArtist('');
    setVUrl('');
    setVDesc('');
  };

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
      {/* Videos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveVideo} className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-3">
          <h3 className="font-editorial text-xl font-bold text-[#161513]">
            {editVid ? 'Edit Video' : 'Add YouTube Video'}
          </h3>
          <input
            type="text"
            required
            value={vTitle}
            onChange={(e) => setVTitle(e.target.value)}
            placeholder="Video Headline *"
            className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={vCat}
              onChange={(e) => setVCat(e.target.value as VideoCategory)}
              className="border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
            >
              <option value="Music Video">Music Video</option>
              <option value="Live Performance">Live Performance</option>
              <option value="Interview">Interview</option>
              <option value="Behind the Scenes">Behind the Scenes</option>
              <option value="Event Highlight">Event Highlight</option>
            </select>
            <input
              type="text"
              value={vDuration}
              onChange={(e) => setVDuration(e.target.value)}
              placeholder="Duration (05:15)"
              className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
            />
          </div>
          <input
            type="text"
            value={vArtist}
            onChange={(e) => setVArtist(e.target.value)}
            placeholder="Artist or Subject"
            className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <input
            type="url"
            required
            value={vUrl}
            onChange={(e) => setVUrl(e.target.value)}
            placeholder="YouTube Watch / Share URL *"
            className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
          <input
            type="text"
            value={vThumb}
            onChange={(e) => setVThumb(e.target.value)}
            placeholder="Thumbnail URL"
            className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
          />
          <textarea
            rows={2}
            value={vDesc}
            onChange={(e) => setVDesc(e.target.value)}
            placeholder="Short description..."
            className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
          >
            {editVid ? 'Update Video' : 'Publish Video'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
          {data.videos.map((v) => (
            <div key={v.id} className="p-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                  {v.category} · {v.duration}
                </p>
                <p className="font-editorial text-lg font-bold text-[#161513]">{v.title}</p>
                <p className="text-xs text-[#5C5852]">{v.artistOrSubject}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditVid(v);
                    setVTitle(v.title);
                    setVCat(v.category);
                    setVArtist(v.artistOrSubject);
                    setVUrl(v.youtubeUrl);
                    setVDuration(v.duration);
                    setVThumb(v.thumbnail);
                    setVDesc(v.description);
                  }}
                  className="p-1.5 border border-[#E4E0D8]"
                  aria-label="Edit video"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteVideo(v.id)}
                  className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D]"
                  aria-label="Delete video"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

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

/* ------------------ ADVERTISEMENTS TAB ------------------ */
export const AdminAdsTab: React.FC = () => {
  const { data, upsertAd, deleteAd, updateAdEnquiryStatus } = usePublication();
  const [editing, setEditing] = useState<AdCampaign | null>(null);
  const [name, setName] = useState('');
  const [advertiser, setAdvertiser] = useState('');
  const [slot, setSlot] = useState<AdSlotLocation>('header');
  const [headline, setHeadline] = useState('');
  const [copy, setCopy] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Learn More');
  const [targetUrl, setTargetUrl] = useState('/advertise');
  const [active, setActive] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim() || !advertiser.trim()) return;
    upsertAd({
      id: editing?.id,
      name: name.trim() || `${slot} — ${advertiser}`,
      advertiser: advertiser.trim(),
      slot,
      headline: headline.trim(),
      copy: copy.trim(),
      ctaLabel: ctaLabel.trim() || 'Visit Sponsor',
      targetUrl: targetUrl.trim() || '/advertise',
      active,
    });
    setEditing(null);
    setName('');
    setAdvertiser('');
    setHeadline('');
    setCopy('');
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-3">
          <h3 className="font-editorial text-xl font-bold text-[#161513]">
            {editing ? 'Edit Ad Placement' : 'Configure Ad Placement'}
          </h3>
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value as AdSlotLocation)}
            className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-sm"
          >
            <option value="header">Header Banner</option>
            <option value="home_editorial">Homepage Editorial Banner</option>
            <option value="sidebar">Sidebar Display Unit</option>
            <option value="in_article">In-Article Placement</option>
            <option value="footer">Footer Banner</option>
          </select>
          <input
            type="text"
            required
            value={advertiser}
            onChange={(e) => setAdvertiser(e.target.value)}
            placeholder="Sponsor / Advertiser Name *"
            className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="Ad Headline *"
            className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={copy}
            onChange={(e) => setCopy(e.target.value)}
            placeholder="Supporting ad copy..."
            className="w-full border border-[#E4E0D8] px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="CTA Button Label"
              className="border border-[#E4E0D8] px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="Destination URL or /route"
              className="border border-[#E4E0D8] px-3 py-2 text-xs font-mono"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="accent-[#8B1E2D]"
            />
            <span>Active Placement</span>
          </label>
          <div>
            <button
              type="submit"
              className="bg-[#8B1E2D] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em]"
            >
              {editing ? 'Update Placement' : 'Save Ad Placement'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
          {data.ads.map((ad) => (
            <div key={ad.id} className="p-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                  Slot: {ad.slot} · {ad.active ? 'Active' : 'Paused'}
                </p>
                <p className="font-editorial text-lg font-bold text-[#161513]">{ad.headline}</p>
                <p className="text-xs text-[#5C5852]">
                  {ad.advertiser} → {ad.targetUrl}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => upsertAd({ ...ad, active: !ad.active })}
                  className="px-2.5 py-1 border border-[#E4E0D8] text-[11px] font-mono uppercase"
                >
                  {ad.active ? 'Pause' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(ad);
                    setName(ad.name);
                    setAdvertiser(ad.advertiser);
                    setSlot(ad.slot);
                    setHeadline(ad.headline);
                    setCopy(ad.copy);
                    setCtaLabel(ad.ctaLabel);
                    setTargetUrl(ad.targetUrl);
                    setActive(ad.active);
                  }}
                  className="p-1.5 border border-[#E4E0D8]"
                  aria-label="Edit ad"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAd(ad.id)}
                  className="p-1.5 border border-[#E4E0D8] text-[#8B1E2D]"
                  aria-label="Delete ad"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Commercial Enquiries */}
      <div className="bg-white border border-[#E4E0D8] p-5">
        <h3 className="font-editorial text-xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
          Advertising Enquiries ({data.adEnquiries.length})
        </h3>
        <div className="divide-y divide-[#E4E0D8]">
          {data.adEnquiries.map((enq) => (
            <div key={enq.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D]">
                  {enq.placementInterest} · {enq.budgetRange}
                </p>
                <p className="font-semibold text-sm text-[#161513]">
                  {enq.companyName} ({enq.contactName} — {enq.email})
                </p>
                <p className="mt-1 text-xs text-[#5C5852]">{enq.message}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAdEnquiryStatus(
                    enq.id,
                    enq.status === 'New' ? 'Contacted' : 'New',
                  )
                }
                className="shrink-0 border border-[#161513] px-3 py-1.5 text-xs font-mono uppercase"
              >
                Status: {enq.status}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

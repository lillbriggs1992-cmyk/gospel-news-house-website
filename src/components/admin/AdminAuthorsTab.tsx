import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  Link2,
  Pencil,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { usePublication } from '../../context/PublicationContext';
import { slugify } from '../../services/contentRepository';
import {
  isValidAuthorUrlInput,
  matchArticleToAuthor,
} from '../../services/supabaseAuthorsService';
import { AuthorProfile } from '../../types';
import { MediaImageUpload } from './MediaImageUpload';

export const AdminAuthorsTab: React.FC = () => {
  const {
    supabaseAuthorsState,
    supabaseArticlesState,
    publishedArticles,
  } = usePublication();

  const {
    status,
    loading,
    mutating,
    error: loadError,
    schemaWarnings,
    authors,
    staffProfiles,
    retest,
    createAuthor,
    updateAuthor,
    toggleAuthorActive,
  } = supabaseAuthorsState;

  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [role, setRole] = useState('Staff Correspondent');
  const [country, setCountry] = useState('Nigeria');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [previousPhotoUrl, setPreviousPhotoUrl] = useState<string | undefined>(undefined);
  const [profileId, setProfileId] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [websiteUrl, setWebsiteUrl] = useState('');
  const [xUrl, setXUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const resetForm = () => {
    setEditId(undefined);
    setName('');
    setSlug('');
    setSlugTouched(false);
    setRole('Staff Correspondent');
    setCountry('Nigeria');
    setBio('');
    setPhotoUrl('');
    setPreviousPhotoUrl(undefined);
    setProfileId('');
    setIsActive(true);
    setWebsiteUrl('');
    setXUrl('');
    setInstagramUrl('');
    setFacebookUrl('');
    setLinkedinUrl('');
    setYoutubeUrl('');
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched && !editId) {
      setSlug(slugify(value));
    }
  };

  const handleEdit = (author: AuthorProfile) => {
    setEditId(author.id);
    setName(author.name);
    setSlug(author.slug);
    setSlugTouched(true);
    setRole(author.role || 'Staff Correspondent');
    setCountry(author.country || 'Nigeria');
    setBio(author.bio || '');
    setPhotoUrl(author.photo || '');
    setPreviousPhotoUrl(author.photo);
    setProfileId(author.profileId || author.userId || '');
    setIsActive(author.isActive !== false);
    setWebsiteUrl(author.socialLinks?.website || '');
    setXUrl(author.socialLinks?.x || '');
    setInstagramUrl(author.socialLinks?.instagram || '');
    setFacebookUrl(author.socialLinks?.facebook || '');
    setLinkedinUrl(author.socialLinks?.linkedin || '');
    setYoutubeUrl(author.socialLinks?.youtube || '');
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!name.trim()) {
      setFeedback({ type: 'error', text: 'Author full name is required.' });
      return;
    }

    const socialInputs: [string, string][] = [
      ['Official Website', websiteUrl],
      ['X / Twitter', xUrl],
      ['Instagram', instagramUrl],
      ['Facebook', facebookUrl],
      ['LinkedIn', linkedinUrl],
      ['YouTube', youtubeUrl],
    ];
    for (const [label, val] of socialInputs) {
      if (!isValidAuthorUrlInput(val)) {
        setFeedback({
          type: 'error',
          text: `${label} link must be a valid URL starting with https:// or http://.`,
        });
        return;
      }
    }

    const payload = {
      name: name.trim(),
      slug: slug.trim() ? slugify(slug) : slugify(name),
      role: role.trim() || 'Staff Correspondent',
      country: country.trim() || 'Nigeria',
      bio: bio.trim() || `${name.trim()} — Gospel News House contributor.`,
      photoUrl: photoUrl.trim() || undefined,
      profileId: profileId.trim() || undefined,
      isActive,
      socialLinks: {
        website: websiteUrl.trim() || undefined,
        x: xUrl.trim() || undefined,
        instagram: instagramUrl.trim() || undefined,
        facebook: facebookUrl.trim() || undefined,
        linkedin: linkedinUrl.trim() || undefined,
        youtube: youtubeUrl.trim() || undefined,
      },
    };

    const res = editId
      ? await updateAuthor(editId, payload, previousPhotoUrl)
      : await createAuthor(payload);

    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.error || 'Unable to save author profile in Supabase.',
      });
      return;
    }

    void supabaseArticlesState.retest();

    setFeedback({
      type: 'success',
      text: res.warning
        ? res.warning
        : editId
          ? `Updated author profile “${res.author?.name || payload.name}” in public.authors.`
          : `Created author profile “${res.author?.name || payload.name}” in public.authors.`,
    });
    resetForm();
  };

  const handleToggleActive = async (author: AuthorProfile) => {
    setFeedback(null);
    const nextActive = author.isActive === false;
    const res = await toggleAuthorActive(author.id, nextActive);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.error || 'Unable to update author active status.',
      });
      return;
    }
    void supabaseArticlesState.retest();
    setFeedback({
      type: 'success',
      text: res.warning
        ? res.warning
        : `${author.name} is now ${nextActive ? 'active' : 'deactivated'}. All existing articles remain preserved.`,
    });
  };

  const staffProfilesById = useMemo(() => {
    const map = new Map<string, (typeof staffProfiles)[number]>();
    staffProfiles.forEach((p) => map.set(p.id, p));
    return map;
  }, [staffProfiles]);

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    authors.forEach((a) => {
      if (a.country?.trim()) set.add(a.country.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [authors]);

  const publishedCountByAuthorId = useMemo(() => {
    const counts = new Map<string, number>();
    authors.forEach((au) => {
      const count = publishedArticles.filter((art) => matchArticleToAuthor(art, au)).length;
      counts.set(au.id, count);
    });
    return counts;
  }, [authors, publishedArticles]);

  const filteredAuthors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return authors.filter((au) => {
      if (activeFilter === 'active' && au.isActive === false) return false;
      if (activeFilter === 'inactive' && au.isActive !== false) return false;
      if (countryFilter !== 'All' && au.country.toLowerCase() !== countryFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        const hit =
          au.name.toLowerCase().includes(q) ||
          au.slug.toLowerCase().includes(q) ||
          au.role.toLowerCase().includes(q) ||
          au.country.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [authors, activeFilter, countryFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Connection Status Header */}
      <div className="bg-white border border-[#E4E0D8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
            Journalists &amp; Writers · public.authors &amp; public.profiles
          </p>
          <p className="mt-1 text-xs text-[#5C5852]">
            Status:{' '}
            <span className="font-mono font-semibold text-[#161513]">
              {status === 'connected'
                ? 'Connected to Supabase public.authors'
                : status === 'loading'
                  ? 'Checking Supabase connection...'
                  : status === 'unconfigured'
                    ? 'Supabase environment unconfigured'
                    : 'Connection error'}
            </span>
            {status === 'connected' && (
              <>
                {' '}
                · <span className="tabular-nums">{authors.length}</span> authors ·{' '}
                <span className="tabular-nums">{staffProfiles.length}</span> staff profiles loaded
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
          <span>Refresh Authors</span>
        </button>
      </div>

      {loadError && (
        <div
          role="alert"
          className="px-4 py-3 border border-[#8B1E2D] bg-[#FFF5F5] text-xs text-[#8B1E2D]"
        >
          <strong>Supabase Authors Error:</strong> {loadError}
        </div>
      )}

      {schemaWarnings.length > 0 && (
        <div className="px-4 py-3 border border-[#D7B36A] bg-[#FAF8F4] text-xs text-[#43403B] space-y-1">
          <div className="flex items-center gap-2 font-semibold text-[#161513]">
            <AlertTriangle className="w-4 h-4 text-[#8B1E2D] shrink-0" />
            <span>Database Schema &amp; Permissions Notice</span>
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
        {/* Author Editor Form */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-5 bg-white border border-[#E4E0D8] p-5 space-y-4"
        >
          <div className="pb-2 border-b border-[#E4E0D8] flex items-center justify-between gap-2">
            <h2 className="font-editorial text-xl font-bold text-[#161513]">
              {editId ? 'Edit Author Profile' : 'Add Journalist / Author'}
            </h2>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-mono uppercase text-[#8B1E2D] underline"
              >
                New Author
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Chidinma Okafor"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm focus:border-[#161513] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                placeholder="chidinma-okafor"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-xs font-mono focus:border-[#161513] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
                Country / Bureau *
              </label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Nigeria"
                className="w-full border border-[#E4E0D8] px-3 py-2 text-sm focus:border-[#161513] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Editorial Role / Desk Title
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Senior West Africa Correspondent"
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm focus:border-[#161513] focus:outline-none"
            />
          </div>

          {/* Read-only link to public.profiles */}
          <div className="bg-[#FAF8F4] border border-[#E4E0D8] p-3 space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-[0.1em]">
              Link to User Profile (public.profiles · profile_id)
            </label>
            {staffProfiles.length > 0 ? (
              <select
                value={profileId}
                onChange={(e) => {
                  const nextProfileId = e.target.value;
                  setProfileId(nextProfileId);
                  const matched = staffProfilesById.get(nextProfileId);
                  if (matched) {
                    if (!name.trim() && matched.fullName) {
                      handleNameChange(matched.fullName);
                    }
                    if (!photoUrl.trim() && matched.avatarUrl) {
                      setPhotoUrl(matched.avatarUrl);
                    }
                  }
                }}
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
              >
                <option value="">Not linked to a login profile</option>
                {staffProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.fullName}
                    {profile.email ? ` (${profile.email})` : ''} · {profile.role}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={profileId}
                onChange={(e) => setProfileId(e.target.value)}
                placeholder="Optional profile UUID (public.profiles.id)"
                className="w-full border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-mono"
              />
            )}
            <p className="text-[11px] text-[#5C5852] flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8B1E2D] shrink-0 mt-0.5" />
              <span>
                Links this author byline to an existing staff login (`profile_id`). User roles and
                account permissions remain read-only and cannot be changed here.
              </span>
            </p>
          </div>

          <MediaImageUpload
            label="Profile Photo (gnh-media/authors)"
            folder="authors"
            value={photoUrl}
            onChange={setPhotoUrl}
            allowRemove
            previewAspectClass="aspect-square max-w-[160px]"
            helperText="Saved to authors.photo_url. Supports JPG, JPEG, PNG, and WebP up to 5MB."
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1">
              Journalist Biography
            </label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write the journalist's background, beat coverage, and editorial credentials..."
              className="w-full border border-[#E4E0D8] px-3 py-2 text-sm focus:border-[#161513] focus:outline-none"
            />
          </div>

          {/* Social Links */}
          <div className="pt-2 border-t border-[#E4E0D8] space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
              Social Media &amp; Portfolio Links (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="Website (https://...)"
                className="w-full border border-[#E4E0D8] px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={xUrl}
                onChange={(e) => setXUrl(e.target.value)}
                placeholder="X / Twitter (https://...)"
                className="w-full border border-[#E4E0D8] px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="Instagram (https://...)"
                className="w-full border border-[#E4E0D8] px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="Facebook (https://...)"
                className="w-full border border-[#E4E0D8] px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="LinkedIn (https://...)"
                className="w-full border border-[#E4E0D8] px-3 py-1.5 text-xs"
              />
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="YouTube (https://...)"
                className="w-full border border-[#E4E0D8] px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#161513] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#8B1E2D] mt-0.5"
            />
            <span>
              <strong>Active Author Profile</strong> — Appears in the public `/authors` directory
              and new article byline selector. Deactivating preserves all existing articles.
            </span>
          </label>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              disabled={mutating || status === 'unconfigured'}
              className="bg-[#8B1E2D] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] disabled:opacity-50"
            >
              {mutating
                ? 'Saving...'
                : editId
                  ? 'Update Author Profile'
                  : 'Create Author Profile'}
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

        {/* Authors Management List */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search & Filters */}
          <div className="bg-white border border-[#E4E0D8] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="w-3.5 h-3.5 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search authors by name, role..."
                className="w-full border border-[#E4E0D8] pl-9 pr-3 py-2 text-xs focus:border-[#161513] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter authors by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="sm:col-span-4 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
            >
              <option value="All">All Countries</option>
              {availableCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter authors by active status"
              value={activeFilter}
              onChange={(e) =>
                setActiveFilter(e.target.value as 'all' | 'active' | 'inactive')
              }
              className="sm:col-span-3 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Deactivated</option>
            </select>
          </div>

          <div className="bg-white border border-[#E4E0D8] divide-y divide-[#E4E0D8]">
            {loading ? (
              <div className="p-8 text-center text-xs font-mono uppercase tracking-[0.12em] text-[#5C5852]">
                Loading author profiles from Supabase...
              </div>
            ) : filteredAuthors.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5C5852]">
                {authors.length === 0
                  ? 'No author records found in public.authors yet. Create your first journalist profile on the left.'
                  : 'No authors match the current search or country filter.'}
              </div>
            ) : (
              filteredAuthors.map((author) => {
                const articleCount = publishedCountByAuthorId.get(author.id) ?? 0;
                const linkedStaff = author.profileId
                  ? staffProfilesById.get(author.profileId)
                  : undefined;

                return (
                  <div
                    key={author.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-14 h-14 shrink-0 overflow-hidden bg-[#ECE7DD] border border-[#E4E0D8] flex items-center justify-center">
                        {author.photo && !author.photo.startsWith('artwork:') ? (
                          <img
                            src={author.photo}
                            alt={author.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-editorial text-lg font-bold text-[#5C5852]">
                            {author.name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852]">
                          <span
                            className={`font-semibold ${
                              author.isActive !== false ? 'text-[#8B1E2D]' : 'text-[#5C5852]'
                            }`}
                          >
                            {author.isActive !== false ? 'Active' : 'Deactivated'}
                          </span>{' '}
                          · {author.country} ·{' '}
                          <span className="tabular-nums text-[#161513] font-semibold">
                            {articleCount} published {articleCount === 1 ? 'article' : 'articles'}
                          </span>
                        </p>

                        <h3 className="mt-0.5 font-editorial text-lg font-bold text-[#161513]">
                          {author.name}
                        </h3>
                        <p className="text-xs text-[#5C5852]">
                          {author.role} ·{' '}
                          <span className="font-mono text-[11px]">/authors/{author.slug}</span>
                        </p>

                        {(linkedStaff || author.profileId) && (
                          <p className="mt-1 text-[11px] font-mono text-[#43403B] inline-flex items-center gap-1">
                            <Link2 className="w-3 h-3 text-[#8B1E2D]" />
                            <span>
                              Linked Profile:{' '}
                              {linkedStaff
                                ? `${linkedStaff.fullName} (${linkedStaff.role})`
                                : author.profileId}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/authors/${author.slug}`}
                        className="inline-flex items-center gap-1 border border-[#E4E0D8] px-2.5 py-1.5 text-xs hover:border-[#161513]"
                        title="View public journalist profile"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => handleEdit(author)}
                        className="p-2 border border-[#E4E0D8] hover:border-[#161513] disabled:opacity-40"
                        aria-label={`Edit ${author.name}`}
                        title="Edit author profile"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleToggleActive(author)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 border text-[11px] font-mono uppercase disabled:opacity-40 ${
                          author.isActive !== false
                            ? 'border-[#E4E0D8] text-[#5C5852] hover:border-[#8B1E2D] hover:text-[#8B1E2D]'
                            : 'border-[#161513] bg-[#161513] text-white hover:bg-[#8B1E2D] hover:border-[#8B1E2D]'
                        }`}
                        title={
                          author.isActive !== false
                            ? 'Deactivate author without deleting articles'
                            : 'Activate author profile'
                        }
                      >
                        <Power className="w-3 h-3" />
                        <span>{author.isActive !== false ? 'Deactivate' : 'Activate'}</span>
                      </button>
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

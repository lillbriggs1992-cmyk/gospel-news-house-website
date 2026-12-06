import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  FileText,
  Film,
  Inbox,
  LayoutDashboard,
  Music,
  Newspaper,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import type {
  ArtistProfile,
  ChartEntry,
  LyricsEntry,
  NewsCategory,
  NewsPost,
  SiteSettings,
  SongGenre,
  SongTrack,
  VideoCategory,
  VideoItem,
} from '../types.ts';
import type { PortalState } from '../data/seedData.ts';
import { isSafeMediaUrl, readLocalMediaFile, slugify } from '../data/portalStore.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

type AdminTab =
  | 'overview'
  | 'posts'
  | 'songs'
  | 'videos'
  | 'lyrics'
  | 'charts'
  | 'artists'
  | 'submissions'
  | 'settings';

interface AdminPortalProps {
  state: PortalState;
  onUpdateState: (updater: (prev: PortalState) => PortalState) => void;
  onResetDemo: () => void;
  onExitAdmin: () => void;
}

function FileUploadField({
  label,
  accept,
  value,
  onChange,
  placeholder,
  helperText,
}: {
  label: string;
  accept: string;
  value: string;
  onChange: (url: string) => void;
  placeholder: string;
  helperText?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const url = await readLocalMediaFile(file);
      onChange(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to load file.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-xs font-semibold text-neutral-700 mb-1.5">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-[#C9932B] focus:outline-none"
        />
        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-neutral-50 px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-[#C9932B] hover:bg-white transition-colors whitespace-nowrap shrink-0">
          <Upload className="h-3.5 w-3.5 text-[#A6761E]" />
          {uploading ? 'Loading...' : 'Choose File'}
          <input
            type="file"
            accept={accept}
            disabled={uploading}
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </label>
      </div>
      {helperText && <p className="mt-1 text-[11px] text-neutral-500">{helperText}</p>}
      {uploadError && <p className="mt-1 text-xs text-red-600">{uploadError}</p>}
    </div>
  );
}

export function AdminPortal({ state, onUpdateState, onResetDemo, onExitAdmin }: AdminPortalProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // News form state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<NewsCategory>('News');
  const [postAuthor, setPostAuthor] = useState('GNH Editorial Desk');
  const [postCover, setPostCover] = useState('');
  const [postExcerpt, setPostExcerpt] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postHero, setPostHero] = useState(false);
  const [postTrending, setPostTrending] = useState(true);
  const [postBreaking, setPostBreaking] = useState(false);

  // Song form state
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songFeaturing, setSongFeaturing] = useState('');
  const [songProducer, setSongProducer] = useState('');
  const [songGenre, setSongGenre] = useState<SongGenre>('Afrogospel');
  const [songAlbum, setSongAlbum] = useState('Single');
  const [songDuration, setSongDuration] = useState('4:05');
  const [songCover, setSongCover] = useState('');
  const [songAudio, setSongAudio] = useState('');
  const [songDesc, setSongDesc] = useState('');
  const [songLyrics, setSongLyrics] = useState('');
  const [songDownloadable, setSongDownloadable] = useState(true);
  const [songFeatured, setSongFeatured] = useState(false);

  // Video form state
  const [vidTitle, setVidTitle] = useState('');
  const [vidArtist, setVidArtist] = useState('');
  const [vidCategory, setVidCategory] = useState<VideoCategory>('Official Video');
  const [vidThumb, setVidThumb] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidDuration, setVidDuration] = useState('4:45');
  const [vidDesc, setVidDesc] = useState('');

  // Lyrics form state
  const [lyrTitle, setLyrTitle] = useState('');
  const [lyrArtist, setLyrArtist] = useState('');
  const [lyrAlbum, setLyrAlbum] = useState('Single');
  const [lyrProducer, setLyrProducer] = useState('');
  const [lyrYear, setLyrYear] = useState('2026');
  const [lyrSongId, setLyrSongId] = useState('');
  const [lyrContent, setLyrContent] = useState('');

  // Charts draft state
  const [chartsDraft, setChartsDraft] = useState<ChartEntry[]>(state.charts);
  const [chartSongToAdd, setChartSongToAdd] = useState('');

  // Artist form state
  const [artName, setArtName] = useState('');
  const [artLocation, setArtLocation] = useState('');
  const [artGenres, setArtGenres] = useState('Afrogospel, Worship');
  const [artListeners, setArtListeners] = useState('45K');
  const [artImage, setArtImage] = useState('');
  const [artBio, setArtBio] = useState('');
  const [artIg, setArtIg] = useState('');
  const [artYt, setArtYt] = useState('');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(state.settings);

  const notify = (msg: string) => {
    setToast(msg);
    setErrorMsg('');
    window.setTimeout(() => setToast(''), 3200);
  };

  /* ---- Handlers ---- */
  const handleSavePost = (e: FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) return;
    const cover = isSafeMediaUrl(postCover) ? postCover || 'artwork:gold-vinyl' : 'artwork:gold-vinyl';

    if (editingPostId) {
      onUpdateState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => {
          if (p.id === editingPostId) {
            return {
              ...p,
              title: postTitle.trim(),
              category: postCategory,
              author: postAuthor.trim() || 'GNH Editorial Desk',
              coverImage: cover,
              excerpt: postExcerpt.trim() || postContent.trim().slice(0, 180),
              content: postContent.trim(),
              featuredHero: postHero,
              trending: postTrending,
              breaking: postBreaking,
            };
          }
          return postHero ? { ...p, featuredHero: false } : p;
        }),
      }));
      notify('Article updated and published.');
    } else {
      const newPost: NewsPost = {
        id: `post-${Date.now()}`,
        slug: `${slugify(postTitle)}-${Date.now().toString(36)}`,
        title: postTitle.trim(),
        category: postCategory,
        excerpt: postExcerpt.trim() || postContent.trim().slice(0, 180),
        content: postContent.trim(),
        coverImage: cover,
        author: postAuthor.trim() || 'GNH Editorial Desk',
        publishedAt: new Date().toISOString(),
        readTime: `${Math.max(2, Math.ceil(postContent.trim().split(/\s+/).length / 180))} min read`,
        featuredHero: postHero,
        trending: postTrending,
        breaking: postBreaking,
        likes: 0,
        views: 0,
        comments: [],
      };
      onUpdateState((prev) => ({
        ...prev,
        posts: [
          newPost,
          ...prev.posts.map((p) => (postHero ? { ...p, featuredHero: false } : p)),
        ],
      }));
      notify('New article published live.');
    }

    setEditingPostId(null);
    setPostTitle('');
    setPostExcerpt('');
    setPostContent('');
    setPostCover('');
    setPostHero(false);
    setPostTrending(true);
    setPostBreaking(false);
  };

  const startEditPost = (p: NewsPost) => {
    setEditingPostId(p.id);
    setPostTitle(p.title);
    setPostCategory(p.category);
    setPostAuthor(p.author);
    setPostCover(p.coverImage);
    setPostExcerpt(p.excerpt);
    setPostContent(p.content);
    setPostHero(p.featuredHero);
    setPostTrending(p.trending);
    setPostBreaking(p.breaking);
    setTab('posts');
  };

  const handleSaveSong = (e: FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim() || !songArtist.trim()) return;
    const cover = isSafeMediaUrl(songCover) ? songCover || 'artwork:gold-vinyl' : 'artwork:gold-vinyl';
    const audio = isSafeMediaUrl(songAudio) ? songAudio.trim() : '';

    if (editingSongId) {
      onUpdateState((prev) => ({
        ...prev,
        songs: prev.songs.map((s) =>
          s.id === editingSongId
            ? {
                ...s,
                title: songTitle.trim(),
                artist: songArtist.trim(),
                featuring: songFeaturing.trim(),
                producer: songProducer.trim(),
                genre: songGenre,
                album: songAlbum.trim() || 'Single',
                duration: songDuration.trim() || '4:00',
                coverImage: cover,
                audioUrl: audio,
                description: songDesc.trim(),
                downloadable: songDownloadable,
                featured: songFeatured,
              }
            : s,
        ),
      }));
      notify('Song updated.');
    } else {
      const songId = `song-${Date.now()}`;
      const lyricsId = songLyrics.trim() ? `lyric-${Date.now()}` : '';
      const newSong: SongTrack = {
        id: songId,
        slug: `${slugify(songTitle)}-${slugify(songArtist)}`,
        title: songTitle.trim(),
        artist: songArtist.trim(),
        featuring: songFeaturing.trim(),
        producer: songProducer.trim(),
        genre: songGenre,
        album: songAlbum.trim() || 'Single',
        duration: songDuration.trim() || '4:00',
        coverImage: cover,
        audioUrl: audio,
        downloadable: songDownloadable,
        releaseDate: new Date().toISOString().slice(0, 10),
        description: songDesc.trim(),
        lyricsId,
        plays: 0,
        likes: 0,
        featured: songFeatured,
      };

      onUpdateState((prev) => {
        const nextLyrics = lyricsId
          ? [
              {
                id: lyricsId,
                slug: `${slugify(songTitle)}-lyrics`,
                songTitle: songTitle.trim(),
                artist: songArtist.trim(),
                album: songAlbum.trim() || 'Single',
                producer: songProducer.trim() || 'GNH Studio',
                releaseYear: new Date().getFullYear().toString(),
                songId,
                content: songLyrics.trim(),
                views: 0,
                verified: true,
              },
              ...prev.lyrics,
            ]
          : prev.lyrics;
        return {
          ...prev,
          songs: [newSong, ...prev.songs],
          lyrics: nextLyrics,
        };
      });
      notify('Song uploaded and published to catalog.');
    }

    setEditingSongId(null);
    setSongTitle('');
    setSongArtist('');
    setSongFeaturing('');
    setSongProducer('');
    setSongCover('');
    setSongAudio('');
    setSongDesc('');
    setSongLyrics('');
    setSongFeatured(false);
  };

  const startEditSong = (s: SongTrack) => {
    setEditingSongId(s.id);
    setSongTitle(s.title);
    setSongArtist(s.artist);
    setSongFeaturing(s.featuring);
    setSongProducer(s.producer);
    setSongGenre(s.genre);
    setSongAlbum(s.album);
    setSongDuration(s.duration);
    setSongCover(s.coverImage);
    setSongAudio(s.audioUrl);
    setSongDesc(s.description);
    setSongDownloadable(s.downloadable);
    setSongFeatured(s.featured);
    setTab('songs');
  };

  const handleCreateVideo = (e: FormEvent) => {
    e.preventDefault();
    if (!vidTitle.trim() || !vidArtist.trim()) return;
    const newVideo: VideoItem = {
      id: `vid-${Date.now()}`,
      slug: slugify(vidTitle),
      title: vidTitle.trim(),
      artist: vidArtist.trim(),
      category: vidCategory,
      thumbnail: isSafeMediaUrl(vidThumb) ? vidThumb || 'artwork:crimson-choir' : 'artwork:crimson-choir',
      videoUrl: isSafeMediaUrl(vidUrl) ? vidUrl || 'gnh-session:golden-grace' : 'gnh-session:golden-grace',
      duration: vidDuration.trim() || '4:30',
      publishedAt: new Date().toISOString(),
      description: vidDesc.trim(),
      views: 0,
      featured: false,
    };
    onUpdateState((prev) => ({ ...prev, videos: [newVideo, ...prev.videos] }));
    setVidTitle('');
    setVidArtist('');
    setVidThumb('');
    setVidUrl('');
    setVidDesc('');
    notify('Video published to GNH TV.');
  };

  const handleCreateLyrics = (e: FormEvent) => {
    e.preventDefault();
    if (!lyrTitle.trim() || !lyrArtist.trim() || !lyrContent.trim()) return;
    const id = `lyric-${Date.now()}`;
    const newEntry: LyricsEntry = {
      id,
      slug: `${slugify(lyrTitle)}-lyrics`,
      songTitle: lyrTitle.trim(),
      artist: lyrArtist.trim(),
      album: lyrAlbum.trim() || 'Single',
      producer: lyrProducer.trim(),
      releaseYear: lyrYear.trim() || '2026',
      songId: lyrSongId,
      content: lyrContent.trim(),
      views: 0,
      verified: true,
    };
    onUpdateState((prev) => ({
      ...prev,
      lyrics: [newEntry, ...prev.lyrics],
      songs: lyrSongId
        ? prev.songs.map((s) => (s.id === lyrSongId ? { ...s, lyricsId: id } : s))
        : prev.songs,
    }));
    setLyrTitle('');
    setLyrArtist('');
    setLyrProducer('');
    setLyrSongId('');
    setLyrContent('');
    notify('Verified lyrics added.');
  };

  const handleSaveCharts = () => {
    const normalized = chartsDraft.map((item, idx) => ({ ...item, rank: idx + 1 }));
    onUpdateState((prev) => ({ ...prev, charts: normalized }));
    setChartsDraft(normalized);
    notify('Weekly Gospel Top 20 chart updated.');
  };

  const handleCreateArtist = (e: FormEvent) => {
    e.preventDefault();
    if (!artName.trim()) return;
    const first = artName.trim().charAt(0).toUpperCase();
    const letter = /^[A-Z]$/.test(first) ? first : '#';
    const newArtist: ArtistProfile = {
      id: `art-${Date.now()}`,
      slug: slugify(artName),
      name: artName.trim(),
      letter,
      location: artLocation.trim(),
      genres: artGenres.split(',').map((g) => g.trim()).filter(Boolean),
      bio: artBio.trim(),
      imageUrl: isSafeMediaUrl(artImage) ? artImage || 'artwork:obsidian-wave' : 'artwork:obsidian-wave',
      verified: true,
      monthlyListeners: artListeners.trim() || '25K',
      socials: {
        instagram: isSafeMediaUrl(artIg) ? artIg.trim() : '',
        youtube: isSafeMediaUrl(artYt) ? artYt.trim() : '',
      },
    };
    onUpdateState((prev) => ({ ...prev, artists: [...prev.artists, newArtist] }));
    setArtName('');
    setArtLocation('');
    setArtImage('');
    setArtBio('');
    setArtIg('');
    setArtYt('');
    notify('Artist profile added to directory.');
  };

  const handleSubmissionAction = (id: string, status: 'approved' | 'archived') => {
    onUpdateState((prev) => {
      const target = prev.submissions.find((s) => s.id === id);
      if (!target) return prev;
      const nextSubmissions = prev.submissions.map((s) => (s.id === id ? { ...s, status } : s));
      if (status !== 'approved') {
        return { ...prev, submissions: nextSubmissions };
      }

      if (target.type === 'song') {
        const song: SongTrack = {
          id: `song-${Date.now()}`,
          slug: slugify(target.title),
          title: target.title,
          artist: target.artistName,
          featuring: '',
          producer: '',
          genre: 'Worship',
          album: 'Single',
          duration: '3:50',
          coverImage: target.coverUrl || 'artwork:gold-vinyl',
          audioUrl: target.mediaUrl || '',
          downloadable: true,
          releaseDate: new Date().toISOString().slice(0, 10),
          description: target.notes || `Submitted by ${target.artistName}.`,
          lyricsId: '',
          plays: 0,
          likes: 0,
          featured: false,
        };
        return { ...prev, submissions: nextSubmissions, songs: [song, ...prev.songs] };
      }

      if (target.type === 'video') {
        const video: VideoItem = {
          id: `vid-${Date.now()}`,
          slug: slugify(target.title),
          title: target.title,
          artist: target.artistName,
          category: 'Official Video',
          thumbnail: target.coverUrl || 'artwork:crimson-choir',
          videoUrl: target.mediaUrl || 'gnh-session:golden-grace',
          duration: '4:15',
          publishedAt: new Date().toISOString(),
          description: target.notes || `Video premiere by ${target.artistName}.`,
          views: 0,
          featured: false,
        };
        return { ...prev, submissions: nextSubmissions, videos: [video, ...prev.videos] };
      }

      const post: NewsPost = {
        id: `post-${Date.now()}`,
        slug: slugify(target.title),
        title: target.title,
        category: 'News',
        excerpt: (target.notes || target.title).slice(0, 180),
        content: target.notes || target.title,
        coverImage: target.coverUrl || 'artwork:ivory-hymn',
        author: target.artistName,
        publishedAt: new Date().toISOString(),
        readTime: '3 min read',
        featuredHero: false,
        trending: false,
        breaking: false,
        likes: 0,
        views: 0,
        comments: [],
      };
      return { ...prev, submissions: nextSubmissions, posts: [post, ...prev.posts] };
    });

    notify(status === 'approved' ? 'Approved and published live.' : 'Submission archived.');
  };

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    onUpdateState((prev) => ({ ...prev, settings: settingsForm }));
    notify('Site settings updated.');
  };

  const pendingSubmissions = state.submissions.filter((s) => s.status === 'pending');

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'posts', label: 'News & Articles', icon: Newspaper, count: state.posts.length },
    { id: 'songs', label: 'Songs & Audio', icon: Music, count: state.songs.length },
    { id: 'videos', label: 'Videos (GNH TV)', icon: Film, count: state.videos.length },
    { id: 'lyrics', label: 'Lyrics', icon: FileText, count: state.lyrics.length },
    { id: 'charts', label: 'Top 20 Charts', icon: TrendingUp, count: chartsDraft.length },
    { id: 'artists', label: 'Artists A–Z', icon: Users, count: state.artists.length },
    { id: 'submissions', label: 'Submissions', icon: Inbox, count: pendingSubmissions.length },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Admin Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#A6761E]">
            Gospel News House Content Studio
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
            Admin Upload & Editorial Manager
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitAdmin}
            className="rounded-lg bg-[#0B0B0C] px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
          >
            View Live Site
          </button>
        </div>
      </div>

      {toast && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <Check className="h-4 w-4 text-emerald-700" />
          {toast}
        </div>
      )}
      {errorMsg && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0B0B0C] text-white'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? 'text-[#D9A441]' : 'text-neutral-400'}`} />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-[#D9A441]' : 'text-neutral-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-8">
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Published Songs', val: state.songs.length },
                  { label: 'News & Features', val: state.posts.length },
                  { label: 'GNH TV Videos', val: state.videos.length },
                  { label: 'Pending Inbox', val: pendingSubmissions.length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-neutral-200 bg-white p-4">
                    <p className="text-xs text-neutral-500">{stat.label}</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-neutral-950 tabular-nums">
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6">
                <h2 className="font-display text-lg font-bold text-neutral-950">Quick Publish Actions</h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Upload new gospel tracks, music videos, news articles, lyrics, or chart updates directly in the browser.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setTab('songs')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0B0B0C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#D9A441]" />
                    Upload New Song
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('posts')}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-900 hover:border-neutral-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Publish News Story
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('videos')}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-900 hover:border-neutral-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add GNH TV Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('charts')}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-900 hover:border-neutral-500"
                  >
                    Update Top 20 Chart
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* NEWS & ARTICLES TAB */}
          {tab === 'posts' && (
            <div className="space-y-8">
              <form
                onSubmit={handleSavePost}
                className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    {editingPostId ? 'Edit Article' : 'Publish News Article or Feature'}
                  </h2>
                  {editingPostId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPostId(null);
                        setPostTitle('');
                        setPostExcerpt('');
                        setPostContent('');
                        setPostCover('');
                      }}
                      className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Headline</label>
                    <input
                      type="text"
                      required
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder="Enter article headline..."
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Category</label>
                    <select
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value as NewsCategory)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:border-[#C9932B] focus:outline-none"
                    >
                      {(['News', 'Reviews', 'Interviews', 'Events', 'Ministry', 'Lists', 'Podcasts'] as NewsCategory[]).map(
                        (cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Author</label>
                    <input
                      type="text"
                      value={postAuthor}
                      onChange={(e) => setPostAuthor(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <FileUploadField
                    label="Cover Image (Choose File or Paste URL)"
                    accept="image/jpeg,image/png,image/webp"
                    value={postCover}
                    onChange={setPostCover}
                    placeholder="https://... or choose local image"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Short Excerpt</label>
                  <input
                    type="text"
                    value={postExcerpt}
                    onChange={(e) => setPostExcerpt(e.target.value)}
                    placeholder="1-2 sentence summary shown on homepage cards..."
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Full Article Body</label>
                  <textarea
                    required
                    rows={6}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Write full story prose (separate paragraphs with a blank line)..."
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-5 text-sm text-neutral-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postHero}
                      onChange={(e) => setPostHero(e.target.checked)}
                      className="accent-[#0B0B0C]"
                    />
                    Set as Lead Hero Story
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postTrending}
                      onChange={(e) => setPostTrending(e.target.checked)}
                      className="accent-[#0B0B0C]"
                    />
                    Show in Trending Picks
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postBreaking}
                      onChange={(e) => setPostBreaking(e.target.checked)}
                      className="accent-[#0B0B0C]"
                    />
                    Add to Breaking Ticker
                  </label>
                </div>

                <button
                  type="submit"
                  className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
                >
                  {editingPostId ? 'Save Changes' : 'Publish Article'}
                </button>
              </form>

              <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
                <div className="border-b border-neutral-200 px-5 py-3.5">
                  <h3 className="font-display text-sm font-bold text-neutral-950">
                    Manage Published Articles ({state.posts.length})
                  </h3>
                </div>
                <div className="divide-y divide-neutral-200">
                  {state.posts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-neutral-200">
                          <MediaArtwork src={p.coverImage} alt={p.title} aspectClass="h-full w-full" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold text-neutral-950">{p.title}</p>
                          <p className="text-xs text-neutral-500">
                            {p.category} · {p.author}
                            {p.featuredHero ? ' · Lead Hero' : ''}
                            {p.breaking ? ' · Breaking' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditPost(p)}
                          aria-label="Edit article"
                          className="rounded p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateState((prev) => ({
                              ...prev,
                              posts: prev.posts.filter((item) => item.id !== p.id),
                            }));
                            notify('Article deleted.');
                          }}
                          aria-label="Delete article"
                          className="rounded p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SONGS & AUDIO TAB */}
          {tab === 'songs' && (
            <div className="space-y-8">
              <form
                onSubmit={handleSaveSong}
                className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    {editingSongId ? 'Edit Song Track' : 'Upload & Publish New Gospel Song'}
                  </h2>
                  {editingSongId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSongId(null);
                        setSongTitle('');
                        setSongArtist('');
                        setSongCover('');
                        setSongAudio('');
                      }}
                      className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Song Title</label>
                    <input
                      type="text"
                      required
                      value={songTitle}
                      onChange={(e) => setSongTitle(e.target.value)}
                      placeholder="e.g. Pillar of Fire"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Lead Artist</label>
                    <input
                      type="text"
                      required
                      value={songArtist}
                      onChange={(e) => setSongArtist(e.target.value)}
                      placeholder="e.g. Mercy Chinedu"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Featuring (Optional)</label>
                    <input
                      type="text"
                      value={songFeaturing}
                      onChange={(e) => setSongFeaturing(e.target.value)}
                      placeholder="e.g. David Okafor"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Sub-Genre</label>
                    <select
                      value={songGenre}
                      onChange={(e) => setSongGenre(e.target.value as SongGenre)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:border-[#C9932B] focus:outline-none"
                    >
                      {(['Afrogospel', 'Worship', 'Praise', 'Choir & Live', 'Contemporary', 'Hymns'] as SongGenre[]).map(
                        (g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Producer</label>
                    <input
                      type="text"
                      value={songProducer}
                      onChange={(e) => setSongProducer(e.target.value)}
                      placeholder="Producer name"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Album / EP</label>
                    <input
                      type="text"
                      value={songAlbum}
                      onChange={(e) => setSongAlbum(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Duration</label>
                    <input
                      type="text"
                      value={songDuration}
                      onChange={(e) => setSongDuration(e.target.value)}
                      placeholder="4:05"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FileUploadField
                    label="Cover Artwork (Choose JPG/PNG or Paste URL)"
                    accept="image/jpeg,image/png,image/webp"
                    value={songCover}
                    onChange={setSongCover}
                    placeholder="https://... or choose image"
                  />
                  <FileUploadField
                    label="Audio File (Choose MP3/WAV/M4A or Paste URL)"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/ogg"
                    value={songAudio}
                    onChange={setSongAudio}
                    placeholder="https://... or choose audio file"
                    helperText="Selected MP3s stream directly in the Gospel News House bottom audio player."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Editorial Description</label>
                  <textarea
                    rows={2}
                    value={songDesc}
                    onChange={(e) => setSongDesc(e.target.value)}
                    placeholder="Background story on the song and ministry..."
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>

                {!editingSongId && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Optional Song Lyrics (Auto-creates Verified Lyrics Entry)
                    </label>
                    <textarea
                      rows={4}
                      value={songLyrics}
                      onChange={(e) => setSongLyrics(e.target.value)}
                      placeholder="[Verse 1]..."
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-5 text-sm text-neutral-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={songDownloadable}
                      onChange={(e) => setSongDownloadable(e.target.checked)}
                      className="accent-[#0B0B0C]"
                    />
                    Allow Free MP3 Download
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={songFeatured}
                      onChange={(e) => setSongFeatured(e.target.checked)}
                      className="accent-[#0B0B0C]"
                    />
                    Feature on Homepage
                  </label>
                </div>

                <button
                  type="submit"
                  className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
                >
                  {editingSongId ? 'Save Song Changes' : 'Publish Song'}
                </button>
              </form>

              <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
                <div className="border-b border-neutral-200 px-5 py-3.5">
                  <h3 className="font-display text-sm font-bold text-neutral-950">
                    Songs Catalog ({state.songs.length})
                  </h3>
                </div>
                <div className="divide-y divide-neutral-200">
                  {state.songs.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded border border-neutral-200">
                          <MediaArtwork src={s.coverImage} alt={s.title} className="h-full w-full" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold text-neutral-950">{s.title}</p>
                          <p className="text-xs text-neutral-500">
                            {s.artist} · {s.genre} · {s.audioUrl ? 'Audio Attached' : 'Synth Preview'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditSong(s)}
                          aria-label="Edit song"
                          className="rounded p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateState((prev) => ({
                              ...prev,
                              songs: prev.songs.filter((item) => item.id !== s.id),
                            }));
                            notify('Song removed.');
                          }}
                          aria-label="Delete song"
                          className="rounded p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIDEOS TAB */}
          {tab === 'videos' && (
            <div className="space-y-8">
              <form onSubmit={handleCreateVideo} className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-neutral-950">Add Video to GNH TV</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Video Title</label>
                    <input
                      type="text"
                      required
                      value={vidTitle}
                      onChange={(e) => setVidTitle(e.target.value)}
                      placeholder="e.g. Mercy Chinedu — Live Worship Session"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Category</label>
                    <select
                      value={vidCategory}
                      onChange={(e) => setVidCategory(e.target.value as VideoCategory)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:border-[#C9932B] focus:outline-none"
                    >
                      {(['Official Video', 'Live Ministration', 'Interview', 'Lyric Video', 'Sermon & Podcast'] as VideoCategory[]).map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Artist / Ministry</label>
                    <input
                      type="text"
                      required
                      value={vidArtist}
                      onChange={(e) => setVidArtist(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Duration</label>
                    <input
                      type="text"
                      value={vidDuration}
                      onChange={(e) => setVidDuration(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FileUploadField
                    label="Thumbnail Image (Choose File or Paste URL)"
                    accept="image/jpeg,image/png,image/webp"
                    value={vidThumb}
                    onChange={setVidThumb}
                    placeholder="https://... or choose image"
                  />
                  <FileUploadField
                    label="Video File (MP4/WebM) or YouTube URL"
                    accept="video/mp4,video/webm"
                    value={vidUrl}
                    onChange={setVidUrl}
                    placeholder="https://youtube.com/watch?v=... or choose MP4"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={vidDesc}
                    onChange={(e) => setVidDesc(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
                >
                  Publish Video
                </button>
              </form>

              <div className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-200">
                {state.videos.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-12 w-20 shrink-0 overflow-hidden rounded border border-neutral-200">
                        <MediaArtwork src={v.thumbnail} alt={v.title} aspectClass="h-full w-full" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-neutral-950">{v.title}</p>
                        <p className="text-xs text-neutral-500">
                          {v.category} · {v.artist} · {v.duration}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateState((prev) => ({
                          ...prev,
                          videos: prev.videos.filter((item) => item.id !== v.id),
                        }));
                        notify('Video removed.');
                      }}
                      aria-label="Delete video"
                      className="rounded p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LYRICS TAB */}
          {tab === 'lyrics' && (
            <div className="space-y-8">
              <form onSubmit={handleCreateLyrics} className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-neutral-950">Add Verified Song Lyrics</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Song Title</label>
                    <input
                      type="text"
                      required
                      value={lyrTitle}
                      onChange={(e) => setLyrTitle(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Artist</label>
                    <input
                      type="text"
                      required
                      value={lyrArtist}
                      onChange={(e) => setLyrArtist(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Link to Song (Optional)</label>
                    <select
                      value={lyrSongId}
                      onChange={(e) => setLyrSongId(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:border-[#C9932B] focus:outline-none"
                    >
                      <option value="">None</option>
                      {state.songs.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} — {s.artist}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Album</label>
                    <input
                      type="text"
                      value={lyrAlbum}
                      onChange={(e) => setLyrAlbum(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Producer</label>
                    <input
                      type="text"
                      value={lyrProducer}
                      onChange={(e) => setLyrProducer(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Year</label>
                    <input
                      type="text"
                      value={lyrYear}
                      onChange={(e) => setLyrYear(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Formatted Lyrics</label>
                  <textarea
                    required
                    rows={7}
                    value={lyrContent}
                    onChange={(e) => setLyrContent(e.target.value)}
                    placeholder="[Verse 1]&#10;..."
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
                >
                  Publish Lyrics
                </button>
              </form>

              <div className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-200">
                {state.lyrics.map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div>
                      <p className="font-display text-sm font-bold text-neutral-950">{l.songTitle}</p>
                      <p className="text-xs text-neutral-500">
                        {l.artist} · {l.album}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateState((prev) => ({
                          ...prev,
                          lyrics: prev.lyrics.filter((item) => item.id !== l.id),
                        }));
                        notify('Lyrics deleted.');
                      }}
                      aria-label="Delete lyrics"
                      className="rounded p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TOP 20 CHARTS TAB */}
          {tab === 'charts' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-neutral-950">
                      Weekly Gospel Charts Editor
                    </h2>
                    <p className="text-xs text-neutral-500">
                      Reorder chart positions, adjust movement trends, or add tracks from your catalog.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveCharts}
                    className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
                  >
                    Publish Updated Chart
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <select
                    value={chartSongToAdd}
                    onChange={(e) => setChartSongToAdd(e.target.value)}
                    className="flex-1 min-w-[200px] rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select song to add to chart...</option>
                    {state.songs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} — {s.artist}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const song = state.songs.find((s) => s.id === chartSongToAdd);
                      if (!song) return;
                      setChartsDraft((prev) => [
                        ...prev,
                        {
                          id: `chart-${Date.now()}`,
                          rank: prev.length + 1,
                          previousRank: null,
                          movement: 'new',
                          weeksOnChart: 1,
                          peakRank: prev.length + 1,
                          songId: song.id,
                          title: song.title,
                          artist: song.artist,
                          coverImage: song.coverImage,
                          streamsLabel: `${Math.max(10, Math.round(song.plays / 1000))}K`,
                          audioUrl: song.audioUrl,
                        },
                      ]);
                      setChartSongToAdd('');
                    }}
                    className="rounded-lg border border-neutral-300 bg-neutral-50 px-4 py-2 text-xs font-semibold text-neutral-900 hover:bg-neutral-100"
                  >
                    Add to Chart
                  </button>
                </div>

                <div className="mt-5 divide-y divide-neutral-200 border-t border-neutral-200">
                  {chartsDraft.map((item, idx) => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="font-mono text-sm font-bold text-neutral-950 w-7 tabular-nums">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-bold text-neutral-950">{item.title}</p>
                          <p className="truncate text-xs text-neutral-500">{item.artist}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={item.movement}
                          onChange={(e) => {
                            const val = e.target.value as ChartEntry['movement'];
                            setChartsDraft((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, movement: val } : c)),
                            );
                          }}
                          className="rounded border border-neutral-300 px-2 py-1 text-xs bg-white"
                        >
                          <option value="up">Up</option>
                          <option value="down">Down</option>
                          <option value="same">Steady</option>
                          <option value="new">New Entry</option>
                        </select>
                        <input
                          type="text"
                          value={item.streamsLabel}
                          onChange={(e) => {
                            const val = e.target.value;
                            setChartsDraft((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, streamsLabel: val } : c)),
                            );
                          }}
                          className="w-20 rounded border border-neutral-300 px-2 py-1 text-xs font-mono"
                        />
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            setChartsDraft((prev) => {
                              const copy = [...prev];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              return copy.map((c, i) => ({ ...c, rank: i + 1 }));
                            });
                          }}
                          className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === chartsDraft.length - 1}
                          onClick={() => {
                            setChartsDraft((prev) => {
                              const copy = [...prev];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              return copy.map((c, i) => ({ ...c, rank: i + 1 }));
                            });
                          }}
                          className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setChartsDraft((prev) =>
                              prev.filter((_, i) => i !== idx).map((c, i) => ({ ...c, rank: i + 1 })),
                            )
                          }
                          className="rounded p-1.5 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove from chart"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ARTISTS A-Z TAB */}
          {tab === 'artists' && (
            <div className="space-y-8">
              <form onSubmit={handleCreateArtist} className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-neutral-950">Add Artist Profile</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Artist / Choir Name</label>
                    <input
                      type="text"
                      required
                      value={artName}
                      onChange={(e) => setArtName(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">City / Country</label>
                    <input
                      type="text"
                      value={artLocation}
                      onChange={(e) => setArtLocation(e.target.value)}
                      placeholder="Lagos, Nigeria"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Monthly Listeners</label>
                    <input
                      type="text"
                      value={artListeners}
                      onChange={(e) => setArtListeners(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Genres (comma-separated)</label>
                    <input
                      type="text"
                      value={artGenres}
                      onChange={(e) => setArtGenres(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <FileUploadField
                    label="Artist Photo (Choose File or Paste URL)"
                    accept="image/jpeg,image/png,image/webp"
                    value={artImage}
                    onChange={setArtImage}
                    placeholder="https://... or choose photo"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Instagram URL</label>
                    <input
                      type="url"
                      value={artIg}
                      onChange={(e) => setArtIg(e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">YouTube URL</label>
                    <input
                      type="url"
                      value={artYt}
                      onChange={(e) => setArtYt(e.target.value)}
                      placeholder="https://youtube.com/..."
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Artist Biography</label>
                  <textarea
                    rows={3}
                    value={artBio}
                    onChange={(e) => setArtBio(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
                >
                  Add Artist
                </button>
              </form>

              <div className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-200">
                {state.artists.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div>
                      <p className="font-display text-sm font-bold text-neutral-950">{a.name}</p>
                      <p className="text-xs text-neutral-500">
                        {a.location} · {a.genres.join(', ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateState((prev) => ({
                          ...prev,
                          artists: prev.artists.filter((item) => item.id !== a.id),
                        }));
                        notify('Artist removed.');
                      }}
                      aria-label="Delete artist"
                      className="rounded p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUBMISSIONS INBOX TAB */}
          {tab === 'submissions' && (
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
              <div className="border-b border-neutral-200 px-5 py-4">
                <h2 className="font-display text-lg font-bold text-neutral-950">
                  Artist & Ministry Submissions ({state.submissions.length})
                </h2>
              </div>
              {state.submissions.length === 0 ? (
                <p className="p-6 text-sm text-neutral-500">No submissions received yet.</p>
              ) : (
                <div className="divide-y divide-neutral-200">
                  {state.submissions.map((sub) => (
                    <div key={sub.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                          <span className="font-semibold uppercase text-[#A6761E]">{sub.type}</span>
                          <span aria-hidden="true">·</span>
                          <span>{sub.genreOrCategory}</span>
                          <span aria-hidden="true">·</span>
                          <span>Status: {sub.status}</span>
                        </div>
                        <p className="mt-1 font-display text-base font-bold text-neutral-950">
                          {sub.title} — {sub.artistName}
                        </p>
                        <p className="mt-1 text-xs text-neutral-600">{sub.email}</p>
                        {sub.notes && <p className="mt-2 text-sm text-neutral-700">{sub.notes}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {sub.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleSubmissionAction(sub.id, 'approved')}
                            className="rounded-lg bg-[#0B0B0C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
                          >
                            Approve & Publish
                          </button>
                        )}
                        {sub.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => handleSubmissionAction(sub.id, 'archived')}
                            className="rounded-lg border border-neutral-300 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SITE SETTINGS TAB */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-neutral-950">Site & Editorial Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Site Name</label>
                  <input
                    type="text"
                    value={settingsForm.siteName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, siteName: e.target.value })}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Editorial Contact Email</label>
                  <input
                    type="email"
                    value={settingsForm.contactEmail}
                    onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Hero Banner Note</label>
                <input
                  type="text"
                  value={settingsForm.heroBannerNote}
                  onChange={(e) => setSettingsForm({ ...settingsForm, heroBannerNote: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.breakingEnabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, breakingEnabled: e.target.checked })}
                  className="accent-[#0B0B0C]"
                />
                Show Breaking News Ribbon below navigation
              </label>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-neutral-200">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
                >
                  Save Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    notify('Demo catalog restored.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo Content
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

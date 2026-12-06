import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Disc3,
  FileText,
  Film,
  Heart,
  Menu,
  Minus,
  Music,
  Pause,
  Play,
  Search,
  Sparkles,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import type {
  ArtistProfile,
  LyricsEntry,
  NavSection,
  NewsCategory,
  NewsPost,
  SongGenre,
  SongTrack,
  VideoCategory,
  VideoItem,
} from './types.ts';
import type { PortalState } from './data/seedData.ts';
import {
  isSafeMediaUrl,
  loadPortalState,
  resetPortalState,
  savePortalState,
} from './data/portalStore.ts';
import { MediaArtwork } from './components/MediaArtwork.tsx';
import { AudioPlayerBar } from './components/AudioPlayerBar.tsx';
import { VideoTheaterModal } from './components/VideoTheaterModal.tsx';
import { ArticleDetail, ArtistDetail, LyricsDetail, SongDetail } from './components/ReaderViews.tsx';
import { AdminPortal } from './components/AdminPortal.tsx';

type DetailTarget =
  | { kind: 'post'; id: string }
  | { kind: 'song'; id: string }
  | { kind: 'lyrics'; id: string }
  | { kind: 'artist'; id: string }
  | null;

const SONG_GENRES: ('All' | SongGenre)[] = [
  'All',
  'Afrogospel',
  'Worship',
  'Praise',
  'Choir & Live',
  'Contemporary',
  'Hymns',
];

const NEWS_CATEGORIES: ('All' | NewsCategory)[] = [
  'All',
  'News',
  'Reviews',
  'Interviews',
  'Events',
  'Lists',
  'Podcasts',
  'Ministry',
];

const VIDEO_CATEGORIES: ('All' | VideoCategory)[] = [
  'All',
  'Official Video',
  'Live Ministration',
  'Interview',
  'Lyric Video',
  'Sermon & Podcast',
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso);
    const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

export default function App() {
  const [portal, setPortal] = useState<PortalState>(() => loadPortalState());

  const updatePortal = useCallback((updater: (prev: PortalState) => PortalState) => {
    setPortal((prev) => {
      const next = updater(prev);
      savePortalState(next);
      return next;
    });
  }, []);

  const [section, setSection] = useState<NavSection>(() => {
    const hash = window.location.hash.replace('#/', '');
    const valid: NavSection[] = ['home', 'songs', 'videos', 'news', 'lyrics', 'charts', 'artists', 'submit', 'admin'];
    return valid.includes(hash as NavSection) ? (hash as NavSection) : 'home';
  });
  const [detail, setDetail] = useState<DetailTarget>(null);

  // Filters
  const [songGenreFilter, setSongGenreFilter] = useState<'All' | SongGenre>('All');
  const [songSort, setSongSort] = useState<'latest' | 'plays' | 'likes'>('latest');
  const [newsFilter, setNewsFilter] = useState<'All' | NewsCategory>('All');
  const [videoFilter, setVideoFilter] = useState<'All' | VideoCategory>('All');
  const [lyricsQuery, setLyricsQuery] = useState('');
  const [artistLetter, setArtistLetter] = useState<string>('All');

  // Audio & Video Players
  const [currentTrack, setCurrentTrack] = useState<SongTrack | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  // Modals / Drawers
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Newsletter & Public Submission states
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('');

  const [subType, setSubType] = useState<'song' | 'video' | 'news'>('song');
  const [subArtist, setSubArtist] = useState('');
  const [subEmail, setSubEmail] = useState('');
  const [subTitle, setSubTitle] = useState('');
  const [subGenre, setSubGenre] = useState('Worship');
  const [subMediaUrl, setSubMediaUrl] = useState('');
  const [subNotes, setSubNotes] = useState('');
  const [subSent, setSubSent] = useState(false);
  const [subError, setSubError] = useState('');

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#/', '');
      const valid: NavSection[] = ['home', 'songs', 'videos', 'news', 'lyrics', 'charts', 'artists', 'submit', 'admin'];
      if (valid.includes(hash as NavSection)) {
        setSection(hash as NavSection);
        setDetail(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateSection = (next: NavSection) => {
    setSection(next);
    setDetail(null);
    setMobileMenuOpen(false);
    window.location.hash = `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPost = (post: NewsPost) => {
    setDetail({ kind: 'post', id: post.id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    updatePortal((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === post.id ? { ...p, views: p.views + 1 } : p)),
    }));
  };

  const openSongDetail = (song: SongTrack) => {
    setDetail({ kind: 'song', id: song.id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLyricsDetail = (entry: LyricsEntry) => {
    setDetail({ kind: 'lyrics', id: entry.id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    updatePortal((prev) => ({
      ...prev,
      lyrics: prev.lyrics.map((l) => (l.id === entry.id ? { ...l, views: l.views + 1 } : l)),
    }));
  };

  const openArtistDetail = (artist: ArtistProfile) => {
    setDetail({ kind: 'artist', id: artist.id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlaySong = (song: SongTrack) => {
    if (currentTrack?.id === song.id) {
      setIsAudioPlaying((p) => !p);
      return;
    }
    setCurrentTrack(song);
    setIsAudioPlaying(true);
    updatePortal((prev) => ({
      ...prev,
      songs: prev.songs.map((s) => (s.id === song.id ? { ...s, plays: s.plays + 1 } : s)),
    }));
  };

  const handleOpenVideo = (video: VideoItem) => {
    setIsAudioPlaying(false);
    setActiveVideo(video);
    updatePortal((prev) => ({
      ...prev,
      videos: prev.videos.map((v) => (v.id === video.id ? { ...v, views: v.views + 1 } : v)),
    }));
  };

  const handleLikePost = async (id: string) => {
    updatePortal((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p)),
    }));
  };

  const handleAddComment = async (postId: string, author: string, body: string) => {
    const newComment = {
      id: `c-${Date.now()}`,
      author: author.slice(0, 80),
      body: body.slice(0, 1000),
      createdAt: new Date().toISOString(),
    };
    updatePortal((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, comments: [newComment, ...p.comments] } : p,
      ),
    }));
  };

  const handleLikeSong = async (id: string) => {
    updatePortal((prev) => ({
      ...prev,
      songs: prev.songs.map((s) => (s.id === id ? { ...s, likes: s.likes + 1 } : s)),
    }));
  };

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim().toLowerCase();
    if (!email || !email.includes('@') || !email.includes('.')) {
      setNewsletterStatus('Please enter a valid email address.');
      return;
    }
    updatePortal((prev) => {
      if (prev.subscribers.some((s) => s.email === email)) return prev;
      return {
        ...prev,
        subscribers: [
          { id: `nl-${Date.now()}`, email, subscribedAt: new Date().toISOString() },
          ...prev.subscribers,
        ],
      };
    });
    setNewsletterEmail('');
    setNewsletterStatus('Subscribed to the Weekly Gospel Dispatch.');
  };

  const handleSubmissionForm = (e: FormEvent) => {
    e.preventDefault();
    setSubError('');
    setSubSent(false);
    if (!subArtist.trim() || !subEmail.includes('@') || !subTitle.trim()) {
      setSubError('Artist/ministry name, valid email, and title are required.');
      return;
    }
    const safeMedia = isSafeMediaUrl(subMediaUrl) ? subMediaUrl.trim() : '';
    updatePortal((prev) => ({
      ...prev,
      submissions: [
        {
          id: `sub-${Date.now()}`,
          type: subType,
          artistName: subArtist.trim(),
          email: subEmail.trim(),
          title: subTitle.trim(),
          genreOrCategory: subGenre.trim() || 'Worship',
          mediaUrl: safeMedia,
          coverUrl: '',
          notes: subNotes.trim(),
          status: 'pending',
          submittedAt: new Date().toISOString(),
        },
        ...prev.submissions,
      ],
    }));
    setSubSent(true);
    setSubArtist('');
    setSubEmail('');
    setSubTitle('');
    setSubMediaUrl('');
    setSubNotes('');
  };

  // Derived collections
  const filteredSongs = useMemo(() => {
    const list =
      songGenreFilter === 'All'
        ? [...portal.songs]
        : portal.songs.filter((s) => s.genre === songGenreFilter);
    if (songSort === 'plays') return list.sort((a, b) => b.plays - a.plays);
    if (songSort === 'likes') return list.sort((a, b) => b.likes - a.likes);
    return list;
  }, [portal.songs, songGenreFilter, songSort]);

  const filteredPosts = useMemo(() => {
    return newsFilter === 'All'
      ? portal.posts
      : portal.posts.filter((p) => p.category === newsFilter);
  }, [portal.posts, newsFilter]);

  const filteredVideos = useMemo(() => {
    return videoFilter === 'All'
      ? portal.videos
      : portal.videos.filter((v) => v.category === videoFilter);
  }, [portal.videos, videoFilter]);

  const filteredLyrics = useMemo(() => {
    const q = lyricsQuery.trim().toLowerCase();
    if (!q) return portal.lyrics;
    return portal.lyrics.filter(
      (l) =>
        l.songTitle.toLowerCase().includes(q) ||
        l.artist.toLowerCase().includes(q) ||
        l.content.toLowerCase().includes(q),
    );
  }, [portal.lyrics, lyricsQuery]);

  const sortedArtists = useMemo(() => {
    return [...portal.artists].sort((a, b) => a.name.localeCompare(b.name));
  }, [portal.artists]);

  const filteredArtists = useMemo(() => {
    if (artistLetter === 'All') return sortedArtists;
    return sortedArtists.filter((a) => a.letter.toUpperCase() === artistLetter);
  }, [sortedArtists, artistLetter]);

  const sortedCharts = useMemo(() => {
    return [...portal.charts].sort((a, b) => a.rank - b.rank);
  }, [portal.charts]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { songs: [], posts: [], videos: [], lyrics: [], artists: [] };
    return {
      songs: portal.songs.filter(
        (s) => s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q),
      ),
      posts: portal.posts.filter(
        (p) => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q),
      ),
      videos: portal.videos.filter(
        (v) => v.title.toLowerCase().includes(q) || v.artist.toLowerCase().includes(q),
      ),
      lyrics: portal.lyrics.filter(
        (l) => l.songTitle.toLowerCase().includes(q) || l.artist.toLowerCase().includes(q),
      ),
      artists: portal.artists.filter((a) => a.name.toLowerCase().includes(q)),
    };
  }, [portal, searchQuery]);

  const playPrevTrack = () => {
    if (!currentTrack || portal.songs.length === 0) return;
    const idx = portal.songs.findIndex((s) => s.id === currentTrack.id);
    const prevIdx = idx <= 0 ? portal.songs.length - 1 : idx - 1;
    handlePlaySong(portal.songs[prevIdx]);
  };

  const playNextTrack = useCallback(() => {
    if (!currentTrack || portal.songs.length === 0) return;
    const idx = portal.songs.findIndex((s) => s.id === currentTrack.id);
    const nextIdx = (idx + 1) % portal.songs.length;
    setCurrentTrack(portal.songs[nextIdx]);
    setIsAudioPlaying(true);
  }, [portal.songs, currentTrack]);

  const leadPost = portal.posts.find((p) => p.featuredHero) || portal.posts[0];
  const trendingPosts = portal.posts.filter((p) => p.id !== leadPost?.id).slice(0, 4);
  const breakingPosts = portal.posts.filter((p) => p.breaking);

  const primaryNav: { id: NavSection; label: string }[] = [
    { id: 'songs', label: 'Songs' },
    { id: 'videos', label: 'Videos' },
    { id: 'news', label: 'News' },
    { id: 'lyrics', label: 'Lyrics' },
    { id: 'charts', label: 'Charts' },
  ];

  // Resolve detail view if active
  const activePost = detail?.kind === 'post' ? portal.posts.find((p) => p.id === detail.id) : null;
  const activeSong = detail?.kind === 'song' ? portal.songs.find((s) => s.id === detail.id) : null;
  const activeLyrics = detail?.kind === 'lyrics' ? portal.lyrics.find((l) => l.id === detail.id) : null;
  const activeArtist = detail?.kind === 'artist' ? portal.artists.find((a) => a.id === detail.id) : null;

  return (
    <div className={`min-h-screen bg-white text-neutral-900 ${currentTrack ? 'pb-20' : ''}`}>
      {/* TOP BAR CONTRACT: 3-Zone Obsidian Header */}
      <header className="sticky top-0 z-30 border-b border-neutral-800 bg-[#0B0B0C] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark + Emblem */}
          <button
            type="button"
            onClick={() => navigateSection('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A441] rounded"
          >
            <img
              src="/assets/aistudio/IMG-20261206-WA0006_f8d20205.jpg"
              alt="Gospel News House Logo"
              className="h-10 w-10 rounded-full object-cover shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              {portal.settings.siteName}
            </span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-300" aria-label="Primary">
            {primaryNav.map((item) => {
              const isActive = section === item.id && !detail;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateSection(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                    isActive ? 'text-[#D9A441] font-semibold' : ''
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#D9A441]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Search + Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Gospel News House"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateSection('admin')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D9A441] px-4 py-2 text-xs font-bold text-[#0B0B0C] hover:bg-[#E5B85C] transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Admin Studio
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-300 hover:bg-neutral-800 hover:text-white"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-neutral-800 bg-[#0B0B0C] px-4 py-3 space-y-1">
            {[
              ...primaryNav,
              { id: 'artists' as NavSection, label: 'Artists A–Z' },
              { id: 'submit' as NavSection, label: 'Submit Music' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateSection(item.id)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                  section === item.id ? 'bg-neutral-800 text-[#D9A441]' : 'text-neutral-200 hover:bg-neutral-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Breaking Headlines Bar */}
      {portal.settings.breakingEnabled && breakingPosts.length > 0 && section !== 'admin' && (
        <div className="border-b border-neutral-200 bg-[#FAFAFA]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8 text-xs">
            <div className="flex min-w-0 items-center gap-3">
              <span className="font-mono font-bold uppercase tracking-wider text-[#B91C1C] shrink-0">
                Latest
              </span>
              <span className="text-neutral-300" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => openPost(breakingPosts[0])}
                className="truncate font-medium text-neutral-800 hover:text-[#A6761E] transition-colors text-left"
              >
                {breakingPosts[0].title}
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigateSection('submit')}
              className="hidden sm:inline-flex items-center gap-1 font-semibold text-[#A6761E] hover:underline whitespace-nowrap shrink-0"
            >
              Submit Music <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT SWITCHER */}
      <main>
        {activePost ? (
          <ArticleDetail
            post={activePost}
            relatedPosts={portal.posts.filter((p) => p.id !== activePost.id)}
            onBack={() => setDetail(null)}
            onLike={handleLikePost}
            onAddComment={handleAddComment}
            onSelectPost={openPost}
          />
        ) : activeSong ? (
          <SongDetail
            song={activeSong}
            lyrics={portal.lyrics.find((l) => l.id === activeSong.lyricsId || l.songId === activeSong.id)}
            isCurrentPlaying={currentTrack?.id === activeSong.id && isAudioPlaying}
            onBack={() => setDetail(null)}
            onPlay={handlePlaySong}
            onLike={handleLikeSong}
            onOpenLyrics={openLyricsDetail}
          />
        ) : activeLyrics ? (
          <LyricsDetail
            entry={activeLyrics}
            linkedSong={portal.songs.find((s) => s.id === activeLyrics.songId || s.lyricsId === activeLyrics.id)}
            onBack={() => setDetail(null)}
            onPlaySong={handlePlaySong}
          />
        ) : activeArtist ? (
          <ArtistDetail
            artist={activeArtist}
            songs={portal.songs}
            videos={portal.videos}
            posts={portal.posts}
            onBack={() => setDetail(null)}
            onPlaySong={handlePlaySong}
            onOpenSong={openSongDetail}
            onOpenVideo={handleOpenVideo}
            onOpenPost={openPost}
          />
        ) : section === 'admin' ? (
          <AdminPortal
            state={portal}
            onUpdateState={updatePortal}
            onResetDemo={() => setPortal(resetPortalState())}
            onExitAdmin={() => navigateSection('home')}
          />
        ) : section === 'songs' ? (
          /* ---------------- SONGS PAGE ---------------- */
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#A6761E]">GNH Music Catalog</p>
                <h1 className="mt-1 font-display text-3xl font-extrabold text-neutral-950">Gospel Songs & Singles</h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-neutral-500">Sort by:</span>
                {(['latest', 'plays', 'likes'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSongSort(s)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      songSort === s ? 'bg-[#0B0B0C] text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {s === 'latest' ? 'Latest' : s === 'plays' ? 'Most Played' : 'Most Liked'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {SONG_GENRES.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSongGenreFilter(genre)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    songGenreFilter === genre
                      ? 'bg-[#D9A441] text-[#0B0B0C]'
                      : 'border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSongs.map((song) => {
                const playing = currentTrack?.id === song.id && isAudioPlaying;
                return (
                  <div
                    key={song.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-shadow hover:shadow-md"
                  >
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => openSongDetail(song)}
                        className="block w-full text-left"
                      >
                        <MediaArtwork
                          src={song.coverImage}
                          alt={song.title}
                          title={song.title}
                          subtitle={song.artist}
                          aspectClass="aspect-[4/3]"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlaySong(song)}
                        aria-label={playing ? `Pause ${song.title}` : `Play ${song.title}`}
                        className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#0B0B0C]/90 text-[#D9A441] shadow-lg hover:bg-[#D9A441] hover:text-[#0B0B0C] transition-colors"
                      >
                        {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
                      </button>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-xs text-neutral-500">
                        <span className="font-semibold text-[#A6761E]">{song.genre}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{song.duration}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{song.plays.toLocaleString()} plays</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => openSongDetail(song)}
                        className="mt-1.5 text-left font-display text-lg font-bold text-neutral-950 hover:text-[#A6761E] transition-colors"
                      >
                        {song.title}
                      </button>
                      <p className="mt-0.5 text-sm text-neutral-600">
                        {song.artist}
                        {song.featuring ? ` ft. ${song.featuring}` : ''}
                      </p>
                      <div className="mt-auto pt-4 flex items-center justify-between border-t border-neutral-100 text-xs text-neutral-500">
                        <span>{song.album}</span>
                        <button
                          type="button"
                          onClick={() => openSongDetail(song)}
                          className="font-semibold text-neutral-900 hover:text-[#A6761E]"
                        >
                          Stream & Lyrics →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : section === 'videos' ? (
          /* ---------------- VIDEOS (GNH TV) PAGE ---------------- */
          <div className="bg-[#0B0B0C] text-white min-h-[75vh]">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-800 pb-5">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#D9A441]">GNH TV</p>
                  <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
                    Gospel Music Videos & Live Ministrations
                  </h1>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {VIDEO_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setVideoFilter(cat)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      videoFilter === cat
                        ? 'bg-[#D9A441] text-[#0B0B0C]'
                        : 'border border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-600'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-7">
                {filteredVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => handleOpenVideo(vid)}
                    className="group overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 text-left hover:border-[#D9A441]/60 transition-colors"
                  >
                    <div className="relative">
                      <MediaArtwork
                        src={vid.thumbnail}
                        alt={vid.title}
                        title={vid.title}
                        aspectClass="aspect-video"
                      />
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#D9A441] text-[#0B0B0C] shadow-xl transition-transform group-hover:scale-105">
                          <Play className="h-6 w-6 fill-current ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-3 right-3 rounded bg-black/80 px-2 py-0.5 font-mono text-xs text-white tabular-nums">
                        {vid.duration}
                      </span>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#D9A441] font-medium">
                        {vid.category} · {vid.views.toLocaleString()} views
                      </p>
                      <h2 className="mt-1.5 font-display text-xl font-bold text-white group-hover:text-[#D9A441] transition-colors headline-balance">
                        {vid.title}
                      </h2>
                      <p className="mt-1 text-sm text-neutral-400">{vid.artist}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : section === 'news' ? (
          /* ---------------- NEWS PAGE ---------------- */
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="border-b border-neutral-200 pb-5">
              <p className="text-xs font-mono uppercase tracking-wider text-[#A6761E]">Editorial Desk</p>
              <h1 className="mt-1 font-display text-3xl font-extrabold text-neutral-950">
                Gospel News, Reviews & Interviews
              </h1>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {NEWS_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewsFilter(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    newsFilter === cat
                      ? 'bg-[#0B0B0C] text-white'
                      : 'border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => openPost(post)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white text-left hover:shadow-md transition-shadow"
                >
                  <MediaArtwork
                    src={post.coverImage}
                    alt={post.title}
                    title={post.title}
                    subtitle={post.category}
                    aspectClass="aspect-[4/3]"
                  />
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs text-neutral-500">
                      <span className="font-semibold text-[#A6761E]">{post.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatRelativeDate(post.publishedAt)}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono">{post.readTime}</span>
                    </p>
                    <h2 className="mt-2 font-display text-lg font-bold text-neutral-950 group-hover:text-[#A6761E] transition-colors headline-balance">
                      {post.title}
                    </h2>
                    <p className="mt-2 text-sm text-neutral-600 line-clamp-3">{post.excerpt}</p>
                    <p className="mt-auto pt-4 text-xs font-medium text-neutral-500">By {post.author}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : section === 'lyrics' ? (
          /* ---------------- LYRICS PAGE ---------------- */
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#A6761E]">GNH Lyrics Vault</p>
                <h1 className="mt-1 font-display text-3xl font-extrabold text-neutral-950">
                  Verified Gospel Song Lyrics
                </h1>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  value={lyricsQuery}
                  onChange={(e) => setLyricsQuery(e.target.value)}
                  placeholder="Filter by song, artist, or line..."
                  className="w-full rounded-lg border border-neutral-300 pl-9 pr-3 py-2 text-sm focus:border-[#C9932B] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredLyrics.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => openLyricsDetail(entry)}
                  className="group rounded-xl border border-neutral-200 bg-white p-6 text-left hover:border-[#C9932B] transition-colors"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified Lyrics
                    </span>
                    <span className="font-mono tabular-nums">{entry.views.toLocaleString()} views</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-neutral-950 group-hover:text-[#A6761E] transition-colors">
                    {entry.songTitle}
                  </h2>
                  <p className="text-sm font-medium text-neutral-600">{entry.artist}</p>
                  <p className="mt-3 line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-neutral-500">
                    {entry.content}
                  </p>
                  <p className="mt-4 text-xs font-semibold text-[#A6761E]">Read Full Lyrics →</p>
                </button>
              ))}
            </div>
          </div>
        ) : section === 'charts' ? (
          /* ---------------- CHARTS PAGE ---------------- */
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-[#A6761E]">
                  GNH Power Ranking
                </p>
                <h1 className="mt-1 font-display text-3xl font-extrabold text-neutral-950">
                  Weekly Gospel Top 20 Charts
                </h1>
                <p className="mt-1 text-sm text-neutral-600">
                  Ranked by GNH stream volume, editorial airplay, and congregation requests.
                </p>
              </div>
              {portal.songs[0] && (
                <button
                  type="button"
                  onClick={() => handlePlaySong(portal.songs[0])}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B0B0C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800"
                >
                  <Play className="h-3.5 w-3.5 text-[#D9A441] fill-current" />
                  Play #1 Track
                </button>
              )}
            </div>

            <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="divide-y divide-neutral-200">
                {sortedCharts.map((row) => {
                  const linkedSong =
                    portal.songs.find((s) => s.id === row.songId) ||
                    ({
                      id: row.songId || row.id,
                      slug: row.id,
                      title: row.title,
                      artist: row.artist,
                      featuring: '',
                      producer: '',
                      genre: 'Worship',
                      album: 'Single',
                      duration: '4:00',
                      coverImage: row.coverImage,
                      audioUrl: row.audioUrl,
                      downloadable: false,
                      releaseDate: '2026-12-01',
                      description: '',
                      lyricsId: '',
                      plays: 0,
                      likes: 0,
                      featured: false,
                    } as SongTrack);
                  const playing = currentTrack?.id === linkedSong.id && isAudioPlaying;
                  return (
                    <div
                      key={row.id}
                      className="flex items-center justify-between gap-4 px-4 sm:px-6 py-4 hover:bg-neutral-50 transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <span className="font-mono text-2xl font-extrabold text-neutral-950 w-9 text-center tabular-nums">
                          {row.rank.toString().padStart(2, '0')}
                        </span>
                        <span className="w-10 text-center text-xs font-mono shrink-0">
                          {row.movement === 'up' && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                              <ArrowUp className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {row.movement === 'down' && (
                            <span className="inline-flex items-center gap-0.5 text-red-600 font-semibold">
                              <ArrowDown className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {row.movement === 'same' && (
                            <span className="inline-flex items-center text-neutral-400">
                              <Minus className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {row.movement === 'new' && (
                            <span className="font-bold text-[#A6761E]">NEW</span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePlaySong(linkedSong)}
                          className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-neutral-200 group"
                          aria-label={`Play ${row.title}`}
                        >
                          <MediaArtwork src={row.coverImage} alt={row.title} className="h-full w-full" />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
                            {playing ? (
                              <Pause className="h-5 w-5 text-white fill-current" />
                            ) : (
                              <Play className="h-5 w-5 text-white fill-current ml-0.5" />
                            )}
                          </span>
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => openSongDetail(linkedSong)}
                            className="truncate block text-left font-display text-base font-bold text-neutral-950 hover:text-[#A6761E]"
                          >
                            {row.title}
                          </button>
                          <p className="truncate text-xs text-neutral-600">{row.artist}</p>
                        </div>
                      </div>

                      <div className="hidden sm:flex items-center gap-8 text-xs text-neutral-500 font-mono tabular-nums shrink-0">
                        <div className="text-right">
                          <p className="text-[10px] uppercase text-neutral-400">Peak</p>
                          <p className="font-semibold text-neutral-800">#{row.peakRank}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] uppercase text-neutral-400">Weeks</p>
                          <p className="font-semibold text-neutral-800">{row.weeksOnChart}</p>
                        </div>
                        <div className="text-right w-16">
                          <p className="text-[10px] uppercase text-neutral-400">Streams</p>
                          <p className="font-semibold text-neutral-950">{row.streamsLabel}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : section === 'artists' ? (
          /* ---------------- ARTISTS A-Z PAGE ---------------- */
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="border-b border-neutral-200 pb-5">
              <p className="text-xs font-mono uppercase tracking-wider text-[#A6761E]">Gospel Directory</p>
              <h1 className="mt-1 font-display text-3xl font-extrabold text-neutral-950">Artists A–Z</h1>
            </div>

            <div className="mt-5 flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setArtistLetter('All')}
                className={`rounded px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  artistLetter === 'All' ? 'bg-[#0B0B0C] text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                All
              </button>
              {ALPHABET.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setArtistLetter(letter)}
                  className={`rounded px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    artistLetter === letter
                      ? 'bg-[#D9A441] text-[#0B0B0C]'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {letter}
                </button>
              ))}
            </div>

            {filteredArtists.length === 0 ? (
              <p className="mt-8 text-sm text-neutral-500">No gospel artists listed under "{artistLetter}" yet.</p>
            ) : (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredArtists.map((artist) => (
                  <button
                    key={artist.id}
                    type="button"
                    onClick={() => openArtistDetail(artist)}
                    className="group flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-4 text-left hover:border-[#C9932B] transition-colors"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-neutral-200">
                      <MediaArtwork
                        src={artist.imageUrl}
                        alt={artist.name}
                        title={artist.name}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="truncate font-display text-lg font-bold text-neutral-950 group-hover:text-[#A6761E]">
                          {artist.name}
                        </h2>
                        {artist.verified && <CheckCircle2 className="h-4 w-4 text-[#A6761E] shrink-0" />}
                      </div>
                      <p className="text-xs text-neutral-500">{artist.location || 'Global Ministry'}</p>
                      <p className="mt-1 text-xs font-medium text-neutral-700">
                        {artist.genres.join(' · ')}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-neutral-400 tabular-nums">
                        {artist.monthlyListeners} listeners
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : section === 'submit' ? (
          /* ---------------- SUBMIT MUSIC / NEWS PAGE ---------------- */
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
            <p className="text-xs font-mono uppercase tracking-wider text-[#A6761E]">GNH Editorial Intake</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-neutral-950">
              Submit Gospel Music, Videos & Ministry News
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              Send your latest gospel release, official music video, or church event press release directly to our editorial desk. Approved submissions go live across Gospel News House.
            </p>

            {subSent && (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                Thank you! Your submission has been delivered to the Admin Studio Submissions Inbox.
              </div>
            )}
            {subError && (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
                {subError}
              </div>
            )}

            <form onSubmit={handleSubmissionForm} className="mt-6 rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {(['song', 'video', 'news'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSubType(t)}
                    className={`rounded-lg py-2.5 text-xs font-bold capitalize transition-colors ${
                      subType === t
                        ? 'bg-[#0B0B0C] text-[#D9A441]'
                        : 'border border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {t === 'song' ? 'Gospel Song' : t === 'video' ? 'Music Video' : 'News / Press'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Artist / Ministry Name</label>
                  <input
                    type="text"
                    required
                    value={subArtist}
                    onChange={(e) => setSubArtist(e.target.value)}
                    placeholder="e.g. Abigail Mensah"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Contact Email</label>
                  <input
                    type="email"
                    required
                    value={subEmail}
                    onChange={(e) => setSubEmail(e.target.value)}
                    placeholder="you@ministry.org"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Track / Story Title</label>
                  <input
                    type="text"
                    required
                    value={subTitle}
                    onChange={(e) => setSubTitle(e.target.value)}
                    placeholder="Title of release or headline"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Genre / Category</label>
                  <input
                    type="text"
                    value={subGenre}
                    onChange={(e) => setSubGenre(e.target.value)}
                    placeholder="Afrogospel, Worship, Events..."
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#C9932B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Stream / Video Link (Optional)
                </label>
                <input
                  type="url"
                  value={subMediaUrl}
                  onChange={(e) => setSubMediaUrl(e.target.value)}
                  placeholder="https://youtube.com/... or audio link"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#C9932B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Story Pitch, Lyrics, or Ministry Notes
                </label>
                <textarea
                  rows={4}
                  value={subNotes}
                  onChange={(e) => setSubNotes(e.target.value)}
                  placeholder="Tell our editorial team about the message behind your release..."
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#C9932B] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="rounded-lg bg-[#0B0B0C] px-6 py-3 text-xs font-bold text-white hover:bg-neutral-800 transition-colors"
              >
                Send Submission to Editorial Desk
              </button>
            </form>
          </div>
        ) : (
          /* ---------------- HOME PORTAL VIEW (NOTJUSTOK CLONE) ---------------- */
          <div className="space-y-12 pb-16">
            {/* HERO EDITORIAL SPOTLIGHT GRID */}
            <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Lead Story (8 cols) */}
                {leadPost && (
                  <button
                    type="button"
                    onClick={() => openPost(leadPost)}
                    className="group relative lg:col-span-8 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950 text-left min-h-[340px] sm:min-h-[430px]"
                  >
                    <MediaArtwork
                      src={leadPost.coverImage}
                      alt={leadPost.title}
                      title={leadPost.title}
                      aspectClass="h-full w-full"
                      className="absolute inset-0"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                    <div className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-8">
                      <p className="text-xs font-medium text-[#D9A441]">
                        {leadPost.category} · {formatRelativeDate(leadPost.publishedAt)} · {leadPost.readTime}
                      </p>
                      <h1 className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight headline-balance group-hover:text-[#E5B85C] transition-colors">
                        {leadPost.title}
                      </h1>
                      <p className="mt-2.5 max-w-2xl text-sm text-neutral-200 line-clamp-2">
                        {leadPost.excerpt}
                      </p>
                      <p className="mt-3 text-xs text-neutral-300">By {leadPost.author}</p>
                    </div>
                  </button>
                )}

                {/* Trending Stack (4 cols) */}
                <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-neutral-200 bg-[#FAFAFA] p-5">
                  <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                    <h2 className="font-display text-base font-extrabold text-neutral-950">Trending Now</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection('news')}
                      className="text-xs font-semibold text-[#A6761E] hover:underline"
                    >
                      All News
                    </button>
                  </div>

                  <div className="mt-3 flex-1 divide-y divide-neutral-200">
                    {trendingPosts.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openPost(item)}
                        className="group flex w-full items-start gap-3 py-3 text-left first:pt-1 last:pb-1"
                      >
                        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-neutral-200">
                          <MediaArtwork
                            src={item.coverImage}
                            alt={item.title}
                            title={item.title}
                            aspectClass="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-neutral-500">
                            <span className="text-[#A6761E] font-semibold">{item.category}</span> · {formatRelativeDate(item.publishedAt)}
                          </p>
                          <h3 className="mt-0.5 font-display text-sm font-bold text-neutral-950 leading-snug line-clamp-2 group-hover:text-[#A6761E] transition-colors">
                            {item.title}
                          </h3>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* MAIN 70/30 PORTAL LAYOUT */}
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* LEFT MAIN FEED (8 cols) */}
                <div className="lg:col-span-8 space-y-12">
                  {/* SECTION 1: LATEST GOSPEL SONGS */}
                  <section>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
                      <div className="flex items-center gap-2">
                        <Music className="h-5 w-5 text-[#A6761E]" />
                        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
                          Latest Gospel Songs
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateSection('songs')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#A6761E] hover:underline"
                      >
                        Browse All Songs <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {SONG_GENRES.slice(0, 5).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setSongGenreFilter(g)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            songGenreFilter === g
                              ? 'bg-[#0B0B0C] text-white'
                              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                      {filteredSongs.slice(0, 6).map((song) => {
                        const playing = currentTrack?.id === song.id && isAudioPlaying;
                        return (
                          <div
                            key={song.id}
                            className="group overflow-hidden rounded-xl border border-neutral-200 bg-white hover:shadow-sm transition-shadow"
                          >
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => openSongDetail(song)}
                                className="block w-full text-left"
                              >
                                <MediaArtwork
                                  src={song.coverImage}
                                  alt={song.title}
                                  title={song.title}
                                  subtitle={song.artist}
                                  aspectClass="aspect-square"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePlaySong(song)}
                                aria-label={playing ? `Pause ${song.title}` : `Play ${song.title}`}
                                className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B0B0C]/90 text-[#D9A441] shadow-md hover:bg-[#D9A441] hover:text-[#0B0B0C] transition-colors"
                              >
                                {playing ? (
                                  <Pause className="h-4 w-4 fill-current" />
                                ) : (
                                  <Play className="h-4 w-4 fill-current ml-0.5" />
                                )}
                              </button>
                            </div>
                            <div className="p-3.5">
                              <p className="text-[11px] text-neutral-500">
                                <span className="font-semibold text-[#A6761E]">{song.genre}</span> ·{' '}
                                <span className="font-mono tabular-nums">{song.duration}</span>
                              </p>
                              <button
                                type="button"
                                onClick={() => openSongDetail(song)}
                                className="mt-1 block w-full truncate text-left font-display text-base font-bold text-neutral-950 hover:text-[#A6761E]"
                              >
                                {song.title}
                              </button>
                              <p className="truncate text-xs text-neutral-600">
                                {song.artist}
                                {song.featuring ? ` ft. ${song.featuring}` : ''}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* SECTION 2: GNH TV VIDEOS DARK THEATER BAND */}
                  <section className="rounded-2xl bg-[#0B0B0C] p-6 sm:p-7 text-white">
                    <div className="flex items-center justify-between border-b border-neutral-800 pb-3.5">
                      <div className="flex items-center gap-2">
                        <Film className="h-5 w-5 text-[#D9A441]" />
                        <h2 className="font-display text-xl font-extrabold text-white">
                          GNH TV — Gospel Videos
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateSection('videos')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#D9A441] hover:underline"
                      >
                        Watch All <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                      {portal.videos.slice(0, 4).map((vid) => (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={() => handleOpenVideo(vid)}
                          className="group overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 text-left hover:border-[#D9A441]/50 transition-colors"
                        >
                          <div className="relative">
                            <MediaArtwork
                              src={vid.thumbnail}
                              alt={vid.title}
                              title={vid.title}
                              aspectClass="aspect-video"
                            />
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#D9A441] text-[#0B0B0C] shadow-lg transition-transform group-hover:scale-105">
                                <Play className="h-5 w-5 fill-current ml-0.5" />
                              </span>
                            </div>
                            <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] text-white tabular-nums">
                              {vid.duration}
                            </span>
                          </div>
                          <div className="p-3.5">
                            <p className="text-[11px] text-[#D9A441] font-medium">
                              {vid.category} · {vid.views.toLocaleString()} views
                            </p>
                            <h3 className="mt-1 font-display text-sm font-bold text-white line-clamp-2 group-hover:text-[#D9A441] transition-colors">
                              {vid.title}
                            </h3>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* SECTION 3: LATEST GOSPEL NEWS & FEATURES */}
                  <section>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
                        Latest News, Reviews & Ministry
                      </h2>
                      <button
                        type="button"
                        onClick={() => navigateSection('news')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#A6761E] hover:underline"
                      >
                        Newsroom <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {NEWS_CATEGORIES.slice(0, 6).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setNewsFilter(cat)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            newsFilter === cat
                              ? 'bg-[#0B0B0C] text-white'
                              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="mt-5 divide-y divide-neutral-200">
                      {filteredPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => openPost(post)}
                          className="group flex w-full flex-col sm:flex-row items-start gap-4 py-5 text-left first:pt-2"
                        >
                          <div className="w-full sm:w-52 shrink-0 overflow-hidden rounded-xl border border-neutral-200">
                            <MediaArtwork
                              src={post.coverImage}
                              alt={post.title}
                              title={post.title}
                              subtitle={post.category}
                              aspectClass="aspect-[4/3]"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-neutral-500">
                              <span className="font-semibold text-[#A6761E]">{post.category}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{formatRelativeDate(post.publishedAt)}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono">{post.readTime}</span>
                            </p>
                            <h3 className="mt-1.5 font-display text-lg font-bold text-neutral-950 group-hover:text-[#A6761E] transition-colors headline-balance">
                              {post.title}
                            </h3>
                            <p className="mt-1.5 text-sm text-neutral-600 line-clamp-2">{post.excerpt}</p>
                            <div className="mt-3 flex items-center gap-4 text-xs text-neutral-400">
                              <span>By {post.author}</span>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Heart className="h-3.5 w-3.5" /> {post.likes}
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* SECTION 4: VERIFIED LYRICS SPOTLIGHT */}
                  <section>
                    <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-[#A6761E]" />
                        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-neutral-950">
                          Verified Song Lyrics
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateSection('lyrics')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#A6761E] hover:underline"
                      >
                        All Lyrics <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {portal.lyrics.slice(0, 4).map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => openLyricsDetail(entry)}
                          className="group rounded-xl border border-neutral-200 bg-[#FAFAFA] p-4 text-left hover:border-[#C9932B] transition-colors"
                        >
                          <p className="text-[11px] font-semibold text-emerald-700">Verified Lyrics · {entry.album}</p>
                          <h3 className="mt-1 font-display text-base font-bold text-neutral-950 group-hover:text-[#A6761E]">
                            {entry.songTitle}
                          </h3>
                          <p className="text-xs text-neutral-600">{entry.artist}</p>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>

                {/* RIGHT STICKY SIDEBAR (4 cols) */}
                <aside className="lg:col-span-4 space-y-8">
                  {/* GNH TOP 10 GOSPEL CHARTS */}
                  <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                    <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-[#A6761E]" />
                        <h2 className="font-display text-base font-extrabold text-neutral-950">
                          GNH Top 10 Gospel Charts
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateSection('charts')}
                        className="text-xs font-semibold text-[#A6761E] hover:underline"
                      >
                        Top 20
                      </button>
                    </div>

                    <div className="mt-2 divide-y divide-neutral-100">
                      {sortedCharts.slice(0, 10).map((item) => {
                        const song =
                          portal.songs.find((s) => s.id === item.songId) ||
                          ({
                            id: item.songId || item.id,
                            slug: item.id,
                            title: item.title,
                            artist: item.artist,
                            featuring: '',
                            producer: '',
                            genre: 'Worship',
                            album: 'Single',
                            duration: '4:00',
                            coverImage: item.coverImage,
                            audioUrl: item.audioUrl,
                            downloadable: false,
                            releaseDate: '2026-12-01',
                            description: '',
                            lyricsId: '',
                            plays: 0,
                            likes: 0,
                            featured: false,
                          } as SongTrack);
                        const playing = currentTrack?.id === song.id && isAudioPlaying;
                        return (
                          <div key={item.id} className="flex items-center gap-3 py-2.5">
                            <span className="font-mono text-sm font-bold text-neutral-950 w-5 tabular-nums">
                              {item.rank}
                            </span>
                            <button
                              type="button"
                              onClick={() => handlePlaySong(song)}
                              aria-label={`Play ${item.title}`}
                              className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-neutral-200 group"
                            >
                              <MediaArtwork src={item.coverImage} alt={item.title} className="h-full w-full" />
                              <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                                {playing ? (
                                  <Pause className="h-4 w-4 text-white fill-current" />
                                ) : (
                                  <Play className="h-4 w-4 text-white fill-current ml-0.5" />
                                )}
                              </span>
                            </button>
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => openSongDetail(song)}
                                className="block w-full truncate text-left font-display text-sm font-bold text-neutral-950 hover:text-[#A6761E]"
                              >
                                {item.title}
                              </button>
                              <p className="truncate text-xs text-neutral-500">{item.artist}</p>
                            </div>
                            <span className="font-mono text-[11px] text-neutral-400 tabular-nums shrink-0">
                              {item.streamsLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ARTISTS A-Z WIDGET */}
                  <div className="rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-extrabold text-neutral-950">Artists A–Z</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setArtistLetter('All');
                          navigateSection('artists');
                        }}
                        className="text-xs font-semibold text-[#A6761E] hover:underline"
                      >
                        Directory
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {ALPHABET.map((letter) => (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => {
                            setArtistLetter(letter);
                            navigateSection('artists');
                          }}
                          className="h-7 w-7 rounded border border-neutral-200 bg-white font-mono text-xs font-semibold text-neutral-700 hover:border-[#C9932B] hover:text-[#A6761E] transition-colors"
                        >
                          {letter}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SUBMIT YOUR MUSIC CTA */}
                  <div className="rounded-2xl bg-[#0B0B0C] p-6 text-white">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#D9A441]">
                      <Sparkles className="h-4 w-4" />
                      <span>Artists & Ministries</span>
                    </div>
                    <h2 className="mt-2 font-display text-xl font-bold text-white headline-balance">
                      Promote Your New Gospel Release on GNH
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-300">
                      {portal.settings.heroBannerNote}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateSection('submit')}
                      className="mt-4 w-full rounded-lg bg-[#D9A441] px-4 py-2.5 text-xs font-bold text-[#0B0B0C] hover:bg-[#E5B85C] transition-colors"
                    >
                      Submit Music or Press Release
                    </button>
                  </div>

                  {/* NEWSLETTER SIGNUP */}
                  <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                    <h2 className="font-display text-base font-extrabold text-neutral-950">
                      Weekly Gospel Dispatch
                    </h2>
                    <p className="mt-1 text-xs text-neutral-600">
                      Friday roundup of new worship releases, Top 20 chart moves, and ministry events.
                    </p>
                    <form onSubmit={handleNewsletterSubmit} className="mt-3 flex gap-2">
                      <input
                        type="email"
                        required
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:border-[#C9932B] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#0B0B0C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-neutral-800 whitespace-nowrap shrink-0"
                      >
                        Subscribe
                      </button>
                    </form>
                    {newsletterStatus && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">{newsletterStatus}</p>
                    )}
                  </div>
                </aside>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* OBSIDIAN FOOTER */}
      <footer className="mt-16 border-t border-neutral-800 bg-[#0B0B0C] text-neutral-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/IMG-20261206-WA0006_f8d20205.jpg"
                  alt="Gospel News House"
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div>
                  <p className="font-display text-lg font-bold text-white">{portal.settings.siteName}</p>
                  <p className="text-xs text-neutral-400">{portal.settings.tagline}</p>
                </div>
              </div>
              <p className="mt-4 text-xs text-neutral-400 leading-relaxed max-w-sm">
                Editorial desk: {portal.settings.contactEmail}
              </p>
            </div>

            <div className="md:col-span-3 space-y-2 text-xs">
              <p className="font-display text-sm font-bold text-white">Sections</p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {(['songs', 'videos', 'news', 'lyrics', 'charts', 'artists', 'submit', 'admin'] as NavSection[]).map(
                  (item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => navigateSection(item)}
                      className="text-left capitalize text-neutral-400 hover:text-[#D9A441] transition-colors"
                    >
                      {item === 'artists' ? 'Artists A–Z' : item === 'submit' ? 'Submit Music' : item}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="md:col-span-4 space-y-2 text-xs">
              <p className="font-display text-sm font-bold text-white">Trending Topics</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-neutral-400">
                {(['Afrogospel', 'Worship', 'Choir & Live', 'Hymns'] as SongGenre[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setSongGenreFilter(g);
                      navigateSection('songs');
                    }}
                    className="hover:text-[#D9A441] transition-colors"
                  >
                    {g}
                  </button>
                ))}
                {(['Reviews', 'Interviews', 'Events', 'Podcasts'] as NewsCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setNewsFilter(cat);
                      navigateSection('news');
                    }}
                    className="hover:text-[#D9A441] transition-colors"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-neutral-800 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-500">
            <p>© {new Date().getFullYear()} {portal.settings.siteName}. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => navigateSection('submit')} className="hover:text-neutral-300">
                Contact & Submissions
              </button>
              <button type="button" onClick={() => navigateSection('admin')} className="hover:text-[#D9A441]">
                Admin Studio
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* GLOBAL SEARCH MODAL */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-16 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Search Gospel News House"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-neutral-200 px-4 py-3.5">
              <Search className="h-5 w-5 text-neutral-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gospel songs, news, videos, lyrics, or artists..."
                className="flex-1 text-sm text-neutral-950 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              {!searchQuery.trim() ? (
                <p className="text-center py-6 text-sm text-neutral-500">
                  Start typing to search across all songs, videos, news stories, lyrics, and artists.
                </p>
              ) : (
                <>
                  {searchResults.songs.length > 0 && (
                    <div>
                      <p className="text-xs font-mono uppercase text-neutral-400 mb-2">Songs</p>
                      <div className="space-y-1">
                        {searchResults.songs.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              openSongDetail(s);
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-neutral-100"
                          >
                            <span className="text-sm font-semibold text-neutral-950">
                              {s.title} — <span className="font-normal text-neutral-600">{s.artist}</span>
                            </span>
                            <Disc3 className="h-4 w-4 text-[#A6761E]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.posts.length > 0 && (
                    <div>
                      <p className="text-xs font-mono uppercase text-neutral-400 mb-2">News & Features</p>
                      <div className="space-y-1">
                        {searchResults.posts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              openPost(p);
                            }}
                            className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-950 hover:bg-neutral-100"
                          >
                            {p.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.videos.length > 0 && (
                    <div>
                      <p className="text-xs font-mono uppercase text-neutral-400 mb-2">GNH TV Videos</p>
                      <div className="space-y-1">
                        {searchResults.videos.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              handleOpenVideo(v);
                            }}
                            className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-950 hover:bg-neutral-100"
                          >
                            {v.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.lyrics.length > 0 && (
                    <div>
                      <p className="text-xs font-mono uppercase text-neutral-400 mb-2">Lyrics</p>
                      <div className="space-y-1">
                        {searchResults.lyrics.map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              openLyricsDetail(l);
                            }}
                            className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-950 hover:bg-neutral-100"
                          >
                            {l.songTitle} — <span className="font-normal text-neutral-600">{l.artist}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.artists.length > 0 && (
                    <div>
                      <p className="text-xs font-mono uppercase text-neutral-400 mb-2">Artists</p>
                      <div className="space-y-1">
                        {searchResults.artists.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              openArtistDetail(a);
                            }}
                            className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-neutral-950 hover:bg-neutral-100"
                          >
                            {a.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.songs.length === 0 &&
                    searchResults.posts.length === 0 &&
                    searchResults.videos.length === 0 &&
                    searchResults.lyrics.length === 0 &&
                    searchResults.artists.length === 0 && (
                      <p className="py-6 text-center text-sm text-neutral-500">
                        No matches found for "{searchQuery}".
                      </p>
                    )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIDEO THEATER MODAL */}
      <VideoTheaterModal video={activeVideo} onClose={() => setActiveVideo(null)} />

      {/* PERSISTENT AUDIO PLAYER */}
      <AudioPlayerBar
        track={currentTrack}
        isPlaying={isAudioPlaying}
        onTogglePlay={() => setIsAudioPlaying((p) => !p)}
        onPrev={playPrevTrack}
        onNext={playNextTrack}
        onClose={() => {
          setIsAudioPlaying(false);
          setCurrentTrack(null);
        }}
        onOpenLyrics={(song) => {
          const entry = portal.lyrics.find((l) => l.id === song.lyricsId || l.songId === song.id);
          if (entry) openLyricsDetail(entry);
          else openSongDetail(song);
        }}
        onOpenSong={openSongDetail}
      />
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Heart,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import type {
  ArtistProfile,
  LyricsEntry,
  NewsPost,
  SongTrack,
  VideoItem,
} from '../types.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

/* ---------------- ARTICLE DETAIL ---------------- */
interface ArticleDetailProps {
  post: NewsPost;
  relatedPosts: NewsPost[];
  onBack: () => void;
  onLike: (id: string) => Promise<void>;
  onAddComment: (postId: string, author: string, body: string) => Promise<void>;
  onSelectPost: (post: NewsPost) => void;
}

export function ArticleDetail({
  post,
  relatedPosts,
  onBack,
  onLike,
  onAddComment,
  onSelectPost,
}: ArticleDetailProps) {
  const [author, setAuthor] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !body.trim()) return;
    setSubmitting(true);
    try {
      await onAddComment(post.id, author.trim(), body.trim());
      setAuthor('');
      setBody('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Newsroom
      </button>

      <article className="mt-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
          <span className="font-semibold text-[#A6761E]">{post.category}</span>
          <span aria-hidden="true">·</span>
          <span>By {post.author}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDate(post.publishedAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{post.readTime}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{post.views.toLocaleString()} reads</span>
        </div>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-neutral-950 leading-[1.12] headline-balance">
          {post.title}
        </h1>

        <p className="mt-4 text-lg text-neutral-600 leading-relaxed max-w-3xl">
          {post.excerpt}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-neutral-200 py-3">
          <button
            type="button"
            onClick={() => onLike(post.id)}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-[#C9932B] hover:text-[#9A6E18] transition-colors"
          >
            <Heart className="h-4 w-4 text-[#B91C1C]" />
            Amen / Like
            <span className="font-mono tabular-nums text-neutral-500">({post.likes})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-neutral-400 transition-colors"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Share2 className="h-4 w-4" />}
            {copied ? 'Link Copied' : 'Share Story'}
          </button>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-neutral-200">
          <MediaArtwork
            src={post.coverImage}
            alt={post.title}
            title={post.title}
            subtitle={post.category}
            aspectClass="aspect-[16/9]"
          />
        </div>

        <div className="mt-8 max-w-prose space-y-5 text-[16px] leading-[1.78] text-neutral-800">
          {post.content.split(/\n\s*\n/).map((para, index) => (
            <p
              key={index}
              className={
                index === 0
                  ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-none first-letter:text-neutral-950'
                  : undefined
              }
            >
              {para}
            </p>
          ))}
        </div>
      </article>

      {/* Comments Section */}
      <section className="mt-14 border-t border-neutral-200 pt-8 max-w-2xl">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[#A6761E]" />
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Reader Reflections ({post.comments.length})
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Your name"
              className="rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-[#C9932B] focus:outline-none"
            />
          </div>
          <textarea
            required
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share an encouraging word or reflection on this story..."
            className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-[#C9932B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </form>

        <div className="mt-6 divide-y divide-neutral-200">
          {post.comments.length === 0 ? (
            <p className="py-4 text-sm text-neutral-500">
              No comments yet. Be the first to share a note.
            </p>
          ) : (
            post.comments.map((comment) => (
              <div key={comment.id} className="py-4">
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span className="font-semibold text-neutral-900">{comment.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDate(comment.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-sm text-neutral-700 leading-relaxed">{comment.body}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Stories */}
      {relatedPosts.length > 0 && (
        <section className="mt-14 border-t border-neutral-200 pt-8">
          <h2 className="font-display text-xl font-bold text-neutral-950">More from Gospel News House</h2>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedPosts.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPost(item)}
                className="group text-left"
              >
                <div className="overflow-hidden rounded-lg border border-neutral-200">
                  <MediaArtwork
                    src={item.coverImage}
                    alt={item.title}
                    title={item.title}
                    subtitle={item.category}
                    aspectClass="aspect-[4/3]"
                  />
                </div>
                <p className="mt-2.5 text-xs text-neutral-500">
                  {item.category} · {item.readTime}
                </p>
                <h3 className="mt-1 font-display text-base font-bold text-neutral-950 group-hover:text-[#A6761E] transition-colors line-clamp-2 headline-balance">
                  {item.title}
                </h3>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ---------------- SONG DETAIL ---------------- */
interface SongDetailProps {
  song: SongTrack;
  lyrics?: LyricsEntry;
  isCurrentPlaying: boolean;
  onBack: () => void;
  onPlay: (song: SongTrack) => void;
  onLike: (id: string) => Promise<void>;
  onOpenLyrics: (entry: LyricsEntry) => void;
}

export function SongDetail({
  song,
  lyrics,
  isCurrentPlaying,
  onBack,
  onPlay,
  onLike,
  onOpenLyrics,
}: SongDetailProps) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Songs
      </button>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-5 overflow-hidden rounded-xl border border-neutral-200 shadow-sm">
          <MediaArtwork
            src={song.coverImage}
            alt={song.title}
            title={song.title}
            subtitle={song.artist}
            aspectClass="aspect-square"
          />
        </div>

        <div className="md:col-span-7">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            <span className="font-semibold text-[#A6761E]">{song.genre}</span>
            <span aria-hidden="true">·</span>
            <span>{song.album}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{song.duration}</span>
            <span aria-hidden="true">·</span>
            <span>Released {song.releaseDate}</span>
          </div>

          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-neutral-950 headline-balance">
            {song.title}
          </h1>
          <p className="mt-1.5 text-lg font-medium text-neutral-700">
            {song.artist}
            {song.featuring ? ` ft. ${song.featuring}` : ''}
          </p>

          {song.producer && (
            <p className="mt-1 text-xs text-neutral-500">Produced by {song.producer}</p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onPlay(song)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B0B0C] px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors"
            >
              {isCurrentPlaying ? (
                <>
                  <Pause className="h-4 w-4 text-[#D9A441] fill-current" />
                  Pause Audio
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 text-[#D9A441] fill-current" />
                  Stream Song
                </>
              )}
            </button>

            {song.downloadable && song.audioUrl && (
              <a
                href={song.audioUrl}
                download
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-900 hover:border-neutral-500 transition-colors"
              >
                <Download className="h-4 w-4" />
                Download MP3
              </a>
            )}

            <button
              type="button"
              onClick={() => onLike(song.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm font-medium text-neutral-800 hover:border-[#C9932B] transition-colors"
            >
              <Heart className="h-4 w-4 text-[#B91C1C]" />
              <span className="font-mono tabular-nums">{song.likes.toLocaleString()}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm font-medium text-neutral-800 hover:border-neutral-400 transition-colors"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Share2 className="h-4 w-4" />}
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 border-y border-neutral-200 py-4 text-center sm:text-left">
            <div>
              <p className="text-xs text-neutral-500">Total Streams</p>
              <p className="mt-0.5 font-mono text-lg font-semibold text-neutral-950 tabular-nums">
                {song.plays.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Duration</p>
              <p className="mt-0.5 font-mono text-lg font-semibold text-neutral-950 tabular-nums">
                {song.duration}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Release</p>
              <p className="mt-0.5 font-mono text-lg font-semibold text-neutral-950 tabular-nums">
                {song.releaseDate}
              </p>
            </div>
          </div>

          {song.description && (
            <p className="mt-6 text-sm leading-relaxed text-neutral-700">{song.description}</p>
          )}

          {lyrics && (
            <div className="mt-8 rounded-xl border border-neutral-200 bg-neutral-50 p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#A6761E]" />
                  <h2 className="font-display text-lg font-bold text-neutral-950">Official Lyrics</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLyrics(lyrics)}
                  className="text-xs font-semibold text-[#A6761E] hover:underline"
                >
                  Open Full Lyrics Sheet
                </button>
              </div>
              <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-7 text-neutral-700">
                {lyrics.content}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- LYRICS DETAIL ---------------- */
interface LyricsDetailProps {
  entry: LyricsEntry;
  linkedSong?: SongTrack;
  onBack: () => void;
  onPlaySong: (song: SongTrack) => void;
}

export function LyricsDetail({ entry, linkedSong, onBack, onPlaySong }: LyricsDetailProps) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Lyrics Directory
      </button>

      <div className="mt-6 border-b border-neutral-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
          {entry.verified && (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified Lyrics
            </span>
          )}
          <span aria-hidden="true">·</span>
          <span>{entry.album || 'Single'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{entry.releaseYear}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{entry.views.toLocaleString()} views</span>
        </div>

        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-neutral-950 headline-balance">
          {entry.songTitle}
        </h1>
        <p className="mt-1 text-base font-medium text-neutral-700">{entry.artist}</p>
        {entry.producer && (
          <p className="mt-1 text-xs text-neutral-500">Produced by {entry.producer}</p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {linkedSong && (
            <button
              type="button"
              onClick={() => onPlaySong(linkedSong)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B0B0C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
            >
              <Play className="h-3.5 w-3.5 text-[#D9A441] fill-current" />
              Listen to Song
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(`${entry.songTitle} — ${entry.artist}\n\n${entry.content}`).catch(() => undefined);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 hover:border-neutral-500 transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Lyrics Copied' : 'Copy Lyrics'}
          </button>
        </div>
      </div>

      <div className="mt-8 max-w-2xl rounded-xl border border-neutral-200 bg-[#FAFAFA] p-6 sm:p-8">
        <pre className="whitespace-pre-wrap font-sans text-base leading-8 text-neutral-800">
          {entry.content}
        </pre>
      </div>
    </div>
  );
}

/* ---------------- ARTIST DETAIL ---------------- */
interface ArtistDetailProps {
  artist: ArtistProfile;
  songs: SongTrack[];
  videos: VideoItem[];
  posts: NewsPost[];
  onBack: () => void;
  onPlaySong: (song: SongTrack) => void;
  onOpenSong: (song: SongTrack) => void;
  onOpenVideo: (video: VideoItem) => void;
  onOpenPost: (post: NewsPost) => void;
}

export function ArtistDetail({
  artist,
  songs,
  videos,
  posts,
  onBack,
  onPlaySong,
  onOpenSong,
  onOpenVideo,
  onOpenPost,
}: ArtistDetailProps) {
  const artistSongs = songs.filter((s) =>
    s.artist.toLowerCase().includes(artist.name.toLowerCase()) ||
    s.featuring.toLowerCase().includes(artist.name.toLowerCase()),
  );
  const artistVideos = videos.filter((v) =>
    v.artist.toLowerCase().includes(artist.name.toLowerCase()),
  );
  const artistPosts = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(artist.name.toLowerCase()) ||
      p.content.toLowerCase().includes(artist.name.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Artists A–Z
      </button>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center rounded-xl border border-neutral-200 bg-neutral-50 p-6 sm:p-8">
        <div className="md:col-span-4 overflow-hidden rounded-xl border border-neutral-200">
          <MediaArtwork
            src={artist.imageUrl}
            alt={artist.name}
            title={artist.name}
            subtitle={artist.location}
            aspectClass="aspect-square"
          />
        </div>
        <div className="md:col-span-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            {artist.verified && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#A6761E]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified Gospel Minister
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {artist.location || 'Global Ministry'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{artist.monthlyListeners} monthly listeners</span>
          </div>

          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-neutral-950">
            {artist.name}
          </h1>
          <p className="mt-2 text-xs font-medium text-neutral-600">
            {artist.genres.join(' · ')}
          </p>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-neutral-700 max-w-2xl">
            {artist.bio}
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            {artist.socials.instagram && (
              <a
                href={artist.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-neutral-500"
              >
                Instagram <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {artist.socials.youtube && (
              <a
                href={artist.socials.youtube}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-neutral-500"
              >
                YouTube <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {artist.socials.spotify && (
              <a
                href={artist.socials.spotify}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-neutral-500"
              >
                Spotify <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Songs by Artist */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-neutral-950">
          Songs & Releases ({artistSongs.length})
        </h2>
        {artistSongs.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">No singles indexed for this artist yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {artistSongs.map((song) => (
              <div
                key={song.id}
                className="group flex items-center gap-3.5 rounded-xl border border-neutral-200 bg-white p-3 hover:border-neutral-400 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onPlaySong(song)}
                  className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg"
                  aria-label={`Play ${song.title}`}
                >
                  <MediaArtwork src={song.coverImage} alt={song.title} title={song.title} className="h-full w-full" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="h-5 w-5 text-white fill-current" />
                  </span>
                </button>
                <button type="button" onClick={() => onOpenSong(song)} className="min-w-0 flex-1 text-left">
                  <p className="truncate font-display text-sm font-bold text-neutral-950">{song.title}</p>
                  <p className="mt-0.5 truncate text-xs text-neutral-500">
                    {song.genre} · {song.duration}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-neutral-400 tabular-nums">
                    {song.plays.toLocaleString()} plays
                  </p>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Videos & News */}
      {(artistVideos.length > 0 || artistPosts.length > 0) && (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {artistVideos.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-neutral-950">GNH TV Appearances</h2>
              <div className="mt-4 space-y-3">
                {artistVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => onOpenVideo(vid)}
                    className="group flex w-full items-center gap-4 rounded-xl border border-neutral-200 p-3 text-left hover:border-neutral-400 transition-colors"
                  >
                    <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg">
                      <MediaArtwork src={vid.thumbnail} alt={vid.title} aspectClass="h-full w-full" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#A6761E] font-medium">{vid.category} · {vid.duration}</p>
                      <p className="mt-0.5 font-display text-sm font-bold text-neutral-950 line-clamp-2">{vid.title}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {artistPosts.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-neutral-950">In the News</h2>
              <div className="mt-4 space-y-3">
                {artistPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="block w-full rounded-xl border border-neutral-200 p-4 text-left hover:border-neutral-400 transition-colors"
                  >
                    <p className="text-xs text-neutral-500">{post.category} · {formatDate(post.publishedAt)}</p>
                    <p className="mt-1 font-display text-sm font-bold text-neutral-950">{post.title}</p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

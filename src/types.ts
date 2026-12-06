export type NavSection =
  | 'home'
  | 'songs'
  | 'videos'
  | 'news'
  | 'lyrics'
  | 'charts'
  | 'artists'
  | 'submit'
  | 'admin';

export type NewsCategory =
  | 'News'
  | 'Reviews'
  | 'Interviews'
  | 'Events'
  | 'Ministry'
  | 'Lists'
  | 'Podcasts';

export type SongGenre =
  | 'Afrogospel'
  | 'Worship'
  | 'Praise'
  | 'Choir & Live'
  | 'Contemporary'
  | 'Hymns';

export type VideoCategory =
  | 'Official Video'
  | 'Live Ministration'
  | 'Interview'
  | 'Lyric Video'
  | 'Sermon & Podcast';

export interface CommentItem {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface NewsPost {
  id: string;
  slug: string;
  title: string;
  category: NewsCategory;
  excerpt: string;
  content: string;
  coverImage: string;
  author: string;
  publishedAt: string;
  readTime: string;
  featuredHero: boolean;
  trending: boolean;
  breaking: boolean;
  likes: number;
  views: number;
  comments: CommentItem[];
}

export interface SongTrack {
  id: string;
  slug: string;
  title: string;
  artist: string;
  featuring: string;
  producer: string;
  genre: SongGenre;
  album: string;
  duration: string;
  coverImage: string;
  audioUrl: string;
  downloadable: boolean;
  releaseDate: string;
  description: string;
  lyricsId: string;
  plays: number;
  likes: number;
  featured: boolean;
}

export interface VideoItem {
  id: string;
  slug: string;
  title: string;
  artist: string;
  category: VideoCategory;
  thumbnail: string;
  videoUrl: string;
  duration: string;
  publishedAt: string;
  description: string;
  views: number;
  featured: boolean;
}

export interface LyricsEntry {
  id: string;
  slug: string;
  songTitle: string;
  artist: string;
  album: string;
  producer: string;
  releaseYear: string;
  songId: string;
  content: string;
  views: number;
  verified: boolean;
}

export interface ChartEntry {
  id: string;
  rank: number;
  previousRank: number | null;
  movement: 'up' | 'down' | 'same' | 'new';
  weeksOnChart: number;
  peakRank: number;
  songId: string;
  title: string;
  artist: string;
  coverImage: string;
  streamsLabel: string;
  audioUrl: string;
}

export interface ArtistProfile {
  id: string;
  slug: string;
  name: string;
  letter: string;
  location: string;
  genres: string[];
  bio: string;
  imageUrl: string;
  verified: boolean;
  monthlyListeners: string;
  socials: {
    instagram?: string;
    youtube?: string;
    spotify?: string;
  };
}

export interface SubmissionItem {
  id: string;
  type: 'song' | 'video' | 'news';
  artistName: string;
  email: string;
  title: string;
  genreOrCategory: string;
  mediaUrl: string;
  coverUrl: string;
  notes: string;
  status: 'pending' | 'approved' | 'archived';
  submittedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  breakingEnabled: boolean;
  contactEmail: string;
  socialInstagram: string;
  socialYoutube: string;
  socialX: string;
  heroBannerNote: string;
}

export interface PortalPayload {
  posts: NewsPost[];
  songs: SongTrack[];
  videos: VideoItem[];
  lyrics: LyricsEntry[];
  charts: ChartEntry[];
  artists: ArtistProfile[];
  settings: SiteSettings;
}

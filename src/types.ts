export type ArticleStatus = 'published' | 'draft' | 'scheduled';

export type ArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'quote'; text: string; attribution?: string }
  | { type: 'bullet_list'; items: string[] }
  | { type: 'image'; url: string; caption: string }
  | { type: 'youtube'; url: string; caption?: string };

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  categorySlug: string;
  categoryName: string;
  authorName: string;
  authorRole: string;
  authorBio: string;
  publishedAt: string;
  updatedAt?: string;
  readTimeMinutes: number;
  featuredImage: string;
  featuredImageCaption: string;
  tags: string[];
  blocks: ArticleBlock[];
  status: ArticleStatus;
  scheduledAt?: string;
  isBreaking: boolean;
  isFeaturedLead: boolean;
  isFeaturedSecondary: boolean;
  isTopStory: boolean;
  relatedArtistSlugs?: string[];
  sampleReadScore: number;
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  showInHeader?: boolean;
  isActive?: boolean;
}

export type ReleaseType =
  | 'Single'
  | 'Album'
  | 'EP'
  | 'Music Video'
  | 'Collaboration'
  | 'Music Review';

export interface MusicRelease {
  id: string;
  slug: string;
  title: string;
  artistName: string;
  artistSlug?: string;
  releaseType: ReleaseType;
  releaseDate: string;
  coverImage: string;
  bannerImage?: string;
  genre: string;
  country: string;
  label: string;
  summary: string;
  reviewVerdict?: string;
  streamingLinks: {
    spotify?: string;
    appleMusic?: string;
    youtube?: string;
    audiomack?: string;
    boomplay?: string;
  };
  featured: boolean;
}

export type ArtistRegion =
  | 'West Africa'
  | 'Southern Africa'
  | 'East Africa'
  | 'UK & Europe'
  | 'North America';

export interface ArtistProfile {
  id: string;
  slug: string;
  name: string;
  country: string;
  city: string;
  region: ArtistRegion;
  genres: string[];
  photo: string;
  shortBio: string;
  fullBio: string[];
  ministryOrLabel: string;
  socialLinks: {
    instagram?: string;
    youtube?: string;
    spotify?: string;
    x?: string;
    website?: string;
  };
  featuredSpotlight: boolean;
}

export interface GospelEvent {
  id: string;
  slug: string;
  title: string;
  category: 'Concert' | 'Worship Night' | 'Conference' | 'Festival';
  date: string;
  time: string;
  venue: string;
  city: string;
  country: string;
  posterImage: string;
  description: string;
  ticketUrl: string;
  featured: boolean;
}

export type VideoCategory =
  | 'Music Video'
  | 'Interview'
  | 'Live Performance'
  | 'Behind the Scenes'
  | 'Event Highlight';

export interface VideoEntry {
  id: string;
  slug: string;
  title: string;
  category: VideoCategory;
  artistOrSubject: string;
  publishedAt: string;
  duration: string;
  thumbnail: string;
  youtubeUrl: string;
  description: string;
  featured: boolean;
}

export type ChartCategoryKey =
  | 'trending_songs'
  | 'popular_artists'
  | 'most_read_articles'
  | 'recent_albums';

export interface ChartEntry {
  id: string;
  chartKey: ChartCategoryKey;
  rank: number;
  previousRank?: number;
  title: string;
  subtitle: string;
  meta: string;
  targetPath: string;
}

export type AdSlotLocation =
  | 'header'
  | 'home_editorial'
  | 'sidebar'
  | 'in_article'
  | 'footer';

export interface AdCampaign {
  id: string;
  name: string;
  advertiser: string;
  slot: AdSlotLocation;
  headline: string;
  copy: string;
  ctaLabel: string;
  targetUrl: string;
  imageUrl?: string;
  active: boolean;
}

export type SubmissionType =
  | 'News Tip'
  | 'Music Release'
  | 'Event Announcement'
  | 'Artist Information'
  | 'Press Release'
  | 'Interview Request';

export interface StorySubmission {
  id: string;
  submissionType: SubmissionType;
  title: string;
  contactName: string;
  contactEmail: string;
  organizationOrLabel: string;
  country: string;
  details: string;
  mediaUrl?: string;
  attachmentName?: string;
  status: 'Pending Review' | 'Under Consideration' | 'Archived';
  submittedAt: string;
}

export interface AdEnquiry {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  placementInterest: string;
  budgetRange: string;
  message: string;
  submittedAt: string;
  status: 'New' | 'Contacted';
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  subscribedAt: string;
  status: 'Active' | 'Unsubscribed';
}

export interface PublicationSettings {
  tagline: string;
  contactEmail: string;
  editorialEmail: string;
  advertisingEmail: string;
  instagramUrl: string;
  youtubeUrl: string;
  xUrl: string;
  facebookUrl: string;
}

export interface PublicationSnapshot {
  articles: Article[];
  categories: CategoryItem[];
  releases: MusicRelease[];
  artists: ArtistProfile[];
  events: GospelEvent[];
  videos: VideoEntry[];
  charts: ChartEntry[];
  ads: AdCampaign[];
  submissions: StorySubmission[];
  adEnquiries: AdEnquiry[];
  subscribers: NewsletterSubscriber[];
  settings: PublicationSettings;
}

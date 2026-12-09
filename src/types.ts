export type ArticleStatus = 'published' | 'draft' | 'scheduled' | 'archived';

export type ArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'subheading_h3'; text: string }
  | { type: 'quote'; text: string; attribution?: string }
  | { type: 'bullet_list'; items: string[] }
  | { type: 'ordered_list'; items: string[] }
  | { type: 'image'; url: string; caption: string }
  | { type: 'youtube'; url: string; caption?: string };

export interface AuthorSocialLinks {
  x?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  youtube?: string;
  website?: string;
}

export interface AuthorProfile {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string;
  country: string;
  photo?: string;
  profileId?: string;
  userId?: string;
  socialLinks?: AuthorSocialLinks;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ArticleAuthorOption = AuthorProfile;

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  contentHtml?: string;
  categoryId?: string;
  categorySlug: string;
  categoryName: string;
  authorId?: string;
  authorSlug?: string;
  authorUserId?: string;
  authorName: string;
  authorRole: string;
  authorBio: string;
  authorImage?: string;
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
  isTrending?: boolean;
  viewCount?: number;
  seoTitle?: string;
  seoDescription?: string;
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
  imageUrl?: string;
}

export type ReleaseType =
  | 'Single'
  | 'Album'
  | 'EP'
  | 'Music Video'
  | 'Collaboration'
  | 'Music Review';

export interface StreamingPlatformLink {
  label: string;
  url: string;
}

export type ReleaseStatus = 'draft' | 'published';

export interface MusicRelease {
  id: string;
  slug: string;
  title: string;
  artistId?: string;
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
    youtubeMusic?: string;
    youtube?: string;
    audiomack?: string;
    boomplay?: string;
    other?: StreamingPlatformLink[];
  };
  status?: ReleaseStatus;
  featured: boolean;
  publishedAt?: string;
  createdAt?: string;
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
  coverImage?: string;
  shortBio: string;
  fullBio: string[];
  ministryOrLabel: string;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    tiktok?: string;
    x?: string;
    spotify?: string;
    website?: string;
  };
  featuredSpotlight: boolean;
  verified?: boolean;
}

export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';

export interface GospelEvent {
  id: string;
  slug: string;
  title: string;
  category: 'Concert' | 'Worship Night' | 'Conference' | 'Festival';
  date: string;
  endDate?: string;
  time: string;
  venue: string;
  city: string;
  country: string;
  posterImage: string;
  description: string;
  ticketUrl: string;
  registrationUrl?: string;
  organizer?: string;
  admission?: string;
  status?: EventStatus;
  featured: boolean;
  publishedAt?: string;
  createdAt?: string;
}

export type VideoCategory =
  | 'Music Video'
  | 'Interview'
  | 'Live Performance'
  | 'Behind the Scenes'
  | 'Event Highlight'
  | (string & {});

export type VideoStatus = 'draft' | 'published';

export type VideoPlatform = 'youtube' | 'vimeo' | 'external';

export interface VideoEntry {
  id: string;
  slug: string;
  title: string;
  category: VideoCategory;
  categoryId?: string;
  categorySlug?: string;
  videoType?: string;
  platform?: VideoPlatform;
  artistId?: string;
  artistSlug?: string;
  artistOrSubject: string;
  publishedAt: string;
  duration: string;
  thumbnail: string;
  youtubeUrl: string;
  description: string;
  status?: VideoStatus;
  featured: boolean;
  createdAt?: string;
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
  advertiserEmail?: string;
  advertiserPhone?: string;
  slot: AdSlotLocation;
  headline: string;
  copy: string;
  ctaLabel: string;
  targetUrl: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  impressions?: number;
  clicks?: number;
  status?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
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
  status: 'Pending Review' | 'Under Consideration' | 'Approved' | 'Rejected' | 'Published';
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
  status: 'New' | 'Under Review' | 'Approved' | 'Declined';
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

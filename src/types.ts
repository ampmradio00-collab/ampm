export type Language = 'ta' | 'en' | 'si';

export type Category =
  | 'sri_lanka'
  | 'world'
  | 'politics'
  | 'business'
  | 'sports'
  | 'entertainment'
  | 'technology'
  | 'weather';

export type ArticleStatus = 'draft' | 'published';
export type MediaType = 'image' | 'video' | 'none';
export type FeedbackType = 'news_tip' | 'feedback' | 'correction' | 'contact';
export type FeedbackStatus = 'new' | 'reviewing' | 'resolved' | 'archived';

export interface OwnerUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isOwner: boolean;
  preferredLanguage: Language;
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: Category;
  language: Language;
  mediaUrl?: string;
  mediaType: MediaType;
  videoUrl?: string;
  tags: string[];
  status: ArticleStatus;
  isBreaking: boolean;
  isFeatured: boolean;
  authorId: string;
  authorName: string;
  views: number;
  shares: number;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface BroadcastConfig {
  tvEnabled: boolean;
  tvTitle: string;
  tvStreamUrl: string;
  tvBackupUrl?: string;
  authorizedDomains: string[];
  radioEnabled: boolean;
  radioTitle: string;
  radioStreamUrl: string;
  radioShowName?: string;
  logoUrl?: string;
  activeCategories?: Category[];
  showLiveRadioBanner?: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface FeedbackTip {
  id: string;
  type: FeedbackType;
  subject: string;
  message: string;
  category: string;
  mediaUrl?: string;
  contactName: string;
  contactEmail?: string;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  targetType: 'article' | 'broadcast' | 'logo' | 'category' | 'feedback';
  targetId: string;
  details?: string;
  createdAt: string;
}

export interface StreamHealthResult {
  live: boolean;
  statusCode?: number;
  reason?: string;
}

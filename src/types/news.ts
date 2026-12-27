export type NewsCategory =
  | 'all'
  | 'bangladesh'
  | 'world'
  | 'tech'
  | 'business'
  | 'sports'
  | 'saved';

export type Language = 'bn' | 'en';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  link: string;
  source: string;
  sourceLang: 'bn' | 'en';
  category: Exclude<NewsCategory, 'all' | 'saved'>;
  publishedAt: string;
  receivedAt: string;
  imageUrl?: string;
  isBreaking?: boolean;
  topicQuery?: string;
}

export interface SourceStatus {
  id: string;
  name: string;
  category: Exclude<NewsCategory, 'all' | 'saved'>;
  ok: boolean;
  count: number;
  lastChecked: string;
}

export interface WireSnapshot {
  items: NewsItem[];
  sources: SourceStatus[];
  lastSyncAt: string;
  nextSyncInSec: number;
  pollIntervalSec: number;
}

export interface GroundedSource {
  title: string;
  url: string;
}

export interface LiveBriefResponse {
  text: string;
  sources: GroundedSource[];
  generatedAt: string;
  query: string;
}

export interface AlertSettings {
  browserNotifications: boolean;
  soundEnabled: boolean;
  onlyWatchlistAlerts: boolean;
}

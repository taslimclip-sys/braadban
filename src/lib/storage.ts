import type { AlertSettings, Language, NewsItem } from '../types/news.ts';

const KEYS = {
  keywords: 'pk_watchlist_keywords_v1',
  saved: 'pk_saved_stories_v1',
  alerts: 'pk_alert_settings_v2',
  lang: 'pk_language_v1',
  theme: 'pk_theme_v1',
} as const;

export const DEFAULT_KEYWORDS = ['বাংলাদেশ', 'ক্রিকেট', 'AI', 'ঢাকা'];

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  browserNotifications: false,
  soundEnabled: false,
  onlyWatchlistAlerts: false,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadKeywords(): string[] {
  const list = safeReadJson<string[]>(KEYS.keywords, DEFAULT_KEYWORDS);
  return Array.isArray(list) ? list.filter((k) => typeof k === 'string' && k.trim().length > 0) : DEFAULT_KEYWORDS;
}

export function saveKeywords(keywords: string[]): void {
  safeWriteJson(KEYS.keywords, keywords.slice(0, 24));
}

export function loadSavedStories(): NewsItem[] {
  const list = safeReadJson<NewsItem[]>(KEYS.saved, []);
  return Array.isArray(list) ? list : [];
}

export function saveSavedStories(stories: NewsItem[]): void {
  safeWriteJson(KEYS.saved, stories.slice(0, 100));
}

export function loadAlertSettings(): AlertSettings {
  const stored = safeReadJson<Partial<AlertSettings>>(KEYS.alerts, {});
  return {
    browserNotifications: Boolean(stored.browserNotifications),
    soundEnabled: Boolean(stored.soundEnabled),
    onlyWatchlistAlerts: Boolean(stored.onlyWatchlistAlerts),
  };
}

export function saveAlertSettings(settings: AlertSettings): void {
  safeWriteJson(KEYS.alerts, settings);
}

export function loadLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(KEYS.lang);
    return raw === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(KEYS.lang, lang);
  } catch {
    // Ignore
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const raw = window.localStorage.getItem(KEYS.theme);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

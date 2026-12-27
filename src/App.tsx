import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Sun, Moon, ArrowUp, Loader2 } from 'lucide-react';
import { Header } from './components/Header.tsx';
import { LeadStory } from './components/LeadStory.tsx';
import { StoryRow } from './components/StoryRow.tsx';
import { LivePulsePanel } from './components/LivePulsePanel.tsx';
import { RadarSidebar } from './components/RadarSidebar.tsx';
import { ArticleDrawer } from './components/ArticleDrawer.tsx';
import { ToastAlert } from './components/ToastAlert.tsx';
import {
  COPY,
  formatDateHeader,
  formatRelativeTime,
  toBanglaDigits,
} from './lib/i18n.ts';
import {
  loadAlertSettings,
  loadKeywords,
  loadLanguage,
  loadSavedStories,
  loadTheme,
  saveAlertSettings,
  saveKeywords,
  saveLanguage,
  saveSavedStories,
  saveTheme,
} from './lib/storage.ts';
import {
  playNewsChime,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from './lib/soundAndNotify.ts';
import type {
  AlertSettings,
  Language,
  LiveBriefResponse,
  NewsCategory,
  NewsItem,
  SourceStatus,
  WireSnapshot,
} from './types/news.ts';

const MOBILE_CATS: NewsCategory[] = [
  'all',
  'bangladesh',
  'world',
  'tech',
  'business',
  'sports',
  'saved',
];

const DESKTOP_SUB_CATS: Array<'business' | 'sports'> = ['business', 'sports'];

function findMatchedKeyword(item: NewsItem, keywords: string[]): string | undefined {
  const haystack = `${item.title} ${item.summary}`.toLowerCase();
  for (const kw of keywords) {
    const needle = kw.trim().toLowerCase();
    if (needle.length >= 2 && haystack.includes(needle)) {
      return kw;
    }
  }
  return undefined;
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [activeCategory, setActiveCategory] = useState<NewsCategory>('all');
  const [items, setItems] = useState<NewsItem[]>([]);
  const [pendingItems, setPendingItems] = useState<NewsItem[]>([]);
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set());
  const [sources, setSources] = useState<SourceStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);
  const [pollIntervalSec, setPollIntervalSec] = useState(40);
  const [nextSyncSec, setNextSyncSec] = useState(40);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);

  const [keywords, setKeywords] = useState<string[]>(() => loadKeywords());
  const [activeKeyword, setActiveKeyword] = useState<string | null>(null);
  const [topicFeedMode, setTopicFeedMode] = useState<string | null>(null);
  const [savedStories, setSavedStories] = useState<NewsItem[]>(() => loadSavedStories());
  const [alertSettings, setAlertSettings] = useState<AlertSettings>(() => loadAlertSettings());
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [brief, setBrief] = useState<LiveBriefResponse | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);

  const [selectedStory, setSelectedStory] = useState<NewsItem | null>(null);
  const [toastStory, setToastStory] = useState<NewsItem | null>(null);

  // Refs so SSE callback always sees latest user preferences
  const keywordsRef = useRef(keywords);
  const alertSettingsRef = useRef(alertSettings);
  const langRef = useRef(lang);

  useEffect(() => {
    keywordsRef.current = keywords;
  }, [keywords]);

  useEffect(() => {
    alertSettingsRef.current = alertSettings;
  }, [alertSettings]);

  useEffect(() => {
    langRef.current = lang;
    saveLanguage(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    saveTheme(theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    saveKeywords(keywords);
  }, [keywords]);

  useEffect(() => {
    saveSavedStories(savedStories);
  }, [savedStories]);

  useEffect(() => {
    saveAlertSettings(alertSettings);
  }, [alertSettings]);

  // Countdown tick to next automatic check
  useEffect(() => {
    const id = window.setInterval(() => {
      setNextSyncSec((prev) => (prev > 0 ? prev - 1 : pollIntervalSec));
    }, 1000);
    return () => window.clearInterval(id);
  }, [pollIntervalSec]);

  // Handle newly arrived breaking stories from SSE
  const handleIncomingBreaking = useCallback((incoming: NewsItem[]) => {
    if (!incoming.length) return;
    const currentKeywords = keywordsRef.current;
    const settings = alertSettingsRef.current;
    const currentLang = langRef.current;

    const matching = incoming.filter((item) => Boolean(findMatchedKeyword(item, currentKeywords)));
    const priorityItem = matching[0] ?? incoming[0];
    const shouldAlert = !settings.onlyWatchlistAlerts || matching.length > 0;

    setPendingItems((prev) => {
      const existing = new Set(prev.map((i) => i.id));
      const uniqueNew = incoming.filter((i) => !existing.has(i.id));
      return [...uniqueNew, ...prev].slice(0, 30);
    });

    if (
      shouldAlert &&
      priorityItem &&
      (settings.soundEnabled || settings.browserNotifications)
    ) {
      setToastStory(priorityItem);
      if (settings.soundEnabled) {
        playNewsChime();
      }
      if (settings.browserNotifications) {
        const kw = findMatchedKeyword(priorityItem, currentKeywords);
        const prefix = kw ? `${COPY[currentLang].radarMatch}: ${kw}` : priorityItem.source;
        sendBrowserNotification(prefix, priorityItem.title, () => {
          setSelectedStory(priorityItem);
        });
      }
    }
  }, []);

  // Load snapshot via REST fallback or manual refresh
  const fetchSnapshot = useCallback(async (force = false) => {
    if (force) setSyncing(true);
    try {
      const res = await fetch(`/api/news${force ? '?refresh=true' : ''}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as WireSnapshot;
      setItems(data.items);
      setSources(data.sources);
      setLastSyncAt(data.lastSyncAt);
      setPollIntervalSec(data.pollIntervalSec || 40);
      setNextSyncSec(data.nextSyncInSec ?? 40);
      setTopicFeedMode(null);
      setErrorMsg(null);
    } catch {
      setErrorMsg(
        langRef.current === 'bn'
          ? 'লাইভ সংবাদ তারের সাথে সংযোগ করা যাচ্ছে না। আবার চেষ্টা করুন।'
          : 'Unable to reach the live news wire. Please try again.',
      );
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  // Connect to Server-Sent Events live stream
  useEffect(() => {
    let es: EventSource | null = null;
    let closed = false;

    const connect = () => {
      if (closed) return;
      es = new EventSource('/api/stream');

      es.onopen = () => {
        setStreamConnected(true);
      };

      es.addEventListener('snapshot', (ev) => {
        try {
          const data = JSON.parse((ev as MessageEvent).data) as WireSnapshot;
          setItems((prev) => (prev.length === 0 ? data.items : prev));
          setSources(data.sources);
          setLastSyncAt(data.lastSyncAt);
          setPollIntervalSec(data.pollIntervalSec || 40);
          setNextSyncSec(data.nextSyncInSec ?? 40);
          setLoading(false);
          setErrorMsg(null);
        } catch {
          // Ignore malformed event
        }
      });

      es.addEventListener('sync', (ev) => {
        try {
          const data = JSON.parse((ev as MessageEvent).data) as {
            lastSyncAt: string;
            sources: SourceStatus[];
          };
          setLastSyncAt(data.lastSyncAt);
          setSources(data.sources);
          setNextSyncSec(pollIntervalSec);
        } catch {
          // Ignore
        }
      });

      es.addEventListener('breaking', (ev) => {
        try {
          const data = JSON.parse((ev as MessageEvent).data) as {
            items: NewsItem[];
            lastSyncAt: string;
          };
          setLastSyncAt(data.lastSyncAt);
          setNextSyncSec(pollIntervalSec);
          if (Array.isArray(data.items) && data.items.length > 0) {
            handleIncomingBreaking(data.items);
          }
        } catch {
          // Ignore
        }
      });

      es.onerror = () => {
        setStreamConnected(false);
      };
    };

    void fetchSnapshot(false);
    connect();

    return () => {
      closed = true;
      es?.close();
    };
  }, [fetchSnapshot, handleIncomingBreaking, pollIntervalSec]);

  // Apply queued breaking items to the top of the list
  const applyPendingItems = () => {
    if (pendingItems.length === 0) return;
    const incomingIds = new Set(pendingItems.map((p) => p.id));
    setItems((prev) => {
      const rest = prev.filter((item) => !incomingIds.has(item.id));
      const merged = [...pendingItems, ...rest];
      merged.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
      return merged;
    });
    setFreshIds(incomingIds);
    setPendingItems([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setFreshIds(new Set()), 12_000);
  };

  // Auto-dismiss toast after 9 seconds
  useEffect(() => {
    if (!toastStory) return;
    const id = window.setTimeout(() => setToastStory(null), 9000);
    return () => window.clearTimeout(id);
  }, [toastStory]);

  // Auto-clear brief status notice
  useEffect(() => {
    if (!statusNotice) return;
    const id = window.setTimeout(() => setStatusNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [statusNotice]);

  const savedIdSet = useMemo(() => new Set(savedStories.map((s) => s.id)), [savedStories]);

  const toggleSaveStory = useCallback((story: NewsItem) => {
    setSavedStories((prev) => {
      const exists = prev.some((s) => s.id === story.id);
      if (exists) {
        return prev.filter((s) => s.id !== story.id);
      }
      return [story, ...prev];
    });
  }, []);

  const handleToggleBrowserAlerts = async () => {
    const t = COPY[lang];
    if (alertSettings.browserNotifications) {
      setAlertSettings((prev) => ({ ...prev, browserNotifications: false }));
      return;
    }

    const permission = await requestBrowserNotificationPermission();
    if (permission === 'granted') {
      setAlertSettings((prev) => ({ ...prev, browserNotifications: true, soundEnabled: true }));
      playNewsChime();
      sendBrowserNotification(t.notificationWelcomeTitle, t.notificationWelcomeBody);
    } else if (permission === 'denied') {
      setStatusNotice(t.notificationBlocked);
    } else {
      setStatusNotice(t.notificationUnsupported);
      setAlertSettings((prev) => ({ ...prev, soundEnabled: true }));
      playNewsChime();
    }
  };

  const handleRunLiveBrief = async (query: string) => {
    setBriefLoading(true);
    setBriefError(null);
    setBrief(null);
    try {
      const res = await fetch('/api/live-pulse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Live brief failed.');
      }
      setBrief(data as LiveBriefResponse);
    } catch (err) {
      setBriefError(err instanceof Error ? err.message : 'Unable to fetch live briefing.');
    } finally {
      setBriefLoading(false);
    }
  };

  const handleFetchTopicFeed = async (keyword: string) => {
    setSyncing(true);
    setErrorMsg(null);
    setActiveKeyword(null);
    setActiveCategory('all');
    try {
      const res = await fetch(`/api/news/topic?q=${encodeURIComponent(keyword)}&lang=${lang}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Topic feed failed');
      const topicItems = (data.items ?? []) as NewsItem[];
      setItems((prev) => {
        const seen = new Set(topicItems.map((i) => i.id));
        const merged = [...topicItems, ...prev.filter((i) => !seen.has(i.id))];
        merged.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
        return merged;
      });
      setFreshIds(new Set(topicItems.map((i) => i.id)));
      setTopicFeedMode(keyword);
      setActiveKeyword(keyword);
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'এই বিষয়ের লাইভ ফিড আনা যায়নি।'
          : 'Could not load live topic feed.',
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleAddKeyword = (kw: string) => {
    const cleaned = kw.trim();
    if (!cleaned) return;
    setKeywords((prev) => {
      if (prev.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      return [cleaned, ...prev];
    });
  };

  const handleRemoveKeyword = (kw: string) => {
    setKeywords((prev) => prev.filter((item) => item !== kw));
    if (activeKeyword === kw) setActiveKeyword(null);
    if (topicFeedMode === kw) setTopicFeedMode(null);
  };

  const visibleStories = useMemo(() => {
    const baseList = activeCategory === 'saved' ? savedStories : items;
    const q = searchQuery.trim().toLowerCase();

    return baseList.filter((item) => {
      if (activeCategory !== 'all' && activeCategory !== 'saved' && item.category !== activeCategory) {
        return false;
      }
      if (activeKeyword) {
        const kw = activeKeyword.toLowerCase();
        const text = `${item.title} ${item.summary} ${item.source} ${item.topicQuery ?? ''}`.toLowerCase();
        if (!text.includes(kw)) return false;
      }
      if (q) {
        const text = `${item.title} ${item.summary} ${item.source}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [items, savedStories, activeCategory, activeKeyword, searchQuery]);

  const leadItem =
    activeCategory !== 'saved' && !searchQuery.trim() && visibleStories.length > 0
      ? visibleStories[0]
      : null;

  const highlightItems =
    leadItem && visibleStories.length >= 4 ? visibleStories.slice(1, 4) : [];

  const listItems = leadItem
    ? visibleStories.slice(1 + highlightItems.length)
    : visibleStories;
  const t = COPY[lang];

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#181615] dark:bg-[#11100F] dark:text-[#F4F0E8] transition-colors duration-200">
      <Header
        lang={lang}
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveKeyword(null);
          setTopicFeedMode(null);
        }}
      />

      {/* Workspace utility strip (live stream status, extra sections, theme & language) */}
      <div className="border-b border-[#E3DDD2] dark:border-[#2B2723] bg-[#F6F2EA] dark:bg-[#151412]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11.5px] text-[#5C564F] dark:text-[#B8B0A4]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span>{formatDateHeader(lang)}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#181615] dark:text-[#F4F0E8]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  streamConnected
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : 'bg-amber-600 dark:bg-amber-400'
                }`}
                aria-hidden="true"
              />
              {streamConnected ? t.liveStream : t.connecting}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Desktop extra sections */}
            <div className="hidden md:flex items-center gap-3 pr-3 border-r border-[#D8D0C3] dark:border-[#2F2A25]">
              {DESKTOP_SUB_CATS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    setActiveKeyword(null);
                  }}
                  className={`cursor-pointer whitespace-nowrap transition-colors ${
                    activeCategory === cat
                      ? 'font-semibold text-[#991B1B] dark:text-[#F87171]'
                      : 'hover:text-[#181615] dark:hover:text-[#F4F0E8]'
                  }`}
                >
                  {t.categories[cat]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                void fetchSnapshot(true);
              }}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 hover:text-[#181615] dark:hover:text-[#F4F0E8] cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? t.syncing : t.syncNow}</span>
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
              className="font-medium text-[#181615] dark:text-[#F4F0E8] hover:text-[#991B1B] dark:hover:text-[#FCA5A5] cursor-pointer whitespace-nowrap"
            >
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? t.themeDark : t.themeLight}
              title={theme === 'light' ? t.themeDark : t.themeLight}
              className="p-1 hover:text-[#181615] dark:hover:text-[#F4F0E8] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile category strip */}
        <div className="md:hidden border-t border-[#E3DDD2] dark:border-[#2B2723] overflow-x-auto no-scrollbar">
          <div className="px-4 py-2 flex items-center gap-5 text-[13.5px]">
            {MOBILE_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setActiveKeyword(null);
                  setTopicFeedMode(null);
                }}
                className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                  activeCategory === cat
                    ? 'font-semibold text-[#991B1B] dark:text-[#F87171] border-b-2 border-[#991B1B] dark:border-[#DC2626]'
                    : 'text-[#5C564F] dark:text-[#B8B0A4]'
                }`}
              >
                {t.categories[cat]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main editorial broadsheet content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {statusNotice && (
          <div className="mb-4 px-3.5 py-2.5 bg-[#F4F0E8] dark:bg-[#1A1816] border border-[#D8D0C3] dark:border-[#322D28] rounded-sm text-[13px] text-[#3B3631] dark:text-[#E5DFD5]">
            {statusNotice}
          </div>
        )}

        {/* New arrivals banner when fresh breaking stories arrive via SSE */}
        {pendingItems.length > 0 && (
          <button
            type="button"
            onClick={applyPendingItems}
            className="mb-5 w-full py-2 px-4 bg-[#991B1B] hover:bg-[#7F1D1D] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C] text-white text-[13px] font-medium rounded-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer animate-wire-enter"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>{t.unreadBanner(pendingItems.length)}</span>
          </button>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8">
          {/* Primary Wire Column */}
          <div className="lg:col-span-9 min-w-0">
            <LivePulsePanel
              lang={lang}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onRunLiveBrief={handleRunLiveBrief}
              brief={brief}
              briefLoading={briefLoading}
              briefError={briefError}
              onClearBrief={() => {
                setBrief(null);
                setBriefError(null);
              }}
            />

            {activeKeyword && (
              <div className="mb-5 pb-3 border-b border-[#E3DDD2] dark:border-[#2B2723] flex items-center justify-between gap-4 text-sm">
                <span className="text-[#3B3631] dark:text-[#DDD6C9]">
                  {t.radarFilterActive}{' '}
                  <strong className="font-semibold text-[#991B1B] dark:text-[#F87171]">
                    {activeKeyword}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveKeyword(null);
                    setTopicFeedMode(null);
                  }}
                  className="text-xs font-medium text-[#5C564F] hover:text-[#181615] dark:text-[#B8B0A4] dark:hover:text-[#F4F0E8] underline cursor-pointer"
                >
                  {t.radarAllBtn}
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="mb-6 p-4 bg-[#991B1B]/5 border border-[#991B1B]/25 rounded-md text-sm text-[#991B1B] dark:text-[#FCA5A5]">
                {errorMsg}
              </div>
            )}

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-[#5C564F] dark:text-[#B8B0A4]">
                <Loader2 className="w-6 h-6 animate-spin text-[#991B1B] dark:text-[#F87171]" />
                <span>{t.loadingWire}</span>
              </div>
            ) : visibleStories.length === 0 ? (
              <div className="py-16 text-center text-[15px] text-[#5C564F] dark:text-[#B8B0A4] max-w-md mx-auto leading-relaxed">
                {activeCategory === 'saved' ? t.emptySaved : t.emptySearch}
              </div>
            ) : (
              <>
                {leadItem && (
                  <LeadStory
                    item={leadItem}
                    lang={lang}
                    isSaved={savedIdSet.has(leadItem.id)}
                    isNew={freshIds.has(leadItem.id)}
                    matchedKeyword={findMatchedKeyword(leadItem, keywords)}
                    onOpen={setSelectedStory}
                    onToggleSave={toggleSaveStory}
                  />
                )}

                {highlightItems.length > 0 && (
                  <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-5 mb-5 border-b border-[#E3DDD2] dark:border-[#2B2723]">
                    {highlightItems.map((story) => {
                      const matched = findMatchedKeyword(story, keywords);
                      return (
                        <article
                          key={story.id}
                          onClick={() => setSelectedStory(story)}
                          className="group cursor-pointer sm:border-r sm:last:border-r-0 sm:border-[#ECE6DB] sm:dark:border-[#24201C] sm:pr-4 sm:last:pr-0 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#6B635B] dark:text-[#A39B8F] mb-1.5">
                              <span className="font-medium text-[#3B3631] dark:text-[#DDD6C9]">
                                {story.source}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-tabular">
                                {formatRelativeTime(story.publishedAt, lang)}
                              </span>
                              {matched && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#991B1B] dark:text-[#FCA5A5] font-medium">
                                    {matched}
                                  </span>
                                </>
                              )}
                            </div>

                            <h3 className="font-editorial text-[15px] font-semibold leading-[1.36] text-[#181615] dark:text-[#F4F0E8] group-hover:text-[#991B1B] dark:group-hover:text-[#FCA5A5] transition-colors line-clamp-3">
                              {story.title}
                            </h3>
                          </div>

                          {story.summary && (
                            <p className="mt-1.5 text-[12px] leading-[1.5] text-[#6B635B] dark:text-[#A39B8F] line-clamp-2">
                              {story.summary}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </section>
                )}

                {listItems.length > 0 && (
                  <section>
                    <div className="pb-1.5 border-b border-[#181615] dark:border-[#F4F0E8] mb-0.5 flex items-baseline justify-between">
                      <h2 className="font-editorial text-[16px] font-semibold text-[#181615] dark:text-[#F4F0E8]">
                        {activeCategory === 'all'
                          ? t.allStoriesHeading
                          : t.categories[activeCategory]}
                      </h2>
                      <span className="text-[11.5px] font-tabular text-[#6B635B] dark:text-[#A39B8F]">
                        {lang === 'bn'
                          ? toBanglaDigits(visibleStories.length)
                          : visibleStories.length}
                      </span>
                    </div>

                    <div>
                      {listItems.map((story) => (
                        <StoryRow
                          key={story.id}
                          item={story}
                          lang={lang}
                          isSaved={savedIdSet.has(story.id)}
                          isNew={freshIds.has(story.id)}
                          matchedKeyword={findMatchedKeyword(story, keywords)}
                          onOpen={setSelectedStory}
                          onToggleSave={toggleSaveStory}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>

          {/* Personal Radar & Alerts Sidebar */}
          <div className="lg:col-span-3 lg:border-l lg:border-[#E3DDD2] lg:dark:border-[#2B2723] lg:pl-6">
            <div className="lg:sticky lg:top-16">
              <RadarSidebar
                lang={lang}
                keywords={keywords}
                activeKeyword={activeKeyword}
                onAddKeyword={handleAddKeyword}
                onRemoveKeyword={handleRemoveKeyword}
                onSelectKeyword={(kw) => {
                  setActiveKeyword(kw);
                  setTopicFeedMode(null);
                }}
                onFetchTopicFeed={(kw) => {
                  void handleFetchTopicFeed(kw);
                }}
                alertSettings={alertSettings}
                onUpdateAlertSettings={(patch) =>
                  setAlertSettings((prev) => ({ ...prev, ...patch }))
                }
                onTestChime={() => playNewsChime()}
                onToggleBrowserAlerts={() => {
                  void handleToggleBrowserAlerts();
                }}
                sources={sources}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-8 border-t border-[#E3DDD2] dark:border-[#2B2723] bg-[#F6F2EA] dark:bg-[#151412]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[12px] text-[#6B635B] dark:text-[#A39B8F]">
          <span className="font-editorial text-[15px] font-semibold text-[#181615] dark:text-[#F4F0E8]">
            {t.brand}
          </span>
          <p>{t.footerNote}</p>
          {lastSyncAt && (
            <span className="font-tabular text-[11px]">
              {new Date(lastSyncAt).toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US')}
            </span>
          )}
        </div>
      </footer>

      <ArticleDrawer
        item={selectedStory}
        lang={lang}
        isSaved={selectedStory ? savedIdSet.has(selectedStory.id) : false}
        onClose={() => setSelectedStory(null)}
        onToggleSave={toggleSaveStory}
      />

      <ToastAlert
        item={toastStory}
        lang={lang}
        matchedKeyword={toastStory ? findMatchedKeyword(toastStory, keywords) : undefined}
        onOpen={setSelectedStory}
        onDismiss={() => setToastStory(null)}
      />
    </div>
  );
}

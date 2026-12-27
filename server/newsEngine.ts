import crypto from 'node:crypto';
import type { NewsCategory, NewsItem, SourceStatus, WireSnapshot } from '../src/types/news.ts';

type FeedCategory = Exclude<NewsCategory, 'all' | 'saved'>;

interface FeedDefinition {
  id: string;
  name: string;
  url: string;
  category: FeedCategory;
  lang: 'bn' | 'en';
}

export const POLL_INTERVAL_SEC = 40;
const FETCH_TIMEOUT_MS = 7000;
const MAX_ITEMS = 180;
const BREAKING_WINDOW_MS = 45 * 60 * 1000;

const ALLOWLISTED_FEEDS: FeedDefinition[] = [
  {
    id: 'bbc-bangla',
    name: 'BBC বাংলা',
    url: 'https://feeds.bbci.co.uk/bengali/rss.xml',
    category: 'bangladesh',
    lang: 'bn',
  },
  {
    id: 'gn-bd-bn',
    name: 'বাংলাদেশ সংবাদ (লাইভ)',
    url: 'https://news.google.com/rss?hl=bn&gl=BD&ceid=BD:bn',
    category: 'bangladesh',
    lang: 'bn',
  },
  {
    id: 'prothom-alo',
    name: 'প্রথম আলো',
    url: 'https://www.prothomalo.com/feed/',
    category: 'bangladesh',
    lang: 'bn',
  },
  {
    id: 'daily-star',
    name: 'The Daily Star',
    url: 'https://www.thedailystar.net/frontpage/rss.xml',
    category: 'bangladesh',
    lang: 'en',
  },
  {
    id: 'bbc-world',
    name: 'BBC World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    category: 'world',
    lang: 'en',
  },
  {
    id: 'aljazeera',
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    category: 'world',
    lang: 'en',
  },
  {
    id: 'gn-world-bn',
    name: 'আন্তর্জাতিক (বাংলা)',
    url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=bn&gl=BD&ceid=BD:bn',
    category: 'world',
    lang: 'bn',
  },
  {
    id: 'techcrunch',
    name: 'TechCrunch',
    url: 'https://techcrunch.com/feed/',
    category: 'tech',
    lang: 'en',
  },
  {
    id: 'the-verge',
    name: 'The Verge',
    url: 'https://www.theverge.com/rss/index.xml',
    category: 'tech',
    lang: 'en',
  },
  {
    id: 'gn-tech-bn',
    name: 'প্রযুক্তি (বাংলা)',
    url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=bn&gl=BD&ceid=BD:bn',
    category: 'tech',
    lang: 'bn',
  },
  {
    id: 'gn-business-bn',
    name: 'অর্থনীতি ও বাণিজ্য',
    url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=bn&gl=BD&ceid=BD:bn',
    category: 'business',
    lang: 'bn',
  },
  {
    id: 'gn-sports-bn',
    name: 'খেলাধুলা',
    url: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=bn&gl=BD&ceid=BD:bn',
    category: 'sports',
    lang: 'bn',
  },
];

function decodeEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function stripHtml(raw: string): string {
  const decoded = decodeEntities(raw);
  return decoded
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpUrl(candidate: string | undefined): string | undefined {
  if (!candidate) return undefined;
  const trimmed = decodeEntities(candidate).trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function extractTagContent(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</${tagName}>`, 'i');
  const match = block.match(re);
  return match ? match[1] : '';
}

function extractAttr(block: string, tagName: string, attrName: string): string | undefined {
  const re = new RegExp(`<${tagName}\\b[^>]*\\b${attrName}=["']([^"']+)["']`, 'i');
  const match = block.match(re);
  return match ? match[1] : undefined;
}

function extractAtomLink(block: string): string | undefined {
  const altMatch = block.match(/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i);
  if (altMatch) return altMatch[1];
  const anyHref = block.match(/<link\b[^>]*href=["']([^"']+)["']/i);
  if (anyHref) return anyHref[1];
  const inner = extractTagContent(block, 'link');
  return inner || undefined;
}

function extractImageUrl(block: string): string | undefined {
  const mediaThumb = extractAttr(block, 'media:thumbnail', 'url');
  if (mediaThumb) return sanitizeHttpUrl(mediaThumb);
  const mediaContent = extractAttr(block, 'media:content', 'url');
  if (mediaContent) return sanitizeHttpUrl(mediaContent);
  const enclosureType = extractAttr(block, 'enclosure', 'type');
  const enclosureUrl = extractAttr(block, 'enclosure', 'url');
  if (enclosureUrl && (!enclosureType || enclosureType.startsWith('image/'))) {
    return sanitizeHttpUrl(enclosureUrl);
  }
  const desc = decodeEntities(
    extractTagContent(block, 'description') || extractTagContent(block, 'content:encoded') || extractTagContent(block, 'content'),
  );
  const imgMatch = desc.match(/<img\b[^>]*src=["'](https?:\/\/[^"']+)["']/i);
  if (imgMatch) return sanitizeHttpUrl(imgMatch[1]);
  return undefined;
}

function splitTitleAndSource(rawTitle: string, defaultSource: string): { title: string; source: string } {
  const cleaned = stripHtml(rawTitle);
  const dashIdx = cleaned.lastIndexOf(' - ');
  if (dashIdx > 20 && cleaned.length - dashIdx < 48) {
    const maybeSource = cleaned.slice(dashIdx + 3).trim();
    const maybeTitle = cleaned.slice(0, dashIdx).trim();
    if (maybeSource.length >= 2 && maybeTitle.length >= 12) {
      return { title: maybeTitle, source: maybeSource };
    }
  }
  return { title: cleaned, source: defaultSource };
}

function makeItemId(link: string, title: string): string {
  const key = `${link}|${title.toLowerCase().replace(/\s+/g, ' ').trim()}`;
  return crypto.createHash('sha1').update(key).digest('hex').slice(0, 16);
}

function parseDateSafe(rawDate: string, fallbackIso: string): string {
  if (!rawDate) return fallbackIso;
  const cleaned = stripHtml(rawDate);
  const ts = Date.parse(cleaned);
  if (!Number.isFinite(ts)) return fallbackIso;
  const clamped = Math.min(ts, Date.now() + 60_000);
  return new Date(clamped).toISOString();
}

function parseFeedXml(
  xml: string,
  meta: { name: string; category: FeedCategory; lang: 'bn' | 'en'; topicQuery?: string },
): NewsItem[] {
  const nowIso = new Date().toISOString();
  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const blockRegex = isAtom ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const items: NewsItem[] = [];
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(xml)) !== null && items.length < 22) {
    const block = match[1];
    const rawTitle = extractTagContent(block, 'title');
    if (!rawTitle) continue;

    const rawLink = isAtom ? extractAtomLink(block) : extractTagContent(block, 'link') || extractAtomLink(block);
    const link = sanitizeHttpUrl(rawLink);
    if (!link) continue;

    const { title, source } = splitTitleAndSource(rawTitle, meta.name);
    if (!title || title.length < 6) continue;

    const rawSummary =
      extractTagContent(block, 'description') ||
      extractTagContent(block, 'summary') ||
      extractTagContent(block, 'content:encoded') ||
      extractTagContent(block, 'content');

    let summary = stripHtml(rawSummary);
    if (summary.toLowerCase() === title.toLowerCase() || summary.startsWith(title)) {
      const stripped = summary.slice(title.length).replace(/^[\s\-–·]+/, '').trim();
      summary = stripped;
    }
    if (summary.length > 260) {
      summary = `${summary.slice(0, 257).trimEnd()}…`;
    }

    const rawDate =
      extractTagContent(block, 'pubDate') ||
      extractTagContent(block, 'published') ||
      extractTagContent(block, 'updated') ||
      extractTagContent(block, 'dc:date');
    const publishedAt = parseDateSafe(rawDate, nowIso);
    const pubMs = Date.parse(publishedAt);
    const isBreaking = Date.now() - pubMs <= BREAKING_WINDOW_MS;

    const imageUrl = extractImageUrl(block);
    const id = makeItemId(link, title);

    items.push({
      id,
      title,
      summary,
      link,
      source,
      sourceLang: meta.lang,
      category: meta.category,
      publishedAt,
      receivedAt: nowIso,
      imageUrl,
      isBreaking,
      topicQuery: meta.topicQuery,
    });
  }

  return items;
}

async function fetchXml(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ProthomKhoborWire/1.0 (+news-aggregator)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });
    if (!res.ok) {
      throw new Error(`Feed returned HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}

export class NewsEngine {
  private itemsMap = new Map<string, NewsItem>();
  private seenIds = new Set<string>();
  private sources: SourceStatus[] = [];
  private lastSyncAt = new Date().toISOString();
  private lastSyncMs = 0;
  private isSyncing = false;
  private initialized = false;
  private onNewItems: (items: NewsItem[]) => void;

  constructor(onNewItems: (items: NewsItem[]) => void) {
    this.onNewItems = onNewItems;
  }

  async syncAll(force = false): Promise<WireSnapshot> {
    if (this.isSyncing && !force) {
      return this.getSnapshot();
    }
    if (this.initialized && !force && Date.now() - this.lastSyncMs < 12_000) {
      return this.getSnapshot();
    }

    this.isSyncing = true;
    const nowIso = new Date().toISOString();
    const newlyArrived: NewsItem[] = [];
    const nextSources: SourceStatus[] = [];

    try {
      const results = await Promise.allSettled(
        ALLOWLISTED_FEEDS.map(async (feed) => {
          const xml = await fetchXml(feed.url);
          const parsed = parseFeedXml(xml, {
            name: feed.name,
            category: feed.category,
            lang: feed.lang,
          });
          return { feed, parsed };
        }),
      );

      for (let i = 0; i < ALLOWLISTED_FEEDS.length; i++) {
        const feed = ALLOWLISTED_FEEDS[i];
        const result = results[i];
        if (result.status === 'fulfilled') {
          const { parsed } = result.value;
          nextSources.push({
            id: feed.id,
            name: feed.name,
            category: feed.category,
            ok: parsed.length > 0,
            count: parsed.length,
            lastChecked: nowIso,
          });

          for (const item of parsed) {
            const exists = this.itemsMap.has(item.id);
            if (!exists) {
              this.itemsMap.set(item.id, item);
              if (this.initialized && !this.seenIds.has(item.id)) {
                newlyArrived.push(item);
              }
            }
            this.seenIds.add(item.id);
          }
        } else {
          nextSources.push({
            id: feed.id,
            name: feed.name,
            category: feed.category,
            ok: false,
            count: 0,
            lastChecked: nowIso,
          });
        }
      }

      // Trim cache while keeping newest articles first
      const sorted = this.getSortedItems();
      if (sorted.length > MAX_ITEMS) {
        const keep = new Set(sorted.slice(0, MAX_ITEMS).map((item) => item.id));
        for (const id of this.itemsMap.keys()) {
          if (!keep.has(id)) {
            this.itemsMap.delete(id);
          }
        }
      }

      this.sources = nextSources;
      this.lastSyncAt = nowIso;
      this.lastSyncMs = Date.now();
      this.initialized = true;

      if (newlyArrived.length > 0) {
        newlyArrived.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
        this.onNewItems(newlyArrived.slice(0, 10));
      }
    } finally {
      this.isSyncing = false;
    }

    return this.getSnapshot();
  }

  private getSortedItems(): NewsItem[] {
    const now = Date.now();
    const arr = Array.from(this.itemsMap.values());
    arr.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    return arr.map((item) => ({
      ...item,
      isBreaking: now - Date.parse(item.publishedAt) <= BREAKING_WINDOW_MS,
    }));
  }

  getSnapshot(category?: string, query?: string): WireSnapshot {
    let items = this.getSortedItems();
    if (category && category !== 'all' && category !== 'saved') {
      items = items.filter((item) => item.category === category);
    }
    if (query && query.trim().length > 0) {
      const needle = query.trim().toLowerCase();
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(needle) ||
          item.summary.toLowerCase().includes(needle) ||
          item.source.toLowerCase().includes(needle),
      );
    }

    const elapsedSec = this.lastSyncMs ? Math.floor((Date.now() - this.lastSyncMs) / 1000) : 0;
    const nextSyncInSec = Math.max(0, POLL_INTERVAL_SEC - elapsedSec);

    return {
      items,
      sources: this.sources,
      lastSyncAt: this.lastSyncAt,
      nextSyncInSec,
      pollIntervalSec: POLL_INTERVAL_SEC,
    };
  }

  async fetchCustomTopic(rawTopic: string, lang: 'bn' | 'en' = 'bn'): Promise<NewsItem[]> {
    const cleanedTopic = rawTopic.trim().slice(0, 80);
    if (!cleanedTopic) return [];

    // Strict allowlisted Google News search URL construction (prevents SSRF)
    const encoded = encodeURIComponent(cleanedTopic);
    const url =
      lang === 'bn'
        ? `https://news.google.com/rss/search?q=${encoded}&hl=bn&gl=BD&ceid=BD:bn`
        : `https://news.google.com/rss/search?q=${encoded}&hl=en-US&gl=US&ceid=US:en`;

    const xml = await fetchXml(url);
    const items = parseFeedXml(xml, {
      name: cleanedTopic,
      category: 'world',
      lang,
      topicQuery: cleanedTopic,
    });
    items.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    return items.slice(0, 15);
  }
}

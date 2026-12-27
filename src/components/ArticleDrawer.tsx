import { useState, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import { COPY, formatClock, formatRelativeTime } from '../lib/i18n.ts';
import type { Language, LiveBriefResponse, NewsItem } from '../types/news.ts';
import { SafeImage } from './SafeImage.tsx';

interface ArticleDrawerProps {
  item: NewsItem | null;
  lang: Language;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (item: NewsItem) => void;
}

export function ArticleDrawer({
  item,
  lang,
  isSaved,
  onClose,
  onToggleSave,
}: ArticleDrawerProps) {
  const t = COPY[lang];
  const [copied, setCopied] = useState(false);
  const [brief, setBrief] = useState<LiveBriefResponse | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);

  useEffect(() => {
    setBrief(null);
    setBriefError(null);
    setBriefLoading(false);
    setCopied(false);
  }, [item?.id, lang]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some environments
    }
  };

  const handleGenerateBrief = async () => {
    setBriefLoading(true);
    setBriefError(null);
    try {
      const res = await fetch('/api/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          source: item.source,
          summary: item.summary,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not generate brief.');
      }
      setBrief(data as LiveBriefResponse);
    } catch (err) {
      setBriefError(err instanceof Error ? err.message : 'Briefing request failed.');
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#181615]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-[#FBF9F5] dark:bg-[#141311] border-l border-[#E3DDD2] dark:border-[#2B2723] overflow-y-auto p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E3DDD2] dark:border-[#2B2723]">
          <div className="text-[12px] text-[#5C564F] dark:text-[#B8B0A4]">
            <span className="font-medium text-[#991B1B] dark:text-[#F87171]">
              {t.categories[item.category]}
            </span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{item.source}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeDrawer}
            className="p-1 text-[#5C564F] hover:text-[#181615] dark:text-[#B8B0A4] dark:hover:text-[#F4F0E8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <article className="pt-5">
          <h2 className="font-editorial headline-balance text-[22px] sm:text-[26px] font-bold leading-[1.28] text-[#181615] dark:text-[#F4F0E8]">
            {item.title}
          </h2>

          <dl className="mt-3 pb-4 border-b border-[#ECE6DB] dark:border-[#24201C] flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-[#6B635B] dark:text-[#A39B8F]">
            <div>
              <dt className="inline">{t.publishedLabel}: </dt>
              <dd className="inline font-tabular text-[#3B3631] dark:text-[#DDD6C9]">
                {formatRelativeTime(item.publishedAt, lang)} ({formatClock(item.publishedAt, lang)})
              </dd>
            </div>
            <div>
              <dt className="inline">{t.receivedLabel}: </dt>
              <dd className="inline font-tabular text-[#3B3631] dark:text-[#DDD6C9]">
                {formatClock(item.receivedAt, lang)}
              </dd>
            </div>
          </dl>

          {item.imageUrl && (
            <div className="mt-4">
              <SafeImage
                src={item.imageUrl}
                alt={item.title}
                containerClassName="w-full h-52 sm:h-60 overflow-hidden rounded-sm bg-[#ECE7DE] dark:bg-[#1E1B18]"
              />
            </div>
          )}

          <p className="mt-4 text-[14.5px] leading-[1.7] text-[#2B2723] dark:text-[#E5DFD5] max-w-prose">
            {item.summary || t.noSummary}
          </p>

          {/* Action Row */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#991B1B] hover:bg-[#7F1D1D] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C] text-white text-[13px] font-medium rounded-sm transition-colors"
            >
              <span>{t.readOriginal}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => onToggleSave(item)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8D0C3] dark:border-[#322D28] hover:border-[#181615] dark:hover:border-[#F4F0E8] text-[13px] font-medium rounded-sm text-[#2B2723] dark:text-[#E5DFD5] transition-colors cursor-pointer"
            >
              {isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-[#991B1B] dark:text-[#F87171]" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              <span>{isSaved ? t.savedStory : t.saveStory}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8D0C3] dark:border-[#322D28] hover:border-[#181615] dark:hover:border-[#F4F0E8] text-[13px] font-medium rounded-sm text-[#2B2723] dark:text-[#E5DFD5] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.copied : t.copyLink}</span>
            </button>
          </div>

          {/* Instant Grounded Brief Section */}
          <section className="mt-6 pt-5 border-t border-[#E3DDD2] dark:border-[#2B2723]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h3 className="font-editorial text-[17px] font-semibold text-[#181615] dark:text-[#F4F0E8]">
                {t.instantBriefTitle}
              </h3>

              {!brief && (
                <button
                  type="button"
                  onClick={handleGenerateBrief}
                  disabled={briefLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#181615] hover:bg-[#312D2A] dark:bg-[#F4F0E8] dark:hover:bg-[#E0D9CD] text-[#FBF9F5] dark:text-[#11100F] text-[12.5px] font-medium rounded-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {briefLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t.instantBriefBtn}</span>
                </button>
              )}
            </div>

            {briefLoading && (
              <div className="py-3 flex items-center gap-2.5 text-[13px] text-[#5C564F] dark:text-[#B8B0A4]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#991B1B] dark:text-[#F87171]" />
                <span>{t.instantBriefLoading}</span>
              </div>
            )}

            {briefError && !briefLoading && (
              <p className="p-3 bg-[#991B1B]/5 border border-[#991B1B]/20 rounded-sm text-[13px] text-[#991B1B] dark:text-[#FCA5A5]">
                {briefError}
              </p>
            )}

            {brief && !briefLoading && (
              <div className="p-4 bg-[#F4F0E8] dark:bg-[#1A1816] border border-[#E3DDD2] dark:border-[#2B2723] rounded-sm">
                <div className="text-[13.5px] leading-[1.66] text-[#2B2723] dark:text-[#E5DFD5] whitespace-pre-line">
                  {brief.text}
                </div>

                {brief.sources.length > 0 && (
                  <div className="mt-3.5 pt-3 border-t border-[#DED7CB] dark:border-[#2B2723]">
                    <p className="text-[11px] font-medium text-[#6B635B] dark:text-[#A39B8F] mb-1.5">
                      {t.sourcesLabel}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px]">
                      {brief.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#991B1B] hover:underline dark:text-[#FCA5A5]"
                        >
                          <span className="truncate max-w-[200px]">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </article>
      </div>
    </div>
  );
}

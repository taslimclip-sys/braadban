import { Bookmark, BookmarkCheck, ArrowUpRight } from 'lucide-react';
import { COPY, formatRelativeTime } from '../lib/i18n.ts';
import type { Language, NewsItem } from '../types/news.ts';
import { SafeImage } from './SafeImage.tsx';

const FALLBACK_HERO = '/src/assets/images/editorial_newsroom_lead_1798378616054.jpg';

interface LeadStoryProps {
  item: NewsItem;
  lang: Language;
  isSaved: boolean;
  isNew: boolean;
  matchedKeyword?: string;
  onOpen: (item: NewsItem) => void;
  onToggleSave: (item: NewsItem) => void;
}

export function LeadStory({
  item,
  lang,
  isSaved,
  isNew,
  matchedKeyword,
  onOpen,
  onToggleSave,
}: LeadStoryProps) {
  const t = COPY[lang];

  return (
    <article
      className={`group border-b border-[#E3DDD2] dark:border-[#2B2723] pb-5 mb-5 ${
        isNew ? 'animate-wire-enter' : ''
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            {/* Quiet unboxed kicker metadata */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#5C564F] dark:text-[#B8B0A4] mb-2">
              <span className="font-semibold text-[#991B1B] dark:text-[#F87171]">
                {t.leadKicker}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.categories[item.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">{formatRelativeTime(item.publishedAt, lang)}</span>
              {matchedKeyword && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#991B1B] dark:text-[#FCA5A5]">
                    {t.radarMatch}: {matchedKeyword}
                  </span>
                </>
              )}
            </div>

            <h1
              onClick={() => onOpen(item)}
              className="font-editorial headline-balance text-[22px] sm:text-[26px] font-bold leading-[1.26] text-[#181615] dark:text-[#F4F0E8] group-hover:text-[#991B1B] dark:group-hover:text-[#FCA5A5] transition-colors duration-150 cursor-pointer"
            >
              {item.title}
            </h1>

            <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#46413B] dark:text-[#C7BFB2] line-clamp-3 max-w-2xl">
              {item.summary || t.noSummary}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#ECE6DB] dark:border-[#24201C] flex flex-wrap items-center justify-between gap-3">
            <div className="text-[12px] text-[#5C564F] dark:text-[#B8B0A4]">
              <span className="font-medium text-[#181615] dark:text-[#F4F0E8]">{item.source}</span>
              {isNew && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-semibold text-[#991B1B] dark:text-[#F87171]">{t.newLabel}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3.5 text-[12.5px]">
              <button
                type="button"
                onClick={() => onToggleSave(item)}
                className="inline-flex items-center gap-1 text-[#5C564F] hover:text-[#181615] dark:text-[#B8B0A4] dark:hover:text-[#F4F0E8] transition-colors cursor-pointer"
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
                onClick={() => onOpen(item)}
                className="inline-flex items-center gap-0.5 font-medium text-[#991B1B] hover:text-[#7F1D1D] dark:text-[#F87171] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
              >
                <span>{t.instantBriefTitle}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(item)}
          className="lg:col-span-5 block w-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B]"
          aria-label={item.title}
        >
          <SafeImage
            src={item.imageUrl}
            fallbackSrc={FALLBACK_HERO}
            alt={item.title}
            containerClassName="w-full h-44 sm:h-48 lg:h-full min-h-[185px] overflow-hidden rounded-sm bg-[#ECE7DE] dark:bg-[#1E1B18]"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        </button>
      </div>
    </article>
  );
}

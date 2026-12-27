import { Bookmark, BookmarkCheck } from 'lucide-react';
import { COPY, formatRelativeTime } from '../lib/i18n.ts';
import type { Language, NewsItem } from '../types/news.ts';
import { SafeImage } from './SafeImage.tsx';

interface StoryRowProps {
  item: NewsItem;
  lang: Language;
  isSaved: boolean;
  isNew: boolean;
  matchedKeyword?: string;
  onOpen: (item: NewsItem) => void;
  onToggleSave: (item: NewsItem) => void;
}

export function StoryRow({
  item,
  lang,
  isSaved,
  isNew,
  matchedKeyword,
  onOpen,
  onToggleSave,
}: StoryRowProps) {
  const t = COPY[lang];

  return (
    <article
      className={`group py-3.5 border-b border-[#E3DDD2] dark:border-[#2B2723] transition-colors duration-150 ${
        isNew ? 'animate-wire-enter bg-[#991B1B]/[0.03] dark:bg-[#DC2626]/[0.06] -mx-2.5 px-2.5 rounded-sm' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {/* Quiet unboxed metadata line */}
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-[#6B635B] dark:text-[#A39B8F] mb-1">
            <span className="font-medium text-[#3B3631] dark:text-[#DDD6C9]">{item.source}</span>
            <span aria-hidden="true">·</span>
            <span>{t.categories[item.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-tabular">{formatRelativeTime(item.publishedAt, lang)}</span>
            {(isNew || item.isBreaking) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#991B1B] dark:text-[#F87171]">
                  {isNew ? t.newLabel : t.breakingLabel}
                </span>
              </>
            )}
            {matchedKeyword && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#991B1B] dark:text-[#FCA5A5]">
                  {t.radarMatch}: {matchedKeyword}
                </span>
              </>
            )}
          </div>

          <h2
            onClick={() => onOpen(item)}
            className="font-editorial text-[16px] sm:text-[17px] font-semibold leading-[1.35] text-[#181615] dark:text-[#F4F0E8] group-hover:text-[#991B1B] dark:group-hover:text-[#FCA5A5] transition-colors duration-150 cursor-pointer"
          >
            {item.title}
          </h2>

          {item.summary && (
            <p className="mt-1 text-[13px] leading-[1.52] text-[#5C564F] dark:text-[#B8B0A4] line-clamp-1 sm:line-clamp-2 max-w-2xl">
              {item.summary}
            </p>
          )}
        </div>

        <div className="flex items-start gap-2.5 shrink-0">
          {item.imageUrl && (
            <button
              type="button"
              onClick={() => onOpen(item)}
              aria-label={item.title}
              className="hidden sm:block cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B]"
            >
              <SafeImage
                src={item.imageUrl}
                alt={item.title}
                containerClassName="w-24 h-16 overflow-hidden rounded-sm bg-[#ECE7DE] dark:bg-[#1E1B18]"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleSave(item)}
            aria-label={isSaved ? t.savedStory : t.saveStory}
            title={isSaved ? t.savedStory : t.saveStory}
            className="p-1.5 -mr-1.5 text-[#7A7269] hover:text-[#991B1B] dark:text-[#8F877B] dark:hover:text-[#F87171] transition-colors cursor-pointer"
          >
            {isSaved ? (
              <BookmarkCheck className="w-4 h-4 text-[#991B1B] dark:text-[#F87171]" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

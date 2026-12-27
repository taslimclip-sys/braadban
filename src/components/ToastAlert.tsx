import { X } from 'lucide-react';
import { COPY } from '../lib/i18n.ts';
import type { Language, NewsItem } from '../types/news.ts';

interface ToastAlertProps {
  item: NewsItem | null;
  lang: Language;
  matchedKeyword?: string;
  onOpen: (item: NewsItem) => void;
  onDismiss: () => void;
}

export function ToastAlert({ item, lang, matchedKeyword, onOpen, onDismiss }: ToastAlertProps) {
  if (!item) return null;
  const t = COPY[lang];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm bg-[#181615] text-[#FBF9F5] dark:bg-[#F4F0E8] dark:text-[#11100F] border border-[#322D28] dark:border-[#D8D0C3] rounded-md p-4 shadow-xl animate-wire-enter"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs text-[#FCA5A5] dark:text-[#991B1B] font-medium">
          {t.toastPrefix}
          {matchedKeyword ? ` · ${t.radarMatch}: ${matchedKeyword}` : ` · ${item.source}`}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.toastDismiss}
          className="text-[#B8B0A4] hover:text-white dark:text-[#5C564F] dark:hover:text-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          onOpen(item);
          onDismiss();
        }}
        className="mt-1.5 text-left font-editorial text-[16px] leading-[1.35] font-semibold hover:underline cursor-pointer block"
      >
        {item.title}
      </button>
    </div>
  );
}

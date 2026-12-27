import { useState, type FormEvent } from 'react';
import { Search, X, ExternalLink, Loader2 } from 'lucide-react';
import { COPY, formatClock } from '../lib/i18n.ts';
import type { Language, LiveBriefResponse } from '../types/news.ts';

interface LivePulsePanelProps {
  lang: Language;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onRunLiveBrief: (query: string) => Promise<void>;
  brief: LiveBriefResponse | null;
  briefLoading: boolean;
  briefError: string | null;
  onClearBrief: () => void;
}

export function LivePulsePanel({
  lang,
  searchQuery,
  onSearchChange,
  onRunLiveBrief,
  brief,
  briefLoading,
  briefError,
  onClearBrief,
}: LivePulsePanelProps) {
  const t = COPY[lang];
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = searchQuery.trim();
    if (cleaned.length < 2) {
      setLocalError(lang === 'bn' ? 'অন্তত ২টি অক্ষর লিখুন।' : 'Enter at least 2 characters.');
      return;
    }
    setLocalError(null);
    await onRunLiveBrief(cleaned);
  };

  return (
    <section className="mb-5 pb-4 border-b border-[#E3DDD2] dark:border-[#2B2723]">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#7A7269] dark:text-[#8F877B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder={t.searchPlaceholder}
            className="w-full h-9 pl-9 pr-9 bg-white dark:bg-[#1A1816] border border-[#D8D0C3] dark:border-[#322D28] rounded-md text-[13px] text-[#181615] dark:text-[#F4F0E8] placeholder:text-[#8C8378] dark:placeholder:text-[#787066] focus:outline-none focus:border-[#991B1B] dark:focus:border-[#DC2626] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setLocalError(null);
              }}
              aria-label={t.clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#181615] dark:hover:text-[#F4F0E8] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={briefLoading}
          className="h-9 px-4 inline-flex items-center justify-center gap-1.5 bg-[#181615] hover:bg-[#312D2A] dark:bg-[#F4F0E8] dark:hover:bg-[#E0D9CD] text-[#FBF9F5] dark:text-[#11100F] text-[12.5px] font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
        >
          {briefLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{briefLoading ? t.searching : t.searchBtn}</span>
        </button>
      </form>

      {localError && (
        <p className="mt-1.5 text-[11.5px] text-[#991B1B] dark:text-[#F87171]">{localError}</p>
      )}

      {(briefLoading || briefError || brief) && (
        <div className="mt-3.5 p-4 bg-[#F4F0E8] dark:bg-[#1A1816] border border-[#E3DDD2] dark:border-[#2B2723] rounded-sm animate-wire-enter">
          <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-[#DED7CB] dark:border-[#2B2723]">
            <div>
              <h3 className="font-editorial text-[15.5px] font-semibold text-[#181615] dark:text-[#F4F0E8]">
                {t.livePulseTitle}
                {brief?.query ? `: ${brief.query}` : ''}
              </h3>
              <p className="text-[11.5px] text-[#6B635B] dark:text-[#A39B8F] mt-0.5">
                {t.livePulseHint}
                {brief?.generatedAt && (
                  <>
                    {' · '}
                    <span className="font-tabular">{formatClock(brief.generatedAt, lang)}</span>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onClearBrief}
              aria-label={t.closeDrawer}
              className="text-[#6B635B] hover:text-[#181615] dark:text-[#A39B8F] dark:hover:text-[#F4F0E8] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {briefLoading && (
            <div className="py-3.5 flex items-center gap-2.5 text-[13px] text-[#5C564F] dark:text-[#B8B0A4]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#991B1B] dark:text-[#F87171]" />
              <span>{t.instantBriefLoading}</span>
            </div>
          )}

          {briefError && !briefLoading && (
            <p className="py-3 text-[13px] text-[#991B1B] dark:text-[#F87171]">{briefError}</p>
          )}

          {brief && !briefLoading && (
            <div className="pt-3">
              <div className="space-y-2 text-[13.5px] leading-[1.62] text-[#2A2622] dark:text-[#E5DFD5] whitespace-pre-line">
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
                        <span className="truncate max-w-[220px]">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

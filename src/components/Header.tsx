import { COPY } from '../lib/i18n.ts';
import type { Language, NewsCategory } from '../types/news.ts';

interface HeaderProps {
  lang: Language;
  activeCategory: NewsCategory;
  onSelectCategory: (cat: NewsCategory) => void;
}

const NAV_KEYS: Array<Exclude<NewsCategory, 'business' | 'sports'>> = [
  'all',
  'bangladesh',
  'world',
  'tech',
  'saved',
];

export function Header({
  lang,
  activeCategory,
  onSelectCategory,
}: HeaderProps) {
  const t = COPY[lang];

  return (
    <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 dark:bg-[#11100F]/95 backdrop-blur-sm border-b border-[#E3DDD2] dark:border-[#2B2723]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className="font-editorial text-xl sm:text-[22px] font-bold tracking-tight text-[#181615] dark:text-[#F4F0E8] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B]"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-[13.5px] font-medium"
        >
          {NAV_KEYS.map((key) => {
            const isActive = activeCategory === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectCategory(key)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'text-[#991B1B] dark:text-[#F87171]'
                    : 'text-[#5C564F] hover:text-[#181615] dark:text-[#B8B0A4] dark:hover:text-[#F4F0E8]'
                }`}
              >
                {t.nav[key]}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#991B1B] dark:bg-[#DC2626]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

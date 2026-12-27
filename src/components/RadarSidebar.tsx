import { useState, type FormEvent } from 'react';
import { Plus, X, Volume2, Radio } from 'lucide-react';
import { COPY, toBanglaDigits } from '../lib/i18n.ts';
import type { AlertSettings, Language, SourceStatus } from '../types/news.ts';

interface RadarSidebarProps {
  lang: Language;
  keywords: string[];
  activeKeyword: string | null;
  onAddKeyword: (keyword: string) => void;
  onRemoveKeyword: (keyword: string) => void;
  onSelectKeyword: (keyword: string | null) => void;
  onFetchTopicFeed: (keyword: string) => void;
  alertSettings: AlertSettings;
  onUpdateAlertSettings: (patch: Partial<AlertSettings>) => void;
  onTestChime: () => void;
  onToggleBrowserAlerts: () => void;
  sources: SourceStatus[];
}

export function RadarSidebar({
  lang,
  keywords,
  activeKeyword,
  onAddKeyword,
  onRemoveKeyword,
  onSelectKeyword,
  onFetchTopicFeed,
  alertSettings,
  onUpdateAlertSettings,
  onTestChime,
  onToggleBrowserAlerts,
  sources,
}: RadarSidebarProps) {
  const t = COPY[lang];
  const [input, setInput] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned) return;
    onAddKeyword(cleaned);
    setInput('');
  };

  const healthyCount = sources.filter((s) => s.ok).length;

  return (
    <aside className="space-y-5">
      {/* Personal Keyword Radar */}
      <section className="pb-5 border-b border-[#E3DDD2] dark:border-[#2B2723]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h3 className="font-editorial text-[16px] font-semibold text-[#181615] dark:text-[#F4F0E8]">
            {t.radarTitle}
          </h3>
          {activeKeyword && (
            <button
              type="button"
              onClick={() => onSelectKeyword(null)}
              className="text-[11.5px] font-medium text-[#991B1B] hover:underline dark:text-[#F87171] cursor-pointer"
            >
              {t.radarAllBtn}
            </button>
          )}
        </div>
        <p className="text-[12px] leading-[1.5] text-[#5C564F] dark:text-[#B8B0A4] mb-3">
          {t.radarSubtitle}
        </p>

        <form onSubmit={handleSubmit} className="flex gap-1.5 mb-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.radarPlaceholder}
            maxLength={40}
            className="flex-1 min-w-0 h-8 px-2.5 bg-white dark:bg-[#1A1816] border border-[#D8D0C3] dark:border-[#322D28] rounded-sm text-[12.5px] text-[#181615] dark:text-[#F4F0E8] placeholder:text-[#8C8378] dark:placeholder:text-[#787066] focus:outline-none focus:border-[#991B1B] dark:focus:border-[#DC2626]"
          />
          <button
            type="submit"
            className="h-8 px-2.5 inline-flex items-center gap-1 bg-[#181615] hover:bg-[#312D2A] dark:bg-[#F4F0E8] dark:hover:bg-[#E0D9CD] text-[#FBF9F5] dark:text-[#11100F] text-[12px] font-medium rounded-sm shrink-0 cursor-pointer transition-colors"
            aria-label={t.radarAdd}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.radarAdd}</span>
          </button>
        </form>

        {keywords.length === 0 ? (
          <p className="text-[11.5px] text-[#7A7269] dark:text-[#8F877B]">{t.radarEmpty}</p>
        ) : (
          <ul className="divide-y divide-[#ECE6DB] dark:divide-[#24201C]">
            {keywords.map((kw) => {
              const isSelected = activeKeyword === kw;
              return (
                <li key={kw} className="py-1.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectKeyword(isSelected ? null : kw)}
                    className={`text-left text-[13px] font-medium truncate cursor-pointer transition-colors ${
                      isSelected
                        ? 'text-[#991B1B] dark:text-[#F87171]'
                        : 'text-[#2B2723] hover:text-[#991B1B] dark:text-[#E0D9CD] dark:hover:text-[#FCA5A5]'
                    }`}
                  >
                    {kw}
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onFetchTopicFeed(kw)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#6B635B] hover:text-[#181615] dark:text-[#A39B8F] dark:hover:text-[#F4F0E8] cursor-pointer"
                      title={t.radarFeedBtn}
                    >
                      <Radio className="w-3 h-3" />
                      <span>{t.radarFeedBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveKeyword(kw)}
                      aria-label={`Remove ${kw}`}
                      className="text-[#8C8378] hover:text-[#991B1B] dark:hover:text-[#F87171] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Alert Controls */}
      <section className="pb-5 border-b border-[#E3DDD2] dark:border-[#2B2723]">
        <h3 className="font-editorial text-[16px] font-semibold text-[#181615] dark:text-[#F4F0E8] mb-3">
          {t.alertControlsTitle}
        </h3>

        <div className="space-y-2.5 text-[12.5px]">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-[#3B3631] dark:text-[#DDD6C9]">{t.browserAlertLabel}</span>
            <input
              type="checkbox"
              checked={alertSettings.browserNotifications}
              onChange={onToggleBrowserAlerts}
              className="w-3.5 h-3.5 accent-[#991B1B] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-[#3B3631] dark:text-[#DDD6C9]">{t.soundAlertLabel}</span>
            <input
              type="checkbox"
              checked={alertSettings.soundEnabled}
              onChange={(e) => onUpdateAlertSettings({ soundEnabled: e.target.checked })}
              className="w-3.5 h-3.5 accent-[#991B1B] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-[#3B3631] dark:text-[#DDD6C9]">{t.watchlistOnlyLabel}</span>
            <input
              type="checkbox"
              checked={alertSettings.onlyWatchlistAlerts}
              onChange={(e) => onUpdateAlertSettings({ onlyWatchlistAlerts: e.target.checked })}
              className="w-3.5 h-3.5 accent-[#991B1B] cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={onTestChime}
            className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#991B1B] hover:underline dark:text-[#F87171] cursor-pointer"
          >
            <Volume2 className="w-3 h-3" />
            <span>{t.testChime}</span>
          </button>
        </div>
      </section>

      {/* Archival Wire Visual & Connected Sources */}
      <section>
        <div className="overflow-hidden rounded-sm mb-3 bg-[#ECE7DE] dark:bg-[#1E1B18]">
          <img
            src="/src/assets/images/editorial_global_wire_1798378616226.jpg"
            alt={t.activeFeedsTitle}
            className="w-full h-24 object-cover opacity-90 dark:opacity-75"
          />
        </div>

        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <h3 className="font-editorial text-[15px] font-semibold text-[#181615] dark:text-[#F4F0E8]">
            {t.activeFeedsTitle}
          </h3>
          {sources.length > 0 && (
            <span className="text-[11px] font-tabular text-[#6B635B] dark:text-[#A39B8F]">
              {lang === 'bn'
                ? `${toBanglaDigits(healthyCount)}/${toBanglaDigits(sources.length)}${t.feedHealthSuffix}`
                : `${healthyCount}/${sources.length} ${t.feedHealthSuffix}`}
            </span>
          )}
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-1 text-[11.5px] text-[#5C564F] dark:text-[#B8B0A4]">
          {sources.map((src) => (
            <li key={src.id} className="flex items-center justify-between gap-2 py-0.5 border-b border-[#EFEAE0] dark:border-[#1E1B18]">
              <span className={`truncate ${src.ok ? 'text-[#3B3631] dark:text-[#DDD6C9]' : 'line-through opacity-55'}`}>
                {src.name}
              </span>
              <span className="font-tabular text-[11px] text-[#7A7269] dark:text-[#8F877B] shrink-0">
                {src.ok
                  ? lang === 'bn'
                    ? toBanglaDigits(src.count)
                    : src.count
                  : '—'}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}

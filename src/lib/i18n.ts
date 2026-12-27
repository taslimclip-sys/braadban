import type { Language, NewsCategory } from '../types/news.ts';

export const COPY = {
  bn: {
    brand: 'প্রথম খবর',
    nav: {
      all: 'সর্বশেষ',
      bangladesh: 'বাংলাদেশ',
      world: 'বিশ্ব',
      tech: 'প্রযুক্তি',
      saved: 'সংরক্ষিত',
    },
    categories: {
      all: 'সর্বশেষ',
      bangladesh: 'বাংলাদেশ',
      world: 'বিশ্ব',
      tech: 'প্রযুক্তি',
      business: 'অর্থনীতি',
      sports: 'খেলাধুলা',
      saved: 'সংরক্ষিত',
    } as Record<NewsCategory, string>,
    alertEnable: 'অ্যালার্ট চালু',
    alertOn: 'অ্যালার্ট সক্রিয়',
    editionLabel: 'তাৎক্ষণিক সংবাদ তার',
    liveStream: 'সরাসরি সংযুক্ত',
    connecting: 'সংযোগ হচ্ছে',
    nextSync: 'পরবর্তী যাচাই',
    sec: 'সে.',
    syncNow: 'এখনই আনুন',
    syncing: 'আনা হচ্ছে…',
    leadKicker: 'সবার আগে ব্রেকিং',
    radarMatch: 'রাডার মিল',
    newLabel: 'নতুন',
    breakingLabel: 'ব্রেকিং',
    unreadBanner: (n: number) => `${toBanglaDigits(n)}টি নতুন খবর এসেছে — দেখতে ক্লিক করুন`,
    searchPlaceholder: 'যেকোনো বিষয় লিখে তাৎক্ষণিক খবর খুঁজুন (যেমন: ক্রিকেট, ঢাকা, AI)',
    searchBtn: 'তাৎক্ষণিক ব্রিফ',
    searching: 'খোঁজা হচ্ছে…',
    clearSearch: 'মুছুন',
    livePulseTitle: 'তাৎক্ষণিক ওয়েব ব্রিফিং',
    livePulseHint: 'রিয়েল-টাইম সার্চ থেকে সংগৃহীত',
    sourcesLabel: 'তথ্যসূত্র',
    radarTitle: 'আমার রাডার',
    radarSubtitle: 'যেসব বিষয়ের খবর সবার আগে চান, সেগুলো যোগ করুন।',
    radarPlaceholder: 'কীওয়ার্ড লিখুন (যেমন: বাংলাদেশ, বিটকয়েন)',
    radarAdd: 'যোগ করুন',
    radarEmpty: 'এখনো কোনো রাডার শব্দ যোগ করা হয়নি।',
    radarFeedBtn: 'লাইভ ফিড',
    radarAllBtn: 'সব খবর',
    alertControlsTitle: 'তাৎক্ষণিক সতর্কতা',
    browserAlertLabel: 'ব্রাউজার নোটিফিকেশন',
    soundAlertLabel: 'নতুন খবরে শব্দের সতর্কতা',
    watchlistOnlyLabel: 'শুধু রাডার শব্দে অ্যালার্ট দিন',
    testChime: 'শব্দ পরীক্ষা',
    activeFeedsTitle: 'সক্রিয় সংবাদ উৎস',
    feedHealthSuffix: 'টি সক্রিয়',
    readOriginal: 'মূল সংবাদ পড়ুন',
    saveStory: 'সংরক্ষণ',
    savedStory: 'সংরক্ষিত',
    copyLink: 'লিংক কপি',
    copied: 'কপি হয়েছে',
    instantBriefBtn: 'সংক্ষিপ্ত ব্রিফ তৈরি করুন',
    instantBriefLoading: 'সর্বশেষ তথ্য যাচাই করে ব্রিফ তৈরি হচ্ছে…',
    instantBriefTitle: 'সংক্ষিপ্ত সংবাদ ব্রিফ',
    noSummary: 'বিস্তারিত জানতে মূল সংবাদের লিংকে ক্লিক করুন অথবা নিচের সংক্ষিপ্ত ব্রিফ দেখুন।',
    emptySaved: 'আপনি এখনো কোনো সংবাদ সংরক্ষণ করেননি। যেকোনো খবরের পাশে সংরক্ষণ বাটনে ক্লিক করে এখানে রাখতে পারেন।',
    emptySearch: 'এই শব্দে এখনো কোনো সংবাদ পাওয়া যায়নি। উপরের "তাৎক্ষণিক ব্রিফ" বাটনে ক্লিক করে লাইভ ওয়েব থেকে খুঁজুন।',
    loadingWire: 'বিশ্বস্ত উৎস থেকে সর্বশেষ সংবাদ আনা হচ্ছে…',
    toastDismiss: 'বন্ধ করুন',
    toastPrefix: 'এইমাত্র এসেছে',
    closeDrawer: 'বন্ধ করুন',
    publishedLabel: 'প্রকাশিত',
    receivedLabel: 'আমাদের তারে এসেছে',
    sourceLabel: 'উৎস',
    categoryFilterLabel: 'বিভাগ',
    themeDark: 'রাতের মোড',
    themeLight: 'দিনের মোড',
    allStoriesHeading: 'সর্বশেষ সংবাদের ধারা',
    radarFilterActive: 'রাডার ফিল্টার চালু:',
    footerNote: 'বিশ্বস্ত বাংলাদেশ ও আন্তর্জাতিক সংবাদ উৎস থেকে প্রতি ৪০ সেকেন্ডে স্বয়ংক্রিয়ভাবে হালনাগাদ হয়।',
    notificationBlocked: 'ব্রাউজারে নোটিফিকেশন ব্লক করা আছে। ব্রাউজার সেটিংস থেকে অনুমতি দিন।',
    notificationUnsupported: 'এই ব্রাউজারে পুশ নোটিফিকেশন সমর্থিত নয়; শব্দ সতর্কতা চালু থাকবে।',
    notificationWelcomeTitle: 'প্রথম খবর — অ্যালার্ট চালু হয়েছে',
    notificationWelcomeBody: 'নতুন ব্রেকিং নিউজ এলেই আপনাকে সবার আগে জানানো হবে।',
  },
  en: {
    brand: 'Prothom Khobor',
    nav: {
      all: 'Latest',
      bangladesh: 'Bangladesh',
      world: 'World',
      tech: 'Tech',
      saved: 'Saved',
    },
    categories: {
      all: 'Latest',
      bangladesh: 'Bangladesh',
      world: 'World',
      tech: 'Technology',
      business: 'Business',
      sports: 'Sports',
      saved: 'Saved',
    } as Record<NewsCategory, string>,
    alertEnable: 'Enable Alerts',
    alertOn: 'Alerts Active',
    editionLabel: 'Live Breaking Wire',
    liveStream: 'Connected',
    connecting: 'Connecting',
    nextSync: 'Next check',
    sec: 's',
    syncNow: 'Refresh Now',
    syncing: 'Syncing…',
    leadKicker: 'First on the Wire',
    radarMatch: 'Radar Match',
    newLabel: 'New',
    breakingLabel: 'Breaking',
    unreadBanner: (n: number) => `${n} new ${n === 1 ? 'story' : 'stories'} arrived — click to load`,
    searchPlaceholder: 'Ask for the latest news on any topic (e.g., Bangladesh cricket, AI)',
    searchBtn: 'Live Brief',
    searching: 'Searching…',
    clearSearch: 'Clear',
    livePulseTitle: 'Live Grounded Brief',
    livePulseHint: 'Pulled from real-time web search',
    sourcesLabel: 'Sources',
    radarTitle: 'My Radar',
    radarSubtitle: 'Track keywords and topics to hear about them first.',
    radarPlaceholder: 'Add keyword (e.g., Dhaka, AI, Gold)',
    radarAdd: 'Add',
    radarEmpty: 'No radar keywords added yet.',
    radarFeedBtn: 'Live feed',
    radarAllBtn: 'All stories',
    alertControlsTitle: 'Instant Alerts',
    browserAlertLabel: 'Browser notifications',
    soundAlertLabel: 'Sound chime on new stories',
    watchlistOnlyLabel: 'Alert only on radar matches',
    testChime: 'Test Chime',
    activeFeedsTitle: 'Connected Sources',
    feedHealthSuffix: 'active',
    readOriginal: 'Read Original Story',
    saveStory: 'Save',
    savedStory: 'Saved',
    copyLink: 'Copy Link',
    copied: 'Copied',
    instantBriefBtn: 'Generate Instant Brief',
    instantBriefLoading: 'Checking live coverage and summarizing…',
    instantBriefTitle: 'Instant News Brief',
    noSummary: 'Open the original publisher link for full coverage, or generate an instant brief below.',
    emptySaved: 'No saved stories yet. Click Save on any headline to keep it here.',
    emptySearch: 'No matching stories on the current wire. Click "Live Brief" above to search the live web.',
    loadingWire: 'Syncing the latest dispatches from trusted newsrooms…',
    toastDismiss: 'Dismiss',
    toastPrefix: 'Just arrived',
    closeDrawer: 'Close',
    publishedLabel: 'Published',
    receivedLabel: 'Wire received',
    sourceLabel: 'Source',
    categoryFilterLabel: 'Section',
    themeDark: 'Dark mode',
    themeLight: 'Light mode',
    allStoriesHeading: 'Latest Dispatches',
    radarFilterActive: 'Radar filter:',
    footerNote: 'Automatically checks trusted Bangladesh and international news wires every 40 seconds.',
    notificationBlocked: 'Notifications are blocked in your browser. Please allow them in site settings.',
    notificationUnsupported: 'Push notifications are unavailable in this browser; sound alerts remain active.',
    notificationWelcomeTitle: 'Prothom Khobor — Alerts Active',
    notificationWelcomeBody: 'You will be notified immediately when breaking news arrives.',
  },
} as const;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatRelativeTime(isoDate: string, lang: Language): string {
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));

  if (diffSec < 45) {
    return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  }
  if (diffSec < 3600) {
    const mins = Math.floor(diffSec / 60);
    return lang === 'bn' ? `${toBanglaDigits(mins)} মিনিট আগে` : `${mins}m ago`;
  }
  if (diffSec < 86400) {
    const hours = Math.floor(diffSec / 3600);
    return lang === 'bn' ? `${toBanglaDigits(hours)} ঘণ্টা আগে` : `${hours}h ago`;
  }
  const days = Math.floor(diffSec / 86400);
  return lang === 'bn' ? `${toBanglaDigits(days)} দিন আগে` : `${days}d ago`;
}

export function formatClock(isoDate: string, lang: Language): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateHeader(lang: Language): string {
  return new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

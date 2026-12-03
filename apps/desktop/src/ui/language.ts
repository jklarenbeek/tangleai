/**
 * The language the desktop app speaks: the first of the person's languages
 * (the WebView's `navigator.languages`, or a `?lang=` the address names) that
 * a pack exists for, matched exactly and then by its base language; English
 * otherwise. Arabic and Urdu are written right to left.
 */
export const DESKTOP_LANGUAGES = ['en', 'ar', 'bn', 'de', 'es', 'et', 'fr', 'hi', 'hu', 'ja', 'ko', 'nl', 'pt', 'ru', 'ta', 'tr', 'ur', 'zh-TW'] as const;
export type DesktopLanguage = typeof DESKTOP_LANGUAGES[number];
const RTL = new Set<string>(['ar', 'ur']);

/** The first wanted language a pack exists for; Chinese without a script or region reads Traditional only when it says so. */
export function pickLanguage(wanted: readonly string[]): DesktopLanguage {
  const known = new Map(DESKTOP_LANGUAGES.map(lang => [lang.toLowerCase(), lang]));
  for (const raw of wanted) {
    const tag = String(raw ?? '').trim().toLowerCase();
    if (!tag) continue;
    if (known.has(tag)) return known.get(tag)!;
    if (/^zh-(tw|hk|mo|hant)/.test(tag)) return 'zh-TW';
    const base = tag.split('-')[0];
    if (base !== 'zh' && known.has(base)) return known.get(base)!;
  }
  return 'en';
}

export const directionOf = (lang: string): 'ltr' | 'rtl' => RTL.has(lang.split('-')[0]) ? 'rtl' : 'ltr';

/**
 * The languages the product offers, and the rules that decide which one is used.
 *
 * English is the source. Every other language is a translation of it.
 *
 * `dir` is not cosmetic: Arabic runs right to left, and the root layout puts
 * it on <html> so the browser mirrors the page, the caret and the scrollbar.
 * `intl` is the BCP-47 tag handed to Intl, which is what formats dates,
 * numbers and money in the customer's own conventions.
 */
export const LOCALES = [
  { code: "en", name: "English", dir: "ltr", intl: "en-GB" },
  { code: "es", name: "Español", dir: "ltr", intl: "es-ES" },
  { code: "fr", name: "Français", dir: "ltr", intl: "fr-FR" },
  { code: "de", name: "Deutsch", dir: "ltr", intl: "de-DE" },
  { code: "pt", name: "Português", dir: "ltr", intl: "pt-PT" },
  { code: "ar", name: "العربية", dir: "rtl", intl: "ar" },
  { code: "zh", name: "简体中文", dir: "ltr", intl: "zh-CN" },
  { code: "hi", name: "हिन्दी", dir: "ltr", intl: "hi-IN" },
  { code: "ru", name: "Русский", dir: "ltr", intl: "ru-RU" },
  { code: "ja", name: "日本語", dir: "ltr", intl: "ja-JP" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export type Dir = "ltr" | "rtl";

/** The language the product is written in, and the fallback for every other. */
export const SOURCE: Locale = "en";

/** Where the choice is remembered. Not httpOnly: the switcher writes it. */
export const LOCALE_COOKIE = "cdc_locale";
/** A second copy for reloads where the cookie is unavailable. */
export const LOCALE_STORAGE = "cdc_locale";

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((locale) => locale.code === value);
}

/** The name of a language as its own speakers write it, never translated. */
export function localeName(code: Locale) {
  return LOCALES.find((locale) => locale.code === code)?.name ?? code;
}

export function localeDir(code: Locale): Dir {
  return LOCALES.find((locale) => locale.code === code)?.dir ?? "ltr";
}

/** The tag Intl formats with, e.g. "pt-PT" for Portuguese, "ar" for Arabic. */
export function intlLocale(code: Locale) {
  return LOCALES.find((locale) => locale.code === code)?.intl ?? code;
}

/**
 * What to use when the customer has not chosen. Their browser's own
 * preference, matched on the language rather than the region: `pt-BR`
 * lands on `pt`, and `zh-TW` on Simplified Chinese because it is the only
 * Chinese there is. A region we do not ship is a worse match than the
 * language we do.
 */
export function fromBrowser(tags: readonly string[]): Locale | null {
  for (const tag of tags) {
    if (isLocale(tag)) return tag;
    const language = tag.split("-")[0]?.toLowerCase();
    const match = LOCALES.find(
      (locale) => locale.code.toLowerCase() === language,
    );
    if (match) return match.code;
  }
  return null;
}

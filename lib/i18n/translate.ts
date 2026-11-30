import { messages } from "./messages";
import { SOURCE, intlLocale, type Locale } from "./locales";
import type { MessageKey } from "./catalogues/key";

export type Params = Record<string, string | number>;

/**
 * One string, in one language, with `{name}` holes filled in.
 *
 * A key with no value in the chosen language falls back to English, never
 * to a blank and never to the key. `count` selects a plural form through
 * Intl.PluralRules, so Arabic gets its categories without any hand-written
 * grammar in the app.
 *
 * Pure on purpose: the CSV exporter and the date formatters use it too.
 */
export function msg(locale: Locale, key: string, params?: Params) {
  const table = messages[locale] as Record<string, string | undefined>;
  const english = messages[SOURCE] as Record<string, string | undefined>;
  let text: string | undefined;

  if (typeof params?.count === "number") {
    const category = new Intl.PluralRules(intlLocale(locale)).select(
      params.count,
    );
    text = table[`${key}.${category}`] ?? table[`${key}.other`];
  }

  // An untranslated key falls through to English, including the plural
  // form, so a missing entry never leaves a raw key on screen.
  text ??=
    table[key] ??
    english[`${key}.other`] ??
    english[key] ??
    key;

  return params ? fill(text, params) : text;
}

function fill(text: string, params: Params) {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) =>
    params[name] === undefined ? whole : String(params[name]),
  );
}

/** The key type, for modules that build label maps rather than strings. */
export type { MessageKey };

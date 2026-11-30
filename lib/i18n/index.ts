"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  LOCALE_COOKIE,
  LOCALE_STORAGE,
  SOURCE,
  fromBrowser,
  isLocale,
  localeDir,
  type Locale,
} from "./locales";
import { messages } from "./messages";
import { msg, type Params } from "./translate";
import {
  currentLocale,
  notifyLocale,
  setCurrentLocale,
  subscribeLocale,
} from "./store";

export * from "./locales";
export { msg } from "./translate";
export type { Params } from "./translate";

/**
 * Whether a language has a value for every English key. Part-translated
 * catalogues are allowed — missing entries fall back to English at
 * runtime — so this reports completeness, not whether the language works.
 */
export function isReady(locale: Locale) {
  const known = messages[locale] as Record<string, string | undefined>;
  return Object.keys(messages[SOURCE]).every((key) => Boolean(known[key]));
}

/**
 * The chosen language, remembered in localStorage and mirrored into a
 * cookie so a server render could read it later.
 *
 * Read through `useSyncExternalStore` rather than from state in an
 * effect, so the server renders English and the browser corrects it in
 * the same commit as hydration. The cost is one frame of English for
 * someone who has chosen Arabic, which is the price of not reading
 * storage in the root layout and turning every page dynamic.
 */
let chosen: Locale | null = null;
/** True once the customer picks a language on this device. */
let explicit = false;

function read(): Locale {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE);
    if (isLocale(stored)) return stored;
  } catch {
    /* Private mode can refuse storage; the cookie and browser still work. */
  }

  const match = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${LOCALE_COOKIE}=`));
  const cookie = match?.slice(LOCALE_COOKIE.length + 1);
  if (isLocale(decodeURIComponent(cookie ?? ""))) {
    return decodeURIComponent(cookie!) as Locale;
  }

  return (
    fromBrowser(
      navigator.languages?.length ? navigator.languages : [navigator.language],
    ) ?? SOURCE
  );
}

function snapshot() {
  return (chosen ??= read());
}

function serverSnapshot(): Locale {
  return SOURCE;
}

function write(next: Locale) {
  try {
    localStorage.setItem(LOCALE_STORAGE, next);
  } catch {
    /* The cookie below is the fallback. */
  }
  document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
}

/**
 * Choose a language. Written to storage, applied to <html> and announced
 * on a window event so the signed-in shell can mirror it to the profile
 * without the i18n layer knowing the API exists.
 */
export function setLocale(next: Locale) {
  if (!isLocale(next)) return;
  explicit = true;
  write(next);
  chosen = next;
  setCurrentLocale(next);
  notifyLocale();
  window.dispatchEvent(
    new CustomEvent("cdc:locale", { detail: next }),
  );
}

/**
 * Adopt the language saved on the account, for a customer on a new
 * device. A choice made on this device wins, so signing in never
 * overrides the switcher under the customer's hand.
 */
export function adoptProfileLocale(next: unknown) {
  if (explicit || !isLocale(next) || next === snapshot()) return;
  write(next);
  chosen = next;
  setCurrentLocale(next);
  notifyLocale();
}

/** Keep the formatters in step before the first paint, in the browser only. */
if (typeof window !== "undefined") setCurrentLocale(snapshot());

export function useLocale(): Locale {
  const locale = useSyncExternalStore(
    subscribeLocale,
    snapshot,
    serverSnapshot,
  );

  // Screen readers take pronunciation from `lang`; `dir` is what actually
  // mirrors the layout for Arabic.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeDir(locale);
    setCurrentLocale(locale);
  }, [locale]);

  return locale;
}

/** The translator, for a component. `t("nav.home")`, or `t("shell.unread")`. */
export function useT() {
  const locale = useLocale();
  return useCallback(
    (key: string, params?: Params) => msg(locale, key, params),
    [locale],
  );
}

/** Re-render this component when the language changes, without a label. */
export function useFormatLocale() {
  useLocale();
  return currentLocale();
}

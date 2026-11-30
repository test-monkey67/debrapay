import { SOURCE, type Locale } from "./locales";

/**
 * The chosen language, held outside React so the formatters in
 * `lib/bank/format.ts` can read it without subscribing to anything.
 *
 * The store notifies; `useLocale` is the one component hook that listens.
 * A screen re-renders on a switch only if it reads the language — which is
 * every screen that shows a label or a formatted figure.
 */
let current: Locale = SOURCE;

export function currentLocale(): Locale {
  return current;
}

export function setCurrentLocale(next: Locale) {
  current = next;
}

const listeners = new Set<() => void>();

export function subscribeLocale(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyLocale() {
  for (const listener of listeners) listener();
}

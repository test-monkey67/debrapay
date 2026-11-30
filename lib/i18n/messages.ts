import { ar } from "./catalogues/ar";
import { de } from "./catalogues/de";
import { en } from "./catalogues/en";
import { es } from "./catalogues/es";
import { fr } from "./catalogues/fr";
import { hi } from "./catalogues/hi";
import { ja } from "./catalogues/ja";
import { pt } from "./catalogues/pt";
import { ru } from "./catalogues/ru";
import { zh } from "./catalogues/zh";
import type { MessageKey } from "./catalogues/key";
import type { Locale } from "./locales";

export type { MessageKey } from "./catalogues/key";

/**
 * One file per language, merged here. The English file is the source and
 * its keys are the contract; every other file is typed against it. A key
 * that has no translation yet falls back to the English value at runtime,
 * so a missing translation never shows a raw key on screen.
 *
 * Plurals live beside their key as `key.one`, `key.other` and, where the
 * language needs them, `key.zero`, `key.two`, `key.few`, `key.many`. The
 * form is chosen with Intl.PluralRules — see `msg` in ./index.ts.
 */
export const messages = {
  en,
  es,
  fr,
  de,
  pt,
  ar,
  zh,
  hi,
  ru,
  ja,
} satisfies Record<Locale, Partial<Record<MessageKey, string>>>;

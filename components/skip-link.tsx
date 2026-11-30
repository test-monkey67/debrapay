"use client";

import { useT } from "@/lib/i18n";

/**
 * The first tab stop on every page. It has to be a client component of its
 * own because the root layout is a server component and the words have to
 * come from the catalogue like every other visible string.
 */
export function SkipLink() {
  const t = useT();

  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-canvas"
    >
      {t("shell.skip")}
    </a>
  );
}

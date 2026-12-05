"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

/**
 * The Debrapay wordmark: a rounded monogram and the name in the bold
 * geometric face, with the accent held in the full stop. Type-led, so it
 * stays crisp at any size and needs no asset.
 */
export function Wordmark({
  className = "",
  tone = "ink",
}: {
  className?: string;
  tone?: "ink" | "canvas";
}) {
  const t = useT();
  const color = tone === "canvas" ? "text-canvas" : "text-ink";

  return (
    <Link
      href="/"
      aria-label={t("site.brandHome")}
      className={`group inline-flex items-center gap-2 text-[clamp(1.15rem,1.02rem+0.43vw,1.35rem)] font-extrabold tracking-[-0.045em] transition-opacity duration-200 hover:opacity-80 ${color} ${className}`}
    >
      <span
        aria-hidden="true"
        className="relative inline-flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-ink text-canvas transition-transform duration-300 ease-out-strong group-hover:rotate-[-6deg]"
      >
        <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
          <path
            d="M2.6 2.2h4.1a5.3 5.3 0 0 1 0 10.6H2.6V2.2Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="11.4" cy="10.9" r="1.9" fill="var(--color-accent)" />
        </svg>
      </span>
      <span className="whitespace-nowrap">
        debrapay
        <span className="text-accent-deep transition-colors duration-200 group-hover:text-ink">
          .
        </span>
      </span>
    </Link>
  );
}

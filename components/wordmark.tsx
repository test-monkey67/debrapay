"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

/**
 * The Debrapay logo: the paired-block mark and the name as one drawing.
 *
 * Two files carry it, both with a transparent ground: the ink one for the
 * light pages, the canvas one for the dark footer. The name is also the
 * link's accessible label, so the drawing is decorative here.
 */
export function Wordmark({
  className = "",
  tone = "ink",
  href = "/",
  imgClassName = "h-[19px] w-auto sm:h-[22px]",
  label,
}: {
  className?: string;
  tone?: "ink" | "canvas";
  /** Where the mark leads. Online banking sends it to the dashboard. */
  href?: string;
  imgClassName?: string;
  label?: string;
}) {
  const t = useT();

  return (
    <Link
      href={href}
      aria-label={label ?? t("site.brandHome")}
      className={`inline-flex shrink-0 items-center transition-opacity duration-200 hover:opacity-80 ${className}`}
    >
      <img
        src={
          tone === "canvas"
            ? "/images/logo-canvas.png"
            : "/images/logo-ink.png"
        }
        alt=""
        width={1200}
        height={182}
        className={imgClassName}
      />
    </Link>
  );
}

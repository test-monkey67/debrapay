"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";

/** The Caixa de Crédito wordmark, type only and no symbol. */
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
      className={`inline-flex items-center text-[clamp(1.125rem,1.02rem+0.43vw,1.3rem)] font-medium tracking-[-0.03em] transition-colors duration-200 hover:text-coral-deep ${color} ${className}`}
    >
      Caixa de Crédito
    </Link>
  );
}

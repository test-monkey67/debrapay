"use client";

import { useT } from "@/lib/i18n";

/**
 * The Caixa de Crédito debit card, drawn in CSS rather than shipped as an image,
 * so it stays crisp, themable, and costs no bytes. Swap for a rendered
 * PNG/3D asset when the industrial design is signed off (see ASSETS.md).
 */
export function CardMock({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <div
      aria-hidden="true"
      className={`relative aspect-[1.586/1] w-full max-w-[26rem] overflow-hidden rounded-[1.4rem] ${className}`}
      style={{
        background:
          "linear-gradient(145deg, #ff8f57 0%, #ff7a45 38%, #e2542a 72%, #0f2136 100%)",
      }}
    >
      {/* Soft sheen */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(120% 90% at 78% 8%, rgba(255,249,245,0.34) 0%, rgba(255,249,245,0) 55%)",
        }}
      />
      {/* Valley motif, echoing the name */}
      <svg
        viewBox="0 0 400 252"
        className="absolute inset-0 h-full w-full opacity-[0.18]"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M-20 200L120 96l80 62 90-92 130 84"
          stroke="#FFF9F5"
          strokeWidth="1.5"
        />
        <path
          d="M-20 232L120 128l80 62 90-92 130 84"
          stroke="#FFF9F5"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative flex h-full flex-col justify-between p-6">
        <div className="flex items-start justify-between">
          <span className="text-[1.05rem] font-medium tracking-[-0.02em] text-ink">
            Caixa de Crédito
          </span>
          <span className="text-[0.7rem] uppercase tracking-[0.16em] text-ink/60">
            {t("card.mock.debit")}
          </span>
        </div>

        {/* Chip */}
        <div
          className="h-9 w-12 rounded-md"
          style={{
            background:
              "linear-gradient(135deg, #f7e2bd 0%, #d9ac63 45%, #f7e2bd 100%)",
          }}
        />

        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="tnum text-[0.95rem] tracking-[0.14em] text-canvas">
              4821 6640 0293 5517
            </p>
            <p className="mt-2 text-[0.75rem] uppercase tracking-[0.1em] text-canvas/70">
              A. Whitlock
            </p>
          </div>
          <p className="tnum text-[0.75rem] text-canvas/70">09/31</p>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useT } from "@/lib/i18n";

/**
 * The Debrapay debit card, drawn in CSS rather than shipped as an image,
 * so it stays crisp, themable, and costs no bytes. Swap for a rendered
 * PNG/3D asset when the industrial design is signed off (see ASSETS.md).
 */
export function CardMock({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <div
      aria-hidden="true"
      className={`group/card relative aspect-[1.586/1] w-full max-w-[26rem] overflow-hidden rounded-[1.6rem] text-canvas shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)] transition-transform duration-500 ease-out-soft hover:rotate-0 ${className}`}
      style={{
        background:
          "linear-gradient(145deg, #2a2a31 0%, #121218 42%, #0b0b0f 100%)",
      }}
    >
      {/* Lime light from the top-right, the card's only colour */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(90% 120% at 88% -10%, rgba(201,242,77,0.5) 0%, rgba(201,242,77,0.08) 38%, rgba(201,242,77,0) 70%)",
        }}
      />
      {/* Fine contour lines, echoing the valley mark */}
      <svg
        viewBox="0 0 400 252"
        className="absolute inset-0 h-full w-full opacity-[0.16]"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M-20 210L110 92l90 70 92-100 128 88"
          stroke="#FFFFFF"
          strokeWidth="1"
        />
        <path
          d="M-20 238L110 120l90 70 92-100 128 88"
          stroke="#FFFFFF"
          strokeWidth="1"
        />
        <path
          d="M-20 266L110 148l90 70 92-100 128 88"
          stroke="#FFFFFF"
          strokeWidth="1"
        />
      </svg>

      <div className="relative flex h-full flex-col justify-between p-6 sm:p-7">
        <div className="flex items-start justify-between">
          <span className="flex items-center gap-1.5 text-[1.02rem] font-extrabold tracking-[-0.04em]">
            <span className="inline-flex size-5 items-center justify-center rounded-[6px] bg-accent text-white">
              <svg width="11" height="11" viewBox="0 0 15 15" fill="none">
                <path
                  d="M3 2.4h3.7a5 5 0 0 1 0 10H3v-10Z"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            debrapay
          </span>
          <span className="text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-canvas/55">
            {t("card.mock.debit")}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Contactless mark */}
          <svg
            width="18"
            height="18"
            viewBox="0 0 20 20"
            fill="none"
            className="text-canvas/60"
          >
            <path
              d="M6 5.5a6 6 0 0 1 0 9M9.5 3.5a10 10 0 0 1 0 13M3 7.5a3 3 0 0 1 0 5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          {/* Chip */}
          <div
            className="h-8 w-11 rounded-md"
            style={{
              background:
                "linear-gradient(135deg, #f2f7c8 0%, #a9c25a 45%, #e8f3b0 100%)",
            }}
          />
        </div>

        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="tnum text-[0.95rem] tracking-[0.16em] text-canvas/90">
              4821 6640 0293 5517
            </p>
            <p className="mt-2 text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-canvas/55">
              A. Whitlock
            </p>
          </div>
          <p className="tnum text-[0.75rem] text-canvas/55">09/31</p>
        </div>
      </div>
    </div>
  );
}

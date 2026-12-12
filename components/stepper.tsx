"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { images } from "@/lib/images";
import { useT } from "@/lib/i18n";
import { CardMock } from "./card-mock";

export type Step = {
  title: string;
  body: string;
  media: ReactNode;
};

/**
 * Numbered steps paired with a media panel that follows the open step.
 *
 * Only the open step shows its description, so the list stays scannable and
 * the eye has one place to land. It advances on its own, which is what makes
 * the panel worth looking at, but the advance stops on hover, on focus,
 * while the tab is hidden, and completely under prefers-reduced-motion.
 * There is a pause control either way.
 */
export function Stepper({
  steps,
  intervalMs = 6000,
}: {
  steps: Step[];
  intervalMs?: number;
}) {
  const [open, setOpen] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const t = useT();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      setPlaying(false);
      return;
    }
    if (!playing || held) return;
    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setOpen((i) => (i + 1) % steps.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [playing, held, intervalMs, steps.length]);

  return (
    <div
      className="grid items-start gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <ol className="flex flex-col gap-3">
        {steps.map((step, i) => {
          const isOpen = i === open;
          return (
            <li key={step.title}>
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-expanded={isOpen}
                className={`flex w-full gap-5 rounded-card px-6 py-5 text-left transition-colors duration-300 ease-out-soft ${
                  isOpen ? "bg-lifted" : "hover:bg-lifted/60"
                }`}
              >
                <span
                  className={`tnum shrink-0 text-2xl leading-none transition-colors ${
                    isOpen ? "text-accent-deep" : "text-slate"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-h3">{step.title}</span>
                  {/* Height is animated, not display, so the panel does not
                      jump as the open step changes. */}
                  <span
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out-soft ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <span className="overflow-hidden">
                      <span className="block pt-2 text-slate">{step.body}</span>
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}

        <li className="mt-2 flex items-center gap-3 px-6">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? t("stepper.pause") : t("stepper.play")}
            className="inline-flex size-9 items-center justify-center rounded-full border border-ink/20 transition-colors hover:border-ink hover:bg-ink hover:text-canvas"
          >
            {playing ? (
              <svg
                width="10"
                height="10"
                viewBox="0 0 12 12"
                aria-hidden="true"
              >
                <rect x="1.5" y="1" width="3" height="10" fill="currentColor" />
                <rect x="7.5" y="1" width="3" height="10" fill="currentColor" />
              </svg>
            ) : (
              <svg
                width="10"
                height="10"
                viewBox="0 0 12 12"
                aria-hidden="true"
              >
                <path d="M2 1l9 5-9 5z" fill="currentColor" />
              </svg>
            )}
          </button>
          <span className="tnum text-sm text-slate">
            {t("stepper.stepOf", { index: open + 1, total: steps.length })}
          </span>
        </li>
      </ol>

      {/* One frame, the panels cross-fading inside it, so nothing reflows */}
      <div className="relative isolate aspect-[4/3] w-full overflow-hidden rounded-card bg-blush">
        {steps.map((step, i) => (
          <div
            key={step.title}
            aria-hidden={i !== open}
            className={`absolute inset-0 flex items-center justify-center p-8 transition-opacity duration-500 ease-out-soft ${
              i === open ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {step.media}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---- Media panels, drawn rather than photographed --------------------
   Stock photography of "filling in a form" says nothing. These are the
   actual thing being described, cost no bytes, and restyle with the
   palette.                                                              */

export function ApplicationPanel() {
  const t = useT();
  return (
    <div className="w-full max-w-sm rounded-[1.4rem] bg-lifted p-6">
      <p className="eyebrow text-accent-deep">{t("stepper.aboutYou")}</p>
      <div className="mt-5 flex flex-col gap-4">
        {[
          { label: t("stepper.fullName"), value: "A. Whitlock" },
          { label: t("stepper.dateOfBirth"), value: "14 / 03 / 1994" },
          { label: t("stepper.homeAddress"), value: "18 Amwell Street" },
        ].map((field) => (
          <div key={field.label}>
            <p className="text-sm text-slate">{field.label}</p>
            <div className="mt-1.5 rounded-btn border border-line px-4 py-2.5">
              <p className="tnum">{field.value}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-pill bg-accent px-5 py-2.5 text-center font-medium text-white">
        {t("ui.continue")}
      </div>
    </div>
  );
}

export function IdCheckPanel() {
  const t = useT();
  return (
    <div className="w-full max-w-sm rounded-[1.4rem] bg-lifted p-6">
      <p className="eyebrow text-accent-deep">{t("stepper.photoId")}</p>
      <div className="mt-5 aspect-[1.586/1] rounded-[1rem] bg-canvas p-4">
        <div className="flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-sm font-medium">{t("stepper.passport")}</span>
            <span className="size-8 rounded-full bg-ink/10" />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="block h-2 w-3/4 rounded-full bg-ink/12" />
            <span className="block h-2 w-1/2 rounded-full bg-ink/12" />
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2.5">
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="9" cy="9" r="9" className="fill-accent/25" />
          <path
            d="M5.4 9.3l2.4 2.3 4.8-5"
            stroke="#486600"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="text-sm text-slate">{t("stepper.checkedIn")}</p>
      </div>
    </div>
  );
}

export function CardArrivesPanel() {
  return (
    <div className="relative isolate flex h-full w-full items-center justify-center overflow-hidden rounded-[1.4rem]">
      <Image
        src={images.postArriving.src}
        alt={images.postArriving.alt}
        width={images.postArriving.width}
        height={images.postArriving.height}
        sizes="(max-width: 1024px) 90vw, 560px"
        quality={85}
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-ink/40" />
      <CardMock className="w-[84%]" />
    </div>
  );
}

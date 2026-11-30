"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { SweepFace } from "./ui";

/**
 * A carousel built on native scroll snap rather than a transform slider.
 *
 * The track is a real scroll container, so a trackpad, a touch swipe, the
 * keyboard and a screen reader's own scrolling all work without us
 * reimplementing them. The buttons just call scrollBy.
 *
 * Autoplay carries a pause control and stops on hover, on focus, while the
 * tab is hidden, and entirely under prefers-reduced-motion. Content that
 * moves on its own and cannot be stopped fails WCAG 2.2.2.
 *
 * A slide that is off to the side is held a step back, tied to the
 * track's own scroll position rather than to any of the things that can
 * move it. That means a swipe, a trackpad, the arrow buttons and autoplay
 * all get the same behaviour without any of them knowing about it. See
 * the scroll-linked notes in globals.css.
 */
export function Carousel({
  label,
  children,
  autoplayMs = 0,
  slideClass = "w-[78%] sm:w-[46%] lg:w-[31%]",
  trackClass = "",
  controlsClass = "",
}: {
  /** Names the carousel for assistive tech, e.g. "Caixa de Crédito highlights". */
  label: string;
  children: ReactNode[];
  /** 0 disables autoplay. */
  autoplayMs?: number;
  /** Slide width per breakpoint; wider cards need their own. */
  slideClass?: string;
  /**
   * Extra classes on the track, for a caller that wants the carousel to
   * stop being one above some breakpoint. Give the track a grid and turn
   * its overflow back to visible and the same markup lays out as a plain
   * row, with no second copy of the content to keep in step or to make
   * the browser fetch the images for twice.
   */
  trackClass?: string;
  /** Extra classes on the controls, e.g. to hide them where the track
   *  no longer scrolls. */
  controlsClass?: string;
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const t = useT();
  const [playing, setPlaying] = useState(autoplayMs > 0);
  const [held, setHeld] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const step = useCallback((direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const slide = track.firstElementChild as HTMLElement | null;
    if (!slide) return;
    // Gap is part of the stride, or the track drifts out of alignment.
    const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 0;
    track.scrollBy({
      left: direction * (slide.offsetWidth + gap),
      behavior: "smooth",
    });
  }, []);

  // Disable the arrow that would do nothing.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      setAtStart(track.scrollLeft < 8);
      setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 8);
    };
    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (!autoplayMs) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) {
      setPlaying(false);
      return;
    }
    if (!playing || held) return;

    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const track = trackRef.current;
      if (!track) return;
      const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
      if (end) track.scrollTo({ left: 0, behavior: "smooth" });
      else step(1);
    }, autoplayMs);
    return () => clearInterval(id);
  }, [autoplayMs, playing, held, step]);

  /* The fill arrives as a wipe from the left, matching the buttons, and
     the chevron is redrawn on the arriving face so it recolours at the
     same edge. The disabled step fades rather than cutting, so an arrow
     reaching the end of the track goes quiet instead of blinking out. */
  const arrow =
    "sweep inline-flex size-11 items-center justify-center rounded-full border border-ink/20 [--sweep-edge:1px] [--sweep-fill:var(--color-ink)] [--sweep-ink:var(--color-canvas)] [--sweep-radius:var(--radius-pill)] transition-[opacity,transform] duration-200 ease-out-soft active:scale-95 disabled:pointer-events-none disabled:opacity-30";

  return (
    <div
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
    >
      <ul
        ref={trackRef}
        className={`flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${trackClass}`}
      >
        {children.map((slide, i) => (
          <li
            key={i}
            aria-roledescription="slide"
            aria-label={t("carousel.of", {
              index: i + 1,
              total: children.length,
            })}
            className={`slide-settle shrink-0 snap-start ${slideClass}`}
          >
            {slide}
          </li>
        ))}
      </ul>

      <div className={`mt-8 flex items-center gap-3 ${controlsClass}`}>
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={atStart}
          aria-label={t("carousel.prev")}
          className={arrow}
        >
          <Chevron direction="left" />
          <SweepFace>
            <Chevron direction="left" />
          </SweepFace>
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          disabled={atEnd}
          aria-label={t("carousel.next")}
          className={arrow}
        >
          <Chevron direction="right" />
          <SweepFace>
            <Chevron direction="right" />
          </SweepFace>
        </button>

        {autoplayMs ? (
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={
              playing ? t("carousel.pause") : t("carousel.play")
            }
            className={`${arrow} ml-1`}
          >
            <TransportGlyph playing={playing} />
            <SweepFace>
              <TransportGlyph playing={playing} />
            </SweepFace>
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Pause or play, drawn twice per button: once resting, once on the face. */
function TransportGlyph({ playing }: { playing: boolean }) {
  return playing ? (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <rect x="1.5" y="1" width="3" height="10" fill="currentColor" />
      <rect x="7.5" y="1" width="3" height="10" fill="currentColor" />
    </svg>
  ) : (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 1l9 5-9 5z" fill="currentColor" />
    </svg>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d={direction === "left" ? "M9 2L4 7l5 5" : "M5 2l5 5-5 5"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

"use client";

import { useEffect, useRef } from "react";

type Part = { text: string; serif?: boolean };

/**
 * A headline that arrives one word at a time.
 *
 * Two modes, because the same effect does a different job in the two
 * places it is used:
 *
 * `load` is for a headline already on screen when the page paints. The
 * words rise and settle on a short stagger, once, on the first frame.
 *
 * `scroll` is for headlines further down. There is no animation clock:
 * the number of lit words is read from how far the block has travelled
 * through the viewport, so the sentence is being written as the reader
 * scrolls it into view, and scrolling back shows the same thing in
 * reverse rather than replaying it.
 *
 * Only the colour changes while scrolling, never the position, because a
 * block of text that moves while it is being read is the one thing the
 * eye cannot forgive.
 *
 * Reduced motion and no scripting both get the finished sentence: the
 * words are readable before any of this runs.
 */
export function WordReveal({
  parts,
  mode = "scroll",
  className = "",
}: {
  parts: Part[];
  mode?: "load" | "scroll";
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || mode !== "scroll") return;

    const words = Array.from(
      root.querySelectorAll<HTMLElement>("[data-word]"),
    );
    if (!words.length) return;

    const light = () => words.forEach((word) => (word.dataset.lit = "true"));

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      light();
      return;
    }

    const update = () => {
      const rect = root.getBoundingClientRect();
      const height = window.innerHeight;
      /* Lit from the moment the block's top reaches 90% of the viewport
         to the moment it reaches 45%. Past that it is fully written. */
      const from = height * 0.9;
      const to = height * 0.45;
      const progress = Math.min(
        1,
        Math.max(0, (from - rect.top) / Math.max(1, from - to)),
      );
      /* The overshoot means the last words finish as the block settles
         rather than exactly as it passes the line. */
      const lit = progress * (words.length + 2);
      words.forEach((word, index) => {
        word.dataset.lit = index < lit ? "true" : "false";
      });
    };

    /* Read straight from the scroll event rather than waiting for the
       next animation frame. There are only a handful of these blocks on
       a page and each one reads a single box, so the cost of one layout
       per scroll event is smaller than the cost of the words arriving a
       frame or two behind the finger. Frames are also paused in a
       background tab, which would leave a heading stuck half-written
       when the reader comes back to it. */
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    /* A block already above the fold on load is written at once; one
       below it stays grey until it is scrolled past the trigger line. */
    update();

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [mode]);

  const words = parts.flatMap((part, partIndex) =>
    part.text
      .split(" ")
      .filter(Boolean)
      .map((word, index) => ({
        key: `${partIndex}-${index}`,
        word,
        serif: part.serif,
      })),
  );

  return (
    <span ref={ref} className={className}>
      {words.map((item, index) => (
        <span key={item.key}>
          <span
            data-word=""
            data-mode={mode}
            data-lit={mode === "load" ? "true" : "false"}
            style={
              mode === "load"
                ? ({
                    "--d": `${index * 65}ms`,
                  } as React.CSSProperties)
                : undefined
            }
            className={`word ${item.serif ? "serif" : ""}`}
          >
            {item.word}
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

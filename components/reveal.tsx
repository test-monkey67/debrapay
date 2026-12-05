"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

/**
 * True once the element has been scrolled into view, and true straight
 * away wherever waiting would be wrong: a stated preference for reduced
 * motion, or a browser with no IntersectionObserver. Nothing on the site
 * is only legible after an animation has run.
 *
 * The margin pushes the trigger line *below* the fold rather than above
 * it, so a block starts its entrance shortly before it is on screen and
 * is settled by the time it is being read. Pulling the line up inside the
 * viewport instead, which is the more obvious way round, means a quick
 * flick lands on a screen of things that have not begun yet: with whole
 * sections revealing together, that is a blank page for a beat.
 *
 * Threshold stays at 0 rather than a fraction. A section taller than the
 * viewport can never reach a meaningful ratio, and would sit hidden for
 * good.
 */
export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      setInView(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        /* `top < 0` catches a section that was skipped over: a long jump
           down the page, an in-page anchor or a restored scroll position
           can put an element above the viewport before the observer ever
           reports it as intersecting. Without this it would stay in its
           closed state for good, leaving a blank band on the page. */
        if (
          entries.some(
            (entry) => entry.isIntersecting || entry.boundingClientRect.top < 0,
          )
        ) {
          setInView(true);
          // Once only. A section that re-runs every time it passes the
          // fold turns scrolling back up into a light show.
          io.disconnect();
        }
      },
      { threshold: 0, rootMargin: "0px 0px 12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return { ref, inView };
}

/**
 * One block arriving as it comes into view.
 *
 * `rise` is for copy, `wipe` uncovers media from its bottom edge; see
 * the arrival notes in globals.css for why they are not the same move.
 * A wipe needs to know the radius it is travelling past, or the corners
 * square off for the length of the animation.
 *
 * The wrapper is a real box, not `display: contents`, because an element
 * with no box cannot be observed. Pass the layout classes through
 * `className` so it stands where its child would have, rather than
 * adding a level the grid has to be taught to see around.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "rise",
  radius,
}: {
  children: ReactNode;
  className?: string;
  /** Offset in ms, for a block that should follow the one above it. */
  delay?: number;
  variant?: "rise" | "wipe";
  /** Any CSS length. Only read by `wipe`; defaults to the card radius. */
  radius?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();

  // Custom properties are not in CSSProperties, so the record is built
  // loose and asserted once on the way out rather than cast per key.
  const custom: Record<string, string> = {};
  if (delay) custom["--reveal-delay"] = `${delay}ms`;
  if (radius) custom["--reveal-round"] = radius;

  return (
    <div
      ref={ref}
      data-shown={inView}
      style={Object.keys(custom).length ? (custom as CSSProperties) : undefined}
      className={`${variant === "wipe" ? "reveal-wipe" : "reveal"} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * A set released together.
 *
 * The group is observed as one thing and its members come in on a short
 * stagger in source order, so a row of cards reads across rather than
 * each card deciding for itself as it crosses the trigger line, which on
 * a horizontal row means they all fire at once anyway.
 *
 * The wrapper itself does not move. Descendants opt in with `reveal-item`
 * and carry their own `--i`; see globals.css.
 */
export function RevealGroup({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <div ref={ref} data-shown={inView} className={className}>
      {children}
    </div>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "./reveal";

export function Container({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1280px] px-6 sm:px-12 ${className}`}>
      {children}
    </div>
  );
}

/** Section rhythm: 96px on mobile, 128px on desktop. */
export function Section({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`py-12 sm:py-24 lg:py-32 ${className}`}>
      {children}
    </section>
  );
}

/**
 * The hovered state arrives as a wipe rather than a crossfade; see
 * `.sweep` and SweepFace. Nothing here changes colour on hover, because
 * the face carries the whole hovered state and anything cross-fading
 * alongside it would come apart from the travelling edge.
 *
 * `--sweep-edge` is the border width, so the face can reach out over
 * the hairline instead of stopping just inside it.
 */
const buttonBase =
  "sweep inline-flex items-center justify-center gap-2 tap rounded-btn border-[1.5px] px-6 py-3 text-base font-medium tracking-[-0.02em] [--sweep-edge:1.5px] [--sweep-radius:calc(var(--radius-btn)+1.5px)] transition-transform duration-200 ease-out-soft active:scale-[0.97]";

/**
 * Coral only manages ~2.6:1 against white, so solid coral takes ink text
 * (~7:1) rather than being darkened until white works. That applies to
 * the arriving colours as much as the resting ones: `--sweep-ink` is
 * picked against `--sweep-fill`, not against the button's own ground.
 */
const buttonTones = {
  primary:
    "border-coral bg-coral text-ink [--sweep-fill:var(--color-coral-deep)] [--sweep-ink:var(--color-canvas)]",
  ink: "border-ink bg-ink text-canvas [--sweep-fill:var(--color-coral)] [--sweep-ink:var(--color-ink)]",
  outline:
    "border-ink bg-lifted text-ink [--sweep-fill:var(--color-ink)] [--sweep-ink:var(--color-canvas)]",
  lifted:
    "border-lifted bg-lifted text-ink [--sweep-fill:var(--color-coral)] [--sweep-ink:var(--color-ink)]",
} as const;

/**
 * The hovered face of a swept control: the same content again, in the
 * colours it takes once the fill has reached it, clipped to the fill's
 * own edge so that edge is the only one on screen.
 *
 * Hidden from assistive tech, since it is the same words twice.
 */
export function SweepFace({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="sweep-face">
      {children}
    </span>
  );
}

export function Button({
  href,
  children,
  tone = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: keyof typeof buttonTones;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`${buttonBase} ${buttonTones[tone]} ${className}`}
    >
      {children}
      <SweepFace>{children}</SweepFace>
    </Link>
  );
}

function Arrow() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M4 10h12m0 0-4.5-4.5M16 10l-4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * A circular micro-CTA that docks onto the perimeter of a portrait.
 *
 * On hover the arrow leaves through the right edge while its replacement
 * arrives from the left, rather than one glyph nudging over and sliding
 * back. Two arrows offset by exactly their own width, so the pair can be
 * moved one width and land where it started. See `.arrow-swap`.
 */
export function SatelliteCta({
  href,
  label,
  className = "",
}: {
  href: string;
  label: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`inline-flex size-14 items-center justify-center rounded-full bg-lifted text-ink transition-[background-color,color,transform] duration-200 ease-out-soft hover:bg-coral hover:text-ink group-hover:scale-105 ${className}`}
    >
      <span className="arrow-swap w-5">
        {/* The pair travels as one element, so the two arrows cannot
            drift apart mid-swap the way two separately timed ones would */}
        <span>
          <Arrow />
          <Arrow />
        </span>
      </span>
    </Link>
  );
}

export function SectionHead({
  title,
  lead,
  align = "left",
  ghost,
  animate = true,
}: {
  title: string;
  lead?: string;
  align?: "left" | "center";
  /** One short word, set oversized behind the title. See GhostHeadline. */
  ghost?: string;
  /**
   * Off for a head that is already on screen when the page paints, where
   * an observer would fire before anyone could see the state it was
   * firing out of. Those callers stage their own entrance instead.
   */
  animate?: boolean;
}) {
  const alignment =
    align === "center" ? "text-center mx-auto items-center" : "text-left";
  /* overflow-x-clip, not hidden: a long watermark bleeds off the side
     rather than creating a scroll container. */
  const shape = `flex max-w-2xl flex-col gap-4 overflow-x-clip ${alignment}`;

  const content = (
    <>
      {ghost ? <GhostHeadline>{ghost}</GhostHeadline> : null}
      <h2 className="text-h2">{title}</h2>
      {lead ? <p className="measure text-lead text-slate">{lead}</p> : null}
    </>
  );

  // The reveal wrapper takes the layout classes rather than sitting
  // around them, so turning it on does not add a box to the grid.
  return animate ? (
    <Reveal className={shape}>{content}</Reveal>
  ) : (
    <div className={shape}>{content}</div>
  );
}

/**
 * The section watermark: one word set oversized above a section title,
 * naming the category the section belongs to.
 *
 * It sits in the flow rather than behind the title. Absolutely positioned,
 * it either crossed the title, where the two competed, or had to be pushed
 * so far up it fouled the section above. In flow, the layout accounts for
 * its height and neither it nor the title is ever obscured.
 *
 * The negative margin is in `em` so it cancels the empty space under the
 * baseline at any size, letting the title tuck close under the word.
 *
 * It drifts slowly against the page as the section passes, which is what
 * makes it read as sitting behind the title rather than beside it. That
 * is tied to scroll position rather than triggered by it, so it runs off
 * the main thread; see the scroll-linked notes in globals.css.
 *
 * Decorative, and it repeats the heading's own sense, so it is hidden from
 * assistive tech.
 */
export function GhostHeadline({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`ghost-drift pointer-events-none -mb-[0.24em] block select-none whitespace-nowrap text-[clamp(1.75rem,7vw,5rem)] font-medium leading-none tracking-[-0.03em] text-ink/[0.09] ${className}`}
    >
      {children}
    </span>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-pill bg-lifted px-5 py-2 text-sm text-ink">
      {children}
    </span>
  );
}

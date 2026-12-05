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
    <div className={`mx-auto w-full max-w-[1440px] px-5 sm:px-10 ${className}`}>
      {children}
    </div>
  );
}

/** Section rhythm: 64px on mobile, 112px on desktop. */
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
    <section id={id} className={`py-16 sm:py-24 lg:py-28 ${className}`}>
      {children}
    </section>
  );
}

/**
 * The hovered state arrives as a wipe rather than a crossfade; see
 * `.sweep` and SweepFace. Nothing here changes colour on hover, because
 * the face carries the whole hovered state.
 */
const buttonBase =
  "sweep group/btn inline-flex items-center justify-center gap-2 tap rounded-pill border-[1.5px] px-6 py-3 text-[0.95rem] font-bold tracking-[-0.01em] [--sweep-edge:1.5px] [--sweep-radius:var(--radius-pill)] transition-transform duration-200 ease-out-soft active:scale-[0.97]";

/**
 * Accent is bright lime, so it always takes ink text. The arriving face
 * is a colour that clears its own label too.
 */
const buttonTones = {
  primary:
    "border-ink bg-ink text-canvas [--sweep-fill:var(--color-accent)] [--sweep-ink:var(--color-ink)]",
  accent:
    "border-accent bg-accent text-ink [--sweep-fill:var(--color-ink)] [--sweep-ink:var(--color-canvas)]",
  ink: "border-ink bg-ink text-canvas [--sweep-fill:var(--color-accent)] [--sweep-ink:var(--color-ink)]",
  outline:
    "border-ink/20 bg-transparent text-ink [--sweep-fill:var(--color-ink)] [--sweep-ink:var(--color-canvas)]",
  lifted:
    "border-lifted bg-lifted text-ink [--sweep-fill:var(--color-ink)] [--sweep-ink:var(--color-canvas)]",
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
  arrow = true,
}: {
  href: string;
  children: ReactNode;
  tone?: keyof typeof buttonTones;
  className?: string;
  /** Show the small arrow that steps forward on hover. */
  arrow?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`${buttonBase} ${buttonTones[tone]} ${className}`}
    >
      {children}
      {arrow ? <Arrow className="arrow-link-glyph" /> : null}
      <SweepFace>
        {children}
        {arrow ? <Arrow /> : null}
      </SweepFace>
    </Link>
  );
}

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M3 8h10m0 0-4-4m4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * A circular micro-CTA that docks onto the perimeter of a portrait.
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
      className={`inline-flex size-14 items-center justify-center rounded-full bg-ink text-canvas shadow-[var(--shadow-float)] transition-[background-color,color,transform] duration-200 ease-out-soft hover:bg-accent hover:text-ink group-hover:scale-105 ${className}`}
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
  action,
}: {
  title: string;
  lead?: string;
  align?: "left" | "center";
  /** One short word, set as a small label above the title. */
  ghost?: string;
  /**
   * Off for a head that is already on screen when the page paints.
   */
  animate?: boolean;
  action?: ReactNode;
}) {
  const alignment =
    align === "center" ? "text-center mx-auto items-center" : "text-left";
  const shape = `flex max-w-3xl flex-col gap-4 ${alignment}`;

  const content = (
    <>
      {ghost ? <GhostHeadline>{ghost}</GhostHeadline> : null}
      <h2 className="text-h2">{title}</h2>
      {lead ? <p className="measure text-lead text-slate">{lead}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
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
 * The category label above a section title. It used to be an oversized
 * watermark; the reference language uses a quiet pill instead, which
 * leaves the headline carrying the only large type on the row.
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
      className={`inline-flex w-fit items-center gap-2 rounded-pill bg-lifted px-3 py-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-soft ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-accent-deep"
      />
      {children}
    </span>
  );
}

export function Pill({
  children,
  tone = "lifted",
}: {
  children: ReactNode;
  tone?: "lifted" | "ink" | "accent" | "outline";
}) {
  const tones = {
    lifted: "bg-lifted text-ink",
    ink: "bg-ink text-canvas",
    accent: "bg-accent text-ink",
    outline: "border border-ink/15 text-ink",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-4 py-2 text-sm font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

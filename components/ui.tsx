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
    <div className={`mx-auto w-full max-w-[1040px] px-5 ${className}`}>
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
 * A pill that carries its arrow in a circle of the opposite ground, the
 * way the reference controls do: the label is the statement, the disc is
 * the destination. The disc steps forward on hover and the ground
 * darkens a step, which is the whole interaction.
 */
const buttonBase =
  "group/btn inline-flex items-center justify-center gap-3 tap rounded-pill border px-5 py-2.5 text-sm font-medium tracking-[-0.005em] transition-colors duration-200 ease-out-soft active:scale-[0.98]";

const buttonTones = {
  primary:
    "border-ink bg-ink text-canvas hover:bg-black [--chip-bg:var(--color-canvas)] [--chip-ink:var(--color-ink)]",
  accent:
    "border-accent bg-accent text-white hover:bg-accent-deep [--chip-bg:var(--color-canvas)] [--chip-ink:var(--color-accent)]",
  ink: "border-ink bg-ink text-canvas hover:bg-black [--chip-bg:var(--color-canvas)] [--chip-ink:var(--color-ink)]",
  outline:
    "border-ink/15 bg-white text-ink hover:border-ink/30 hover:bg-lifted [--chip-bg:var(--color-ink)] [--chip-ink:var(--color-canvas)]",
  lifted:
    "border-line bg-lifted text-ink hover:bg-white [--chip-bg:var(--color-ink)] [--chip-ink:var(--color-canvas)]",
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
  /** Show the disc with the arrow in it. */
  arrow?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`${buttonBase} ${buttonTones[tone]} ${className}`}
    >
      <span className="whitespace-nowrap">{children}</span>
      {arrow ? (
        <span
          aria-hidden="true"
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--chip-bg)] text-[var(--chip-ink)] transition-transform duration-200 ease-out-soft group-hover/btn:translate-x-0.5"
        >
          <Arrow />
        </span>
      ) : null}
    </Link>
  );
}

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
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
      className={`inline-flex size-14 items-center justify-center rounded-full bg-ink text-canvas shadow-[var(--shadow-float)] transition-[background-color,color,transform] duration-200 ease-out-soft hover:bg-accent hover:text-white group-hover:scale-105 ${className}`}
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
      <h2 className="text-[clamp(1.75rem,1.25rem+1.7vw,2.35rem)] leading-[1.12] font-medium tracking-[-0.028em]">
        {title}
      </h2>
      {lead ? (
        <p className="measure text-[1rem] leading-[1.65] text-slate">{lead}</p>
      ) : null}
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
 * The label above a section title: a hairline pill on white. It used to
 * be an oversized watermark, then a pill with a dot; the dot is gone
 * because the pill is already the marker, and a dot beside a word reads
 * as a status that is not there.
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
      className={`inline-flex w-fit items-center gap-2 rounded-pill border border-line bg-white px-4 py-1.5 text-[0.8125rem] font-medium text-ink-soft ${className}`}
    >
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
    accent: "bg-accent text-white",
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

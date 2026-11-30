"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { useT } from "@/lib/i18n";
import type { ImageSlot } from "@/lib/images";
import { BackgroundVideo } from "./background-video";
import { Reveal, RevealGroup } from "./reveal";
import {
  Button,
  Container,
  SatelliteCta,
  Section,
  SectionHead,
  SweepFace,
} from "./ui";

export function FeatureRow({
  title,
  body,
  points,
  image,
  reverse = false,
  cta,
}: {
  title: string;
  body: string;
  points?: string[];
  image: ImageSlot;
  reverse?: boolean;
  cta?: { href: string; label: string };
}) {
  return (
    <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
      {/* The photograph is held back a beat so the sentence explaining it
          has already landed by the time it is uncovered */}
      <Reveal className={reverse ? "md:order-2" : undefined}>
        <h3 className="mt-4 text-h2">{title}</h3>
        <p className="measure-tight mt-4 text-lead text-slate">{body}</p>
        {points ? (
          <ul className="mt-6 flex flex-col gap-3">
            {points.map((point) => (
              <li key={point} className="flex gap-3">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                  className="mt-1 shrink-0"
                >
                  <circle cx="9" cy="9" r="9" className="fill-coral/25" />
                  <path
                    d="M5.4 9.3l2.4 2.3 4.8-5"
                    stroke="#D24A22"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="text-slate">{point}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {cta ? (
          <Button href={cta.href} tone="outline" className="mt-8">
            {cta.label}
          </Button>
        ) : null}
      </Reveal>

      <Reveal
        variant="wipe"
        delay={120}
        className={reverse ? "md:order-1" : undefined}
      >
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="(max-width: 768px) 100vw, 560px"
          quality={85}
          className="aspect-[4/3] w-full rounded-card object-cover"
        />
      </Reveal>
    </div>
  );
}

/**
 * A circular portrait with a satellite CTA docked on its perimeter.
 * Placement is deliberately asymmetric at lg, see the offset prop.
 *
 * Below lg the grid is a single column, so the portrait takes the full
 * column width and squares its edges up with the copy beneath it. The
 * off-grid sizing only applies once there are three columns to be off.
 */
export function PortraitCard({
  title,
  body,
  meta,
  image,
  href,
  offset = "",
  index = 0,
}: {
  title: string;
  body: string;
  meta?: string;
  image: ImageSlot;
  href: string;
  offset?: string;
  /** Position in the constellation, which is its place in the stagger. */
  index?: number;
}) {
  const t = useT();
  return (
    <div
      style={{ "--i": index } as CSSProperties}
      className={`reveal-item group flex w-full max-w-[26rem] flex-col items-start lg:max-w-none ${offset}`}
    >
      {/* Full width below lg so `right-0` docks the satellite on the
          column's edge rather than out in a dead gutter; shrink-to-fit
          at lg, where it hugs the portrait again. */}
      <div className="relative w-full lg:w-auto">
        <div className="relative aspect-square w-full overflow-hidden rounded-full lg:w-[19rem]">
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(max-width: 640px) 88vw, (max-width: 1023px) 416px, 304px"
            quality={85}
            className="h-full w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]"
          />
        </div>
        {/* Docked so it protrudes past the portrait's edge */}
        <SatelliteCta
          href={href}
          label={t("sections.learnMoreLabel", { title })}
          className="absolute bottom-3 right-0 lg:translate-x-[38%]"
        />
      </div>

      <div className="mt-8 lg:max-w-[30ch]">
        <h3 className="text-h3">{title}</h3>
        <p className="mt-2.5 text-slate">{body}</p>
        {meta ? <p className="tnum mt-3 text-coral-deep">{meta}</p> : null}
      </div>
    </div>
  );
}

/**
 * Thin traced arc implying connection between portraits. Desktop only.
 *
 * It draws itself as the constellation arrives, so the connection is made
 * in front of you rather than having always been there. `pathLength="1"`
 * normalises the curve, so the dash figures in `.arc-draw` are fractions
 * and nothing has to be measured at runtime.
 *
 * The delay puts the stroke behind the two portraits it joins: a line
 * drawn to a circle that has not appeared yet points at nothing.
 */
export function OrbitArc({
  className = "",
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 160"
      fill="none"
      preserveAspectRatio="none"
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
      className={`arc-draw pointer-events-none absolute hidden lg:block ${className}`}
    >
      <path
        d="M2 138C104 26 246 6 392 34c78 15 146 48 206 98"
        pathLength="1"
        stroke="#FF9A6D"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * A photograph with a fragment of interface laid over it.
 *
 * Neither half works alone here: a photo of someone holding a phone says
 * nothing about what the bank does, and a floating UI card with no context
 * is a screenshot. Together they show the moment the product is used.
 */
export function PhotoTile({
  image,
  children,
}: {
  image: ImageSlot;
  children: ReactNode;
}) {
  return (
    <div className="relative isolate flex h-full min-h-[15rem] flex-col justify-end overflow-hidden rounded-card">
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes="(max-width: 640px) 78vw, (max-width: 1024px) 46vw, 31vw"
        quality={85}
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      {/* Enough darkening for a white fragment to sit on any frame */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(20,20,19,0.55)_0%,rgba(20,20,19,0.12)_55%,rgba(20,20,19,0)_100%)]" />
      <div className="p-6">{children}</div>
    </div>
  );
}

export function StatStrip({
  items,
}: {
  items: { label: string; value: string; note: string }[];
}) {
  return (
    <Container>
      {/* Observed as one band and released left to right. Observing each
          cell on its own would fire them all together anyway, since they
          cross the trigger line on the same row. */}
      <RevealGroup>
        <dl className="grid overflow-hidden rounded-card bg-coral sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, index) => (
            <div
              key={item.label}
              style={{ "--i": index } as CSSProperties}
              className="reveal-item border-ink/12 px-8 py-10 not-last:border-b sm:not-last:border-b-0 sm:[&:not(:nth-child(2n))]:border-r lg:[&:not(:last-child)]:border-r"
            >
              <dt className="eyebrow text-ink/60">{item.label}</dt>
              <dd className="tnum mt-4 text-[clamp(1.75rem,1.46rem+1.23vw,2.25rem)] font-medium leading-none tracking-[-0.02em]">
                {item.value}
              </dd>
              <p className="mt-3 text-sm text-ink/70">{item.note}</p>
            </div>
          ))}
        </dl>
      </RevealGroup>
    </Container>
  );
}

const tileTones = ["bg-blush", "bg-butter", "bg-sky", "bg-mint", "bg-lilac"];

export function TileGrid({
  tiles,
}: {
  tiles: { title: string; body: string; meta?: string; href: string }[];
}) {
  const t = useT();
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {tiles.map((tile, index) => (
        <a
          key={tile.title}
          href={tile.href}
          className={`lift group flex flex-col rounded-card p-8 sm:p-10 ${
            tileTones[index % tileTones.length]
          }`}
        >
          <h3 className="text-h3">{tile.title}</h3>
          <p className="mt-3 text-slate">{tile.body}</p>
          {tile.meta ? (
            <p className="tnum mt-4 text-sm font-medium">{tile.meta}</p>
          ) : null}
          <span className="mt-auto flex items-center gap-1 pt-8 text-sm font-medium">
            {t("sections.learnMore")}
            <span className="arrow-swap w-3" aria-hidden="true">
              <span>
                <span className="w-3 shrink-0">→</span>
                <span className="w-3 shrink-0">→</span>
              </span>
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}

/**
 * A statement with cards clustered either side of it.
 *
 * This replaced three stacked feature rows that each ran title, paragraph,
 * three bullets and a link. Read in sequence they were the same shape three
 * times over. Clustered, the whole set is taken in at once, and the claim
 * each card makes has to survive being cut to a sentence.
 */
export function FeatureCluster({
  statement,
  cta,
  cards,
}: {
  statement: string;
  cta: { href: string; label: string };
  cards: {
    label: string;
    body: string;
    href: string;
    visual: ReactNode;
    tone: "coral" | "ink";
  }[];
}) {
  const ground = {
    coral: "bg-coral text-ink",
    ink: "bg-ink text-canvas",
  };
  const chip = {
    coral: "bg-ink/12 text-ink",
    ink: "bg-canvas/15 text-canvas",
  };

  const card = (c: (typeof cards)[number]) => (
    <a
      key={c.label}
      href={c.href}
      className={`lift group flex flex-col rounded-card p-7 ${ground[c.tone]}`}
    >
      <div className="mb-7">{c.visual}</div>
      <span
        className={`w-fit rounded-chip px-2.5 py-1 text-sm font-medium ${chip[c.tone]}`}
      >
        {c.label}
      </span>
      <p className="mt-3 font-medium">{c.body}</p>
    </a>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(15rem,20rem)_1fr] lg:items-center lg:gap-8">
      {/* The vertical offsets are what stop this reading as a plain grid */}
      <Reveal className="flex flex-col gap-6">
        {cards.slice(0, 2).map(card)}
      </Reveal>

      {/* The claim the cards are clustered around lands first, then the
          evidence either side of it */}
      <Reveal className="flex flex-col items-center gap-7 px-4 py-6 text-center">
        <h3 className="text-h2">{statement}</h3>
        <Button href={cta.href} tone="ink">
          {cta.label}
        </Button>
      </Reveal>

      <Reveal delay={120} className="flex flex-col gap-6 lg:pt-16">
        {cards.slice(2).map(card)}
      </Reveal>
    </div>
  );
}

export function Testimonial({
  quote,
  name,
  role,
  image,
}: {
  quote: string;
  name: string;
  role: string;
  image: ImageSlot;
}) {
  return (
    <Reveal
      variant="wipe"
      className="relative isolate overflow-hidden rounded-card bg-ink text-canvas"
    >
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes="(max-width: 1280px) 100vw, 1200px"
        quality={85}
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(95deg, rgba(20,20,19,0.94) 10%, rgba(20,20,19,0.66) 62%, rgba(255,122,69,0.32) 100%)",
        }}
      />
      <figure className="max-w-2xl px-8 py-20 sm:px-16 sm:py-28">
        <blockquote className="text-h2">{quote}</blockquote>
        <figcaption className="mt-8 text-sm text-canvas/75">
          <span className="block font-medium text-canvas">{name}</span>
          {role}
        </figcaption>
      </figure>
    </Reveal>
  );
}

export function CtaBanner({
  title,
  body,
  primary,
  secondary,
  video,
}: {
  title: string;
  body: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  /** Runs a muted loop behind the band. Falls back to the poster frame. */
  video?: { src: string; srcMobile?: string; poster: string };
}) {
  return (
    <Section>
      <Container>
        {/* Rises rather than wiping. clip-path is not composited, and this
            is the one reveal with video behind it: animating a clip over
            moving footage repaints the whole band every frame. */}
        <Reveal className="relative isolate flex flex-col items-start gap-6 overflow-hidden rounded-card px-8 py-20 text-canvas sm:px-16 sm:py-24">
          {video ? (
            <BackgroundVideo
              src={video.src}
              srcMobile={video.srcMobile}
              poster={video.poster}
              overlayClassName="bg-[linear-gradient(100deg,rgba(20,20,19,0.94)_8%,rgba(20,20,19,0.72)_55%,rgba(210,74,34,0.42)_100%)]"
            />
          ) : (
            <div className="absolute inset-0 -z-10 bg-ink" />
          )}
          <h2 className="max-w-[18ch] text-h2">{title}</h2>
          <p className="max-w-[46ch] text-lead text-canvas/75">{body}</p>
          <div className="flex flex-wrap gap-3">
            <Button href={primary.href} tone="lifted">
              {primary.label}
            </Button>
            {secondary ? (
              <a
                href={secondary.href}
                className="sweep tap inline-flex items-center rounded-btn border-[1.5px] border-canvas/40 px-6 py-3 text-base font-medium tracking-[-0.02em] [--sweep-edge:1.5px] [--sweep-fill:var(--color-canvas)] [--sweep-ink:var(--color-ink)] [--sweep-radius:calc(var(--radius-btn)+1.5px)]"
              >
                {secondary.label}
                <SweepFace>{secondary.label}</SweepFace>
              </a>
            ) : null}
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}

export function ProductHero({
  title,
  lead,
  bullets,
  primary,
  aside,
  tone = "bg-mint",
}: {
  title: string;
  lead: string;
  bullets: string[];
  primary: { href: string; label: string };
  aside: ReactNode;
  /** Ground tint, so each product page opens in its own colour. */
  tone?: string;
}) {
  const t = useT();
  return (
    <Section className="pt-8 sm:pt-12">
      <Container>
        <div
          className={`grid items-center gap-12 rounded-card px-8 py-14 sm:px-14 sm:py-20 md:grid-cols-[1.05fr_0.95fr] ${tone}`}
        >
          {/* Above the fold, so this is staged on load. Each step is one
              beat behind the last, which is short enough to read as one
              movement settling rather than four things arriving. */}
          <div>
            <h1 className="enter-uncover mt-5 text-display">{title}</h1>
            <p
              style={{ "--enter-delay": "90ms" } as CSSProperties}
              className="enter mt-6 max-w-[46ch] text-lead text-slate"
            >
              {lead}
            </p>
            {/* Facts sit in pills rather than behind bullet dots, since the
                chip itself does the separating, so nothing is orphaned
                when the row wraps. */}
            <ul className="mt-8 flex flex-wrap gap-2">
              {bullets.map((bullet, index) => (
                <li
                  key={bullet}
                  style={
                    {
                      "--enter-delay": `${180 + index * 50}ms`,
                    } as CSSProperties
                  }
                  className="enter rounded-pill bg-lifted px-4 py-2 text-sm font-medium text-ink"
                >
                  {bullet}
                </li>
              ))}
            </ul>
            <div
              style={{ "--enter-delay": "360ms" } as CSSProperties}
              className="enter mt-10 flex flex-wrap gap-3"
            >
              <Button href={primary.href} tone="ink">
                {primary.label}
              </Button>
              <Button href="/help" tone="outline">
                {t("sections.talkToUs")}
              </Button>
            </div>
          </div>
          <div
            style={{ "--enter-delay": "160ms" } as CSSProperties}
            className="enter"
          >
            {aside}
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function RateTable({
  caption,
  rows,
}: {
  caption: string;
  rows: { label: string; value: string; note?: string }[];
}) {
  return (
    <RevealGroup className="overflow-hidden rounded-card bg-lifted">
      <p className="border-b border-line px-8 py-5 text-sm text-slate">
        {caption}
      </p>
      {/* Rows arrive in reading order, which is also the order the figures
          are meant to be compared in */}
      <dl className="divide-y divide-line">
        {rows.map((row, index) => (
          <div
            key={row.label}
            style={{ "--i": index } as CSSProperties}
            className="reveal-item tap flex flex-wrap items-baseline justify-between gap-3 px-8 py-4"
          >
            <dt>
              {row.label}
              {row.note ? (
                <span className="block text-sm text-slate">{row.note}</span>
              ) : null}
            </dt>
            <dd className="tnum text-lg font-medium text-coral-deep">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </RevealGroup>
  );
}

export function PageIntro({
  title,
  lead,
  tone = "bg-sky",
  ghost,
}: {
  title: string;
  lead: string;
  tone?: string;
  ghost?: string;
}) {
  return (
    <Section className="pt-8 sm:pt-12">
      <Container>
        {/* Above the fold, so it opens on load rather than on an observer
            that has already fired by the time anyone could see it */}
        <div
          className={`enter rounded-card px-8 py-14 sm:px-14 sm:py-20 ${tone}`}
        >
          <SectionHead
            ghost={ghost}
            title={title}
            lead={lead}
            animate={false}
          />
        </div>
      </Container>
    </Section>
  );
}

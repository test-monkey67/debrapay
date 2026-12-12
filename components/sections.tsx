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

/**
 * A title with its last word in the serif. The home page does this with a
 * hand-picked phrase; every page can carry the same note if the rule is a
 * position rather than a list of words.
 */
function SerifTitle({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.pop() ?? "";
  return (
    <>
      {words.length ? `${words.join(" ")} ` : null}
      <span className="serif">{last}</span>
    </>
  );
}

function Check() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-white"
    >
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
        <path
          d="M2.5 6.4l2.4 2.3 4.6-5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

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
    <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16 lg:gap-24">
      {/* The photograph is held back a beat so the sentence explaining it
          has already landed by the time it is uncovered */}
      <Reveal className={reverse ? "md:order-2" : undefined}>
        <h3 className="text-h2">{title}</h3>
        <p className="measure-tight mt-5 text-lead text-slate">{body}</p>
        {points ? (
          <ul className="mt-7 flex flex-col gap-3.5">
            {points.map((point) => (
              <li key={point} className="flex gap-3">
                <Check />
                <span className="text-ink-soft">{point}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {cta ? (
          <Button href={cta.href} tone="outline" className="mt-9">
            {cta.label}
          </Button>
        ) : null}
      </Reveal>

      <Reveal
        variant="wipe"
        delay={120}
        radius="var(--radius-card)"
        className={reverse ? "md:order-1" : undefined}
      >
        <div className="group overflow-hidden rounded-card bg-lifted">
          <div className="sheen">
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              sizes="(max-width: 768px) 100vw, 560px"
              quality={85}
              className="aspect-[5/4] w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]"
            />
          </div>
        </div>
      </Reveal>
    </div>
  );
}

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
  index?: number;
}) {
  const t = useT();
  return (
    <div
      style={{ "--i": index } as CSSProperties}
      className={`reveal-item group flex w-full max-w-[26rem] flex-col items-start lg:max-w-none ${offset}`}
    >
      <div className="relative w-full lg:w-auto">
        <div className="relative aspect-square w-full overflow-hidden rounded-full bg-lifted ring-1 ring-line transition-shadow duration-300 group-hover:ring-4 group-hover:ring-accent lg:w-[20rem]">
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(max-width: 640px) 88vw, (max-width: 1023px) 416px, 320px"
            quality={85}
            className="h-full w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.05]"
          />
        </div>
        {/* Docked so it protrudes past the portrait's edge */}
        <SatelliteCta
          href={href}
          label={t("sections.learnMoreLabel", { title })}
          className="absolute right-0 bottom-3 lg:translate-x-[38%]"
        />
      </div>

      <div className="mt-8 lg:max-w-[30ch]">
        <h3 className="text-h3">{title}</h3>
        <p className="mt-2.5 text-slate">{body}</p>
        {meta ? (
          <p className="mt-3 inline-flex rounded-pill bg-lifted px-3 py-1 text-sm font-semibold text-ink">
            {meta}
          </p>
        ) : null}
      </div>
    </div>
  );
}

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
        stroke="var(--color-ink)"
        strokeOpacity="0.16"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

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
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(11,11,15,0.62)_0%,rgba(11,11,15,0.12)_55%,rgba(11,11,15,0)_100%)]" />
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
      {/* Observed as one band and released left to right. */}
      <RevealGroup>
        <dl className="relative grid overflow-hidden rounded-card bg-ink text-canvas sm:grid-cols-2 lg:grid-cols-4">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-accent/20 blur-3xl"
          />
          {items.map((item, index) => (
            <div
              key={item.label}
              style={{ "--i": index } as CSSProperties}
              className="reveal-item relative border-canvas/12 px-7 py-9 not-last:border-b sm:not-last:border-b-0 sm:[&:not(:nth-child(2n))]:border-r lg:[&:not(:last-child)]:border-r"
            >
              <dt className="eyebrow text-canvas/55">{item.label}</dt>
              <dd className="tnum mt-4 text-[clamp(2rem,1.6rem+1.5vw,2.75rem)] font-extrabold leading-none tracking-[-0.045em]">
                {item.value}
              </dd>
              <p className="mt-3 text-sm text-canvas/60">{item.note}</p>
            </div>
          ))}
        </dl>
      </RevealGroup>
    </Container>
  );
}

const tileTones = ["bg-sky", "bg-mint", "bg-lilac", "bg-butter", "bg-blush"];

export function TileGrid({
  tiles,
}: {
  tiles: { title: string; body: string; meta?: string; href: string }[];
}) {
  const t = useT();
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {tiles.map((tile, index) => (
        <a
          key={tile.title}
          href={tile.href}
          className={`card-lift group flex flex-col rounded-card p-8 sm:p-9 ${
            tileTones[index % tileTones.length]
          }`}
        >
          <h3 className="text-h3">{tile.title}</h3>
          <p className="mt-3 text-ink-soft">{tile.body}</p>
          {tile.meta ? (
            <p className="tnum mt-4 text-sm font-semibold">{tile.meta}</p>
          ) : null}
          <span className="mt-auto flex items-center gap-1.5 pt-8 text-sm font-bold">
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
    tone: "accent" | "ink";
  }[];
}) {
  const ground = {
    accent: "bg-accent text-white",
    ink: "bg-ink text-canvas",
  };
  const chip = {
    accent: "bg-ink/10 text-ink",
    ink: "bg-canvas/12 text-canvas",
  };

  const card = (c: (typeof cards)[number]) => (
    <a
      key={c.label}
      href={c.href}
      className={`lift group flex flex-col rounded-card p-7 ${ground[c.tone]}`}
    >
      <div className="mb-7">{c.visual}</div>
      <span
        className={`w-fit rounded-pill px-3 py-1 text-sm font-semibold ${chip[c.tone]}`}
      >
        {c.label}
      </span>
      <p className="mt-3 font-semibold">{c.body}</p>
    </a>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(15rem,20rem)_1fr] lg:items-center lg:gap-8">
      {/* The vertical offsets are what stop this reading as a plain grid */}
      <Reveal className="flex flex-col gap-6">
        {cards.slice(0, 2).map(card)}
      </Reveal>

      {/* The claim the cards are clustered around lands first */}
      <Reveal className="flex flex-col items-center gap-7 px-4 py-6 text-center">
        <h3 className="text-h2">{statement}</h3>
        <Button href={cta.href} tone="primary">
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
      radius="var(--radius-card)"
      className="relative isolate overflow-hidden rounded-card bg-ink text-canvas"
    >
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes="(max-width: 1280px) 100vw, 1200px"
        quality={85}
        className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70"
      />
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(95deg, rgba(11,11,15,0.94) 12%, rgba(11,11,15,0.7) 60%, rgba(11,11,15,0.32) 100%)",
        }}
      />
      <figure className="max-w-3xl px-8 py-20 sm:px-16 sm:py-28">
        <span
          aria-hidden="true"
          className="serif mb-6 block text-6xl leading-none text-accent"
        >
          “
        </span>
        <blockquote className="text-h2">{quote}</blockquote>
        <figcaption className="mt-8 text-sm text-canvas/70">
          <span className="block font-bold text-canvas">{name}</span>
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
  video?: { src: string; srcMobile?: string; poster: string };
}) {
  return (
    <section className="relative isolate overflow-hidden bg-night text-canvas">
      {video ? (
        <BackgroundVideo
          src={video.src}
          srcMobile={video.srcMobile}
          poster={video.poster}
          overlayClassName="bg-[linear-gradient(100deg,rgba(11,11,15,0.95)_10%,rgba(11,11,15,0.78)_55%,rgba(11,11,15,0.45)_100%)]"
        />
      ) : (
        <>
          <img
            src="/images/photos/towers.jpg"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(11,11,15,0.95)_10%,rgba(11,11,15,0.8)_55%,rgba(11,11,15,0.55)_100%)]"
          />
        </>
      )}
      <Container className="flex flex-col items-start gap-6 py-20 sm:py-28">
        <h2 className="max-w-[20ch] text-h2">{title}</h2>
        <p className="max-w-[46ch] text-lead text-canvas/70">{body}</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button href={primary.href} tone="accent">
            {primary.label}
          </Button>
          {secondary ? (
            <a
              href={secondary.href}
              className="sweep tap inline-flex items-center rounded-pill border-[1.5px] border-canvas/30 px-6 py-3 text-[0.95rem] font-bold [--sweep-edge:1.5px] [--sweep-fill:var(--color-canvas)] [--sweep-ink:var(--color-ink)] [--sweep-radius:var(--radius-pill)]"
            >
              {secondary.label}
              <SweepFace>{secondary.label}</SweepFace>
            </a>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

export function ProductHero({
  title,
  lead,
  bullets,
  primary,
  aside,
  tone = "bg-mint",
  photo = "/images/photos/office-interior.jpg",
}: {
  title: string;
  lead: string;
  bullets: string[];
  primary: { href: string; label: string };
  aside: ReactNode;
  /** Ground tint, so each product page opens in its own colour. */
  tone?: string;
  /** The photograph behind the hero. Each product page brings its own. */
  photo?: string;
}) {
  const t = useT();
  return (
    <section className={`relative isolate overflow-hidden ${tone}`}>
      {/* The same ground the home page opens on: a photograph held far
          back under a white veil, so every product page belongs to the
          same site as the front door. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <img
          src={photo}
          alt=""
          fetchPriority="high"
          className="h-full w-full scale-105 object-cover object-[50%_42%]"
        />
        <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.84)_0%,rgba(255,255,255,0.9)_55%,rgba(255,255,255,0.98)_100%)]" />
      </div>

      {/* The header floats over the page, so the hero starts below it. */}
      <Container className="grid items-center gap-12 pt-32 pb-14 sm:pt-36 sm:pb-20 md:grid-cols-[1.05fr_0.95fr]">
        {/* Above the fold, so this is staged on load. */}
        <div>
          <h1 className="enter-uncover text-[clamp(2.3rem,1.45rem+3.2vw,3.5rem)] leading-[1.04] font-medium tracking-[-0.035em]">
            <SerifTitle text={title} />
          </h1>
          <p
            style={{ "--enter-delay": "90ms" } as CSSProperties}
            className="enter mt-6 max-w-[46ch] text-[1.02rem] leading-[1.6] text-ink-soft"
          >
            {lead}
          </p>
          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5">
            {bullets.map((bullet, index) => (
              <li
                key={bullet}
                style={
                  {
                    "--enter-delay": `${180 + index * 50}ms`,
                  } as CSSProperties
                }
                className="enter flex items-center gap-2 text-[14px] font-medium text-ink"
              >
                <span className="size-1.5 rounded-full bg-ink/70" />
                {bullet}
              </li>
            ))}
          </ul>
          <div
            style={{ "--enter-delay": "360ms" } as CSSProperties}
            className="enter mt-9 flex flex-wrap gap-3"
          >
            <Button href={primary.href} tone="primary">
              {primary.label}
            </Button>
            <Button href="/help" tone="outline" arrow={false}>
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
      </Container>
    </section>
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
      <p className="border-b border-line px-7 py-5 text-sm text-slate">
        {caption}
      </p>
      <dl className="divide-y divide-line">
        {rows.map((row, index) => (
          <div
            key={row.label}
            style={{ "--i": index } as CSSProperties}
            className="reveal-item tap flex flex-wrap items-baseline justify-between gap-3 px-7 py-4 transition-colors duration-200 hover:bg-canvas"
          >
            <dt className="font-semibold">
              {row.label}
              {row.note ? (
                <span className="mt-0.5 block text-sm font-normal text-slate">
                  {row.note}
                </span>
              ) : null}
            </dt>
            <dd className="tnum text-lg font-bold">{row.value}</dd>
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
  photo = "/images/photos/team-work.jpg",
}: {
  title: string;
  lead: string;
  tone?: string;
  ghost?: string;
  /** The photograph behind the intro. Each page brings its own. */
  photo?: string;
}) {
  return (
    /* The header floats over the page, so the intro starts below it. */
    <Section className="pt-24 sm:pt-28">
      <Container>
        <div
          className={`enter relative isolate overflow-hidden rounded-[26px] px-6 py-16 sm:px-12 sm:py-24 ${tone}`}
        >
          <img
            src={photo}
            alt=""
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(105deg,rgba(255,255,255,0.94)_0%,rgba(255,255,255,0.86)_50%,rgba(255,255,255,0.6)_100%)]"
          />
          <div className="flex max-w-3xl flex-col gap-4">
            {ghost ? (
              <span className="w-fit rounded-pill border border-line bg-white px-4 py-1.5 text-[0.8125rem] font-medium text-ink-soft">
                {ghost}
              </span>
            ) : null}
            <h1 className="text-[clamp(2rem,1.35rem+2.6vw,3rem)] leading-[1.05] font-medium tracking-[-0.032em]">
              <SerifTitle text={title} />
            </h1>
            <p className="max-w-[52ch] text-[1rem] leading-[1.65] text-ink-soft">
              {lead}
            </p>
          </div>
        </div>
      </Container>
    </Section>
  );
}

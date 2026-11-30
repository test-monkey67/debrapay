"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { BackgroundVideo } from "@/components/background-video";
import { Carousel } from "@/components/carousel";
import { SplitCard } from "@/components/split-card";
import { Faq } from "@/components/faq";
import { Reveal, RevealGroup } from "@/components/reveal";
import {
  CtaBanner,
  FeatureCluster,
  OrbitArc,
  PortraitCard,
  StatStrip,
  Testimonial,
} from "@/components/sections";
import { Button, Container, Section, SectionHead } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { images } from "@/lib/images";
import { videos } from "@/lib/video";

const stats = [
  {
    label: "site.home.statSavingsLabel",
    value: "4.30%",
    note: "site.home.statSavingsNote",
  },
  {
    label: "site.home.statFeeLabel",
    value: "€0",
    note: "site.home.statFeeNote",
  },
  {
    label: "site.home.support",
    value: "site.home.statSupportValue",
    note: "site.home.statSupportNote",
  },
  {
    label: "site.home.statStatementsLabel",
    value: "site.home.statStatementsValue",
    note: "site.home.statStatementsNote",
  },
];

const products = [
  {
    title: "site.nav.currentAccount",
    body: "site.home.productCurrentBody",
    meta: "site.home.productCurrentMeta",
    href: "/current-account",
    image: images.officeColleagues,
    offset: "",
  },
  {
    title: "site.nav.savings",
    body: "site.home.productSavingsBody",
    meta: "site.home.productSavingsMeta",
    href: "/savings",
    image: images.newHome,
    // Asymmetric placement, since the constellation only works off-grid
    offset: "lg:mt-28",
  },
  {
    title: "site.nav.loans",
    body: "site.home.productLoansBody",
    meta: "site.home.productLoansMeta",
    href: "/loans",
    image: images.keys,
    offset: "lg:mt-10",
  },
];

const insights = [
  {
    category: "site.home.insightRates",
    date: "12 September 2026",
    readingTime: 3,
    title: "site.home.insight1Title",
    body: "site.home.insight1Body",
    href: "/savings",
    tone: "bg-mint",
  },
  {
    category: "site.home.insightFraud",
    date: "2 September 2026",
    readingTime: 5,
    title: "site.home.insight2Title",
    body: "site.home.insight2Body",
    href: "/help",
    tone: "bg-butter",
  },
  {
    category: "site.nav.business",
    date: "21 August 2026",
    readingTime: 4,
    title: "site.home.insight3Title",
    body: "site.home.insight3Body",
    href: "/business-account",
    tone: "bg-sky",
  },
];

/* Card visuals for the cluster. They take their colour from the card they
   sit on with color-mix on currentColor, so one component works on the
   coral ground and the ink one without knowing which it is. */
const onGround = {
  backgroundColor: "color-mix(in oklab, currentColor 12%, transparent)",
};

function SpendingVisual() {
  return (
    <div className="flex flex-col gap-2">
      {[
        ["Dockside Coffee", "€3.40"],
        ["Pingo Doce", "€26.80"],
      ].map(([merchant, amount]) => (
        <div
          key={merchant}
          style={onGround}
          className="flex items-center justify-between gap-4 rounded-btn px-3 py-2.5"
        >
          <span className="text-sm font-medium">{merchant}</span>
          <span className="tnum text-sm font-medium">{amount}</span>
        </div>
      ))}
    </div>
  );
}

function PotsVisual() {
  return (
    <div className="flex flex-col gap-3">
      {[
        ["Holiday", "72%"],
        ["Tax bill", "40%"],
      ].map(([name, fill]) => (
        <div key={name}>
          <div className="flex items-baseline justify-between text-sm font-medium">
            <span>{name}</span>
            <span className="tnum">{fill}</span>
          </div>
          <div style={onGround} className="mt-1.5 h-2 rounded-pill">
            <div
              className="h-full rounded-pill bg-current"
              style={{ width: fill }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function InvoiceVisual() {
  const t = useT();
  return (
    <div style={onGround} className="rounded-btn px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">
          {t("site.home.invoiceLabel", { number: "0421" })}
        </span>
        <span className="tnum text-sm font-medium">€4,800</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <svg
          width="14"
          height="14"
          viewBox="0 0 18 18"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 9.3l3 2.9 7-7.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-sm">{t("site.home.invoiceMatched")}</span>
      </div>
    </div>
  );
}

function ProtectedVisual() {
  const t = useT();
  return (
    <div className="flex items-center gap-3">
      <svg
        width="34"
        height="38"
        viewBox="0 0 34 38"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M17 2l13 5v12c0 8.2-5.4 14.4-13 17-7.6-2.6-13-8.8-13-17V7z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect
          x="12"
          y="17"
          width="10"
          height="8"
          rx="1.6"
          fill="currentColor"
        />
        <path
          d="M14 17v-2.5a3 3 0 016 0V17"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
      <div>
        <p className="tnum text-xl font-medium leading-none">€100,000</p>
        <p className="mt-1 text-sm">{t("site.home.protectedNote")}</p>
      </div>
    </div>
  );
}

const faqs = [
  {
    q: "site.home.faq1Q",
    a: "site.home.faq1A",
  },
  {
    q: "site.home.faq2Q",
    a: "site.home.faq2A",
  },
  {
    q: "site.home.faq3Q",
    a: "site.home.faq3A",
  },
  {
    q: "site.home.faq4Q",
    a: "site.home.faq4A",
  },
];

export default function HomePage() {
  const t = useT();
  return (
    <>
      {/* Hero.

          The clip opens a little below the floating nav so the bar keeps
          its own ground, and dissolves into the page at the foot rather
          than ending on an edge.

          The copy sits inside the dissolve rather than over the picture.
          That is what lets it stay ink at normal weight: type laid across
          a sky needs either a scrim or its own weight to survive, and
          both read heavier than this page is. */}
      <section className="pt-8 sm:pt-14">
        <Container>
          <div className="relative isolate flex h-[min(76vh,760px)] min-h-[30rem] items-end overflow-hidden rounded-t-card bg-lifted">
            <BackgroundVideo
              src={videos.heroMeeting.src}
              srcMobile={videos.heroMeeting.srcMobile}
              poster={videos.heroMeeting.poster}
            />

            {/* Nothing at all across the top of the stage, which is where
                the picture has to stay untouched. An early ramp ends the
                photograph there and reads as a crop. The whole ramp then
                happens under the text, reaching the page colour well
                before the copy starts. Two elements because the phone
                needs a taller, steeper ramp than the desktop. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-[58%] bg-[linear-gradient(to_bottom,rgba(243,240,238,0)_0%,rgba(243,240,238,0.22)_12%,rgba(243,240,238,0.78)_26%,rgba(243,240,238,0.95)_44%,var(--color-canvas)_66%)] sm:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[80%] bg-[linear-gradient(to_bottom,rgba(243,240,238,0)_0%,rgba(243,240,238,0.28)_14%,rgba(243,240,238,0.84)_30%,rgba(243,240,238,0.97)_48%,var(--color-canvas)_68%)] sm:hidden"
            />

            <div className="relative z-20 w-full px-5 pb-8 sm:px-10 sm:pb-12">
              {/* The measure belongs on the h1, not the wrapper: `ch`
                  resolves against the element's own font-size, and the
                  wrapper inherits body copy. */}
              {/* Staged on load rather than on an observer: this is the
                  first thing painted, so there is no scroll to wait for.
                  The headline is uncovered from its own baseline, the two
                  lines under it follow one beat apart. */}
              <h1 className="enter-uncover max-w-[18ch] text-display">
                {t("site.home.heroTitle")}
              </h1>
              {/* ink-soft rather than slate: this copy sits higher in the
                  ramp than body text elsewhere, where a little of the
                  picture still shows through. */}
              <p
                style={{ "--enter-delay": "110ms" } as CSSProperties}
                className="enter mt-5 max-w-[42ch] text-lead text-ink-soft"
              >
                {t("site.home.heroLead")}
              </p>

              {/* Phone only. On desktop the nav pill is always on screen and
                  already carries "Open an account", so repeating it here
                  would be the same action twice in one view. The phone nav
                  collapses to a burger, so the hero has to carry it. */}
              <div
                style={{ "--enter-delay": "220ms" } as CSSProperties}
                className="enter mt-7 flex flex-col gap-3 sm:hidden"
              >
                <Button href="/current-account" tone="ink" className="w-full">
                  {t("site.openAccount")}
                </Button>
                <Button href="/savings" tone="outline" className="w-full">
                  {t("site.home.seeSavings")}
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <StatStrip
        items={stats.map((stat) => ({
          ...stat,
          label: t(stat.label),
          value: t(stat.value),
          note: t(stat.note),
        }))}
      />

      {/* Products: circular portraits placed off-grid, traced together by
          thin arcs so the set reads as a constellation, not a list. */}
      <Section className="relative overflow-hidden">
        <Container>
          <SectionHead
            ghost={t("site.home.productsGhost")}
            title={t("site.home.productsTitle")}
            lead={t("site.home.productsLead")}
          />

          {/* A constellation needs room to be off-grid, and a phone has
              none: stacked, the three portraits were just a long column
              with the arcs hidden. Below lg the same three cards are a
              swipeable track instead, the way the highlights are.

              One set of cards, not two. The track becomes the grid again
              at lg through `trackClass`, so nothing is duplicated and the
              browser is never asked to fetch these portraits twice.

              Released as one constellation: the portraits arrive left to
              right, then each arc is traced in behind the pair it joins.
              A line drawn to a circle that has not appeared yet points at
              nothing, so the arcs wait for both of their ends. */}
          <RevealGroup className="relative mt-20">
            <OrbitArc
              className="left-[20%] top-[6%] h-28 w-[28%]"
              delay={220}
            />
            <OrbitArc
              className="left-[54%] top-[20%] h-28 w-[28%]"
              delay={360}
            />
            <Carousel
              label={t("site.home.accountsCarousel")}
              slideClass="w-[84%] sm:w-[58%] lg:w-auto"
              trackClass="lg:grid lg:grid-cols-3 lg:gap-10 lg:overflow-x-visible lg:pb-0"
              controlsClass="lg:hidden"
            >
              {products.map((product, index) => (
                <PortraitCard
                  key={product.title}
                  index={index}
                  {...product}
                  title={t(product.title)}
                  body={t(product.body)}
                  meta={t(product.meta)}
                />
              ))}
            </Carousel>
          </RevealGroup>
        </Container>
      </Section>

      {/* What the account does, clustered rather than stacked as rows */}
      <Section className="bg-lifted">
        <Container>
          <FeatureCluster
            statement={t("site.home.featuresStatement")}
            cta={{ href: "/current-account", label: t("site.openAccount") }}
            cards={[
              {
                label: t("site.home.featureEveryday"),
                body: t("site.home.featureEverydayBody"),
                href: "/current-account",
                visual: <SpendingVisual />,
                tone: "coral",
              },
              {
                label: t("site.home.featureSaving"),
                body: t("site.home.featureSavingBody"),
                href: "/savings",
                visual: <PotsVisual />,
                tone: "ink",
              },
              {
                label: t("site.nav.business"),
                body: t("site.home.featureBusinessBody"),
                href: "/business-account",
                visual: <InvoiceVisual />,
                tone: "ink",
              },
              {
                label: t("site.home.featureProtected"),
                body: t("site.home.featureProtectedBody"),
                href: "/help",
                visual: <ProtectedVisual />,
                tone: "coral",
              },
            ]}
          />
        </Container>
      </Section>

      {/* Highlights: a real scroll-snap track, so a swipe or trackpad works */}
      <Section>
        <Container>
          <SectionHead
            ghost={t("site.home.whyGhost")}
            title={t("site.home.whyTitle")}
            lead={t("site.home.whyLead")}
          />
          <div className="mt-12">
            <Carousel
              label={t("site.home.highlightsCarousel")}
              autoplayMs={5000}
              slideClass="w-[88%] sm:w-[64%] lg:w-[48%]"
            >
              {[
                <SplitCard
                  key="fee"
                  title={t("site.home.cardFeeTitle")}
                  body={t("site.home.cardFeeBody")}
                  word={t("site.home.cardFeeWord")}
                  image={images.shopTill}
                  tone="bg-mint"
                />,
                <SplitCard
                  key="spending"
                  title={t("site.home.cardSpendingTitle")}
                  body={t("site.home.cardSpendingBody")}
                  word={t("site.home.cardSpendingWord")}
                  image={images.phoneInHand}
                  tone="bg-blush"
                />,
                <SplitCard
                  key="savings"
                  title={t("site.home.cardSavingsTitle")}
                  body={t("site.home.cardSavingsBody")}
                  word={t("site.nav.savings")}
                  image={images.holidayCoast}
                  tone="bg-butter"
                />,
                <SplitCard
                  key="travel"
                  title={t("site.home.cardTravelTitle")}
                  body={t("site.home.cardTravelBody")}
                  word={t("label.category.travel")}
                  image={images.planeAtGate}
                  tone="bg-sky"
                />,
                <SplitCard
                  key="support"
                  title={t("site.home.cardSupportTitle")}
                  body={t("site.home.cardSupportBody")}
                  word={t("site.home.support")}
                  image={images.deskPair}
                  tone="bg-lilac"
                />,
                <SplitCard
                  key="euro"
                  title={t("site.home.cardEuroTitle")}
                  body={t("site.home.cardEuroBody")}
                  word={t("site.home.cardEuroWord")}
                  image={images.movingIn}
                  tone="bg-mint"
                />,
              ]}
            </Carousel>
          </div>
        </Container>
      </Section>

      {/* Testimonial */}
      <Section>
        <Container>
          <Testimonial
            quote={t("site.home.testimonialQuote")}
            name="Nadia Reuben"
            role={t("site.home.testimonialRole")}
            image={images.columnedBuilding}
          />
        </Container>
      </Section>

      {/* Insights */}
      <Section className="pt-0">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead
              ghost={t("site.home.notesGhost")}
              title={t("site.home.notesTitle")}
            />
            <Link
              href="/help"
              className="group flex items-center gap-1 text-[0.92rem] font-medium transition-colors duration-200 hover:text-coral-deep"
            >
              <span className="underline-grow">{t("site.home.allNotes")}</span>
              <span className="arrow-swap w-4" aria-hidden="true">
                <span>
                  <span className="w-4 shrink-0">→</span>
                  <span className="w-4 shrink-0">→</span>
                </span>
              </span>
            </Link>
          </div>

          <RevealGroup className="mt-12 grid gap-5 md:grid-cols-3">
            {insights.map((note, index) => (
              <Link
                key={note.title}
                href={note.href}
                style={{ "--i": index } as CSSProperties}
                className={`reveal-item lift group flex flex-col rounded-card p-7 ${note.tone}`}
              >
                <h3 className="text-h3">{t(note.title)}</h3>
                <p className="mt-3 text-slate">{t(note.body)}</p>
                {/* Category rides with the other metadata rather than
                    sitting above the title as a second heading. */}
                {/* Spacing separates the metadata, so no glyph has to */}
                <p className="tnum mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-6 text-sm text-slate">
                  <span>{t(note.category)}</span>
                  <span>{note.date}</span>
                  <span>
                    {t("site.home.insightMinRead", { minutes: note.readingTime })}
                  </span>
                </p>
              </Link>
            ))}
          </RevealGroup>
        </Container>
      </Section>

      {/* FAQ */}
      <Section className="bg-lilac/60">
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.home.questionsGhost")}
              title={t("site.home.faqTitle")}
            />
            <Faq items={faqs.map((f) => ({ q: t(f.q), a: t(f.a) }))} />
          </div>
        </Container>
      </Section>

      {/* Branch photo band */}
      <Section className="pb-0 pt-16">
        <Container>
          <div className="grid items-center gap-10 rounded-card bg-mint p-7 sm:p-10 md:grid-cols-2">
            <Reveal>
              <h2 className="mt-3 text-h2">
                {t("site.home.branchesTitle")}
              </h2>
              <p className="mt-4 text-lead text-ink-soft">
                {t("site.home.branchesBody")}
              </p>
              <Button href="/help" tone="primary" className="mt-7">
                {t("site.home.findBranch")}
              </Button>
            </Reveal>
            <Reveal variant="wipe" delay={120}>
              <Image
                src={images.towers.src}
                alt={images.towers.alt}
                width={images.towers.width}
                height={images.towers.height}
                sizes="(max-width: 768px) 100vw, 520px"
                quality={85}
                className="aspect-[4/3] w-full rounded-card object-cover"
              />
            </Reveal>
          </div>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.home.ctaTitle")}
        body={t("site.home.ctaBody")}
        primary={{ href: "/current-account", label: t("site.openAccount") }}
        secondary={{ href: "/help", label: t("site.home.ctaSecondary") }}
        video={videos.conversation}
      />
    </>
  );
}

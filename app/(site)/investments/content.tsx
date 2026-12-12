"use client";

import Image from "next/image";
import { Faq } from "@/components/faq";
import { Reveal } from "@/components/reveal";
import {
  CtaBanner,
  FeatureRow,
  ProductHero,
  RateTable,
} from "@/components/sections";
import { Container, Section, SectionHead } from "@/components/ui";
import { images } from "@/lib/images";
import { useT } from "@/lib/i18n";

export function PageContent() {
  const t = useT();

  const charges = [
    {
      label: t("site.invest.chargePlatform"),
      value: "0.35%",
      note: t("site.invest.chargePlatformNote"),
    },
    {
      label: t("site.invest.chargeManager"),
      value: "0.12% – 0.28%",
      note: t("site.invest.chargeManagerNote"),
    },
    {
      label: t("site.invest.chargeDealing"),
      value: "€0",
      note: t("site.invest.chargeDealingNote"),
    },
    {
      label: t("site.invest.chargeExit"),
      value: "€0",
      note: t("site.invest.chargeExitNote"),
    },
  ];

  const faqs = [
    {
      q: t("site.invest.faq1q"),
      a: t("site.invest.faq1a"),
    },
    {
      q: t("site.invest.faq2q"),
      a: t("site.invest.faq2a"),
    },
    {
      q: t("site.invest.faq3q"),
      a: t("site.invest.faq3a"),
    },
  ];

  return (
    <>
      <ProductHero
        title={t("site.invest.heroTitle")}
        lead={t("site.invest.heroLead")}
        bullets={[
          t("site.invest.heroBulletFrom"),
          t("site.invest.heroBulletFee"),
          t("site.invest.heroBulletExit"),
        ]}
        primary={{ href: "/investments", label: t("site.invest.seeFunds") }}
        tone="bg-lilac"
        photo="/images/photos/whiteboard.jpg"
        aside={
          <Image
            src={images.readingBook.src}
            alt={images.readingBook.alt}
            width={images.readingBook.width}
            height={images.readingBook.height}
            sizes="(max-width: 768px) 100vw, 520px"
            quality={85}
            className="aspect-[4/3] w-full rounded-card object-cover"
          />
        }
      />

      <Section className="pt-0">
        <Container>
          {/* Risk copy rises like any other block, but nothing is ever
              gated behind it arriving; see the reveal notes in globals.css
              for the three ways the closed state cancels itself. */}
          <Reveal className="rounded-card border border-accent/45 bg-accent/10 px-6 py-5 text-[0.92rem] text-ink-soft">
            <strong className="font-medium text-ink">
              {t("site.invest.riskLead")}
            </strong>{" "}
            {t("site.invest.riskBody")}
          </Reveal>
        </Container>
      </Section>

      <Section className="bg-lifted pt-0">
        <Container>
          <div className="pt-16">
            <FeatureRow
              title={t("site.invest.mixTitle")}
              body={t("site.invest.mixBody")}
              points={[
                t("site.invest.mixPoint1"),
                t("site.invest.mixPoint2"),
                t("site.invest.mixPoint3"),
              ]}
              image={images.quietDesk}
            />
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
            <SectionHead
              ghost={t("site.invest.chargesGhost")}
              title={t("site.invest.chargesTitle")}
              lead={t("site.invest.chargesLead")}
            />
            <RateTable
              caption={t("site.invest.chargesCaption")}
              rows={charges}
            />
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.invest.questionsGhost")}
              title={t("site.invest.questionsTitle")}
            />
            <Faq items={faqs} />
          </div>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.invest.ctaTitle")}
        body={t("site.invest.ctaBody")}
        primary={{ href: "/investments", label: t("site.invest.seeFunds") }}
        secondary={{ href: "/savings", label: t("site.invest.ctaSecondary") }}
      />
    </>
  );
}

"use client";

import Image from "next/image";
import { Faq } from "@/components/faq";
import { CtaBanner, ProductHero, RateTable } from "@/components/sections";
import { Container, Section, SectionHead } from "@/components/ui";
import { images } from "@/lib/images";
import { useT } from "@/lib/i18n";

export function PageContent() {
  const t = useT();

  const rates = [
    {
      label: "€1,000 – €2,999",
      value: "12.9% APR",
      note: t("site.loans.ratesNote1"),
    },
    {
      label: "€3,000 – €7,499",
      value: "8.9% APR",
      note: t("site.loans.ratesNote2"),
    },
    {
      label: "€7,500 – €15,000",
      value: "6.9% APR",
      note: t("site.loans.ratesNote3"),
    },
    {
      label: "€15,001 – €25,000",
      value: "7.4% APR",
      note: t("site.loans.ratesNote3"),
    },
  ];

  const faqs = [
    {
      q: t("site.loans.faq1q"),
      a: t("site.loans.faq1a"),
    },
    {
      q: t("site.loans.faq2q"),
      a: t("site.loans.faq2a"),
    },
    {
      q: t("site.loans.faq3q"),
      a: t("site.loans.faq3a"),
    },
  ];

  return (
    <>
      <ProductHero
        title={t("site.loans.heroTitle")}
        lead={t("site.loans.heroLead")}
        bullets={[
          t("site.loans.heroBulletRange"),
          t("site.loans.heroBulletApr"),
          t("site.loans.heroBulletFee"),
        ]}
        primary={{ href: "/loans", label: t("site.loans.checkRate") }}
        tone="bg-butter"
        photo="/images/photos/handshake.jpg"
        aside={
          <Image
            src={images.readingByWindow.src}
            alt={images.readingByWindow.alt}
            width={images.readingByWindow.width}
            height={images.readingByWindow.height}
            sizes="(max-width: 768px) 100vw, 520px"
            quality={85}
            className="aspect-[4/3] w-full rounded-card object-cover"
          />
        }
      />

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
            <SectionHead
              ghost={t("site.loans.ratesGhost")}
              title={t("site.loans.ratesTitle")}
              lead={t("site.loans.ratesLead")}
            />
            <RateTable
              caption={t("site.loans.ratesCaption")}
              rows={rates}
            />
          </div>
        </Container>
      </Section>

      <Section className="bg-lifted pt-0">
        <Container>
          <div className="mt-16 grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.loans.questionsGhost")}
              title={t("site.loans.questionsTitle")}
            />
            <Faq items={faqs} />
          </div>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.loans.ctaTitle")}
        body={t("site.loans.ctaBody")}
        primary={{ href: "/loans", label: t("site.loans.checkRate") }}
        secondary={{ href: "/help", label: t("site.loans.ctaSecondary") }}
      />
    </>
  );
}

"use client";

import Image from "next/image";
import { Faq } from "@/components/faq";
import {
  CtaBanner,
  FeatureRow,
  ProductHero,
  RateTable,
  StatStrip,
} from "@/components/sections";
import { Container, Section, SectionHead } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { images } from "@/lib/images";

const rates = [
  {
    label: "site.savings.rateInstant",
    value: "4.30% AER",
    note: "site.savings.rateInstantNote",
  },
  {
    label: "site.savings.rate1y",
    value: "4.55% AER",
    note: "site.savings.rateTermNote",
  },
  {
    label: "site.savings.rate2y",
    value: "4.40% AER",
    note: "site.savings.rateTermNote",
  },
];

const stats = [
  {
    label: "site.savings.statInstantLabel",
    value: "4.30%",
    note: "site.savings.statInstantNote",
  },
  {
    label: "site.savings.statMinLabel",
    value: "€1",
    note: "site.savings.statMinNote",
  },
  {
    label: "site.savings.statInterestLabel",
    value: "site.savings.statInterestValue",
    note: "site.savings.statInterestNote",
  },
  {
    label: "site.savings.statPotsLabel",
    value: "20",
    note: "site.savings.statPotsNote",
  },
];

const faqs = [
  {
    q: "site.savings.faq1Q",
    a: "site.savings.faq1A",
  },
  {
    q: "site.savings.faq2Q",
    a: "site.savings.faq2A",
  },
  {
    q: "site.savings.faq3Q",
    a: "site.savings.faq3A",
  },
];

export function PageContent() {
  const t = useT();
  return (
    <>
      <ProductHero
        title={t("site.savings.heroTitle")}
        lead={t("site.savings.heroLead")}
        bullets={[
          t("site.savings.heroBulletRate"),
          t("site.savings.heroBulletFrom"),
          t("site.savings.heroBulletProtected"),
        ]}
        primary={{ href: "/savings", label: t("site.savings.heroCta") }}
        tone="bg-mint"
        photo="/images/photos/team-table.jpg"
        aside={
          <Image
            src={images.officeLounge.src}
            alt={images.officeLounge.alt}
            width={images.officeLounge.width}
            height={images.officeLounge.height}
            sizes="(max-width: 768px) 100vw, 520px"
            quality={85}
            className="aspect-[4/3] w-full rounded-card object-cover"
          />
        }
      />

      <StatStrip
        items={stats.map((stat) => ({
          ...stat,
          label: t(stat.label),
          value: t(stat.value),
          note: t(stat.note),
        }))}
      />

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
            <SectionHead
              ghost={t("site.savings.ratesGhost")}
              title={t("site.savings.ratesTitle")}
              lead={t("site.savings.ratesLead")}
            />
            <RateTable
              caption={t("site.savings.rateCaption")}
              rows={rates.map((rate) => ({
                ...rate,
                label: t(rate.label),
                note: t(rate.note),
              }))}
            />
          </div>
        </Container>
      </Section>

      <Section className="bg-lifted">
        <Container>
          <FeatureRow
            title={t("site.savings.featureTitle")}
            body={t("site.savings.featureBody")}
            points={[
              t("site.savings.featurePoint1"),
              t("site.savings.featurePoint2"),
              t("site.savings.featurePoint3"),
            ]}
            image={images.journalPlanning}
          />
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.savings.questionsGhost")}
              title={t("site.savings.questionsTitle")}
            />
            <Faq items={faqs.map((f) => ({ q: t(f.q), a: t(f.a) }))} />
          </div>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.savings.ctaTitle")}
        body={t("site.savings.ctaBody")}
        primary={{ href: "/savings", label: t("site.savings.ctaOpen") }}
        secondary={{ href: "/investments", label: t("site.savings.ctaInvest") }}
      />
    </>
  );
}

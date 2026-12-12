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
import { videos } from "@/lib/video";

const stats = [
  {
    label: "site.business.stats.opensIn",
    value: "site.business.stats.opensInValue",
    note: "site.business.stats.opensInNote",
  },
  {
    label: "site.business.stats.monthlyFee",
    value: "€0",
    note: "site.business.stats.monthlyFeeNote",
  },
  {
    label: "site.business.stats.creditFrom",
    value: "€25k",
    note: "site.business.stats.creditFromNote",
  },
  {
    label: "site.business.stats.lendingDecision",
    value: "site.business.stats.lendingDecisionValue",
    note: "site.business.stats.lendingDecisionNote",
  },
];

const fees = [
  {
    label: "site.business.fees.soleTrader",
    value: "€0",
    note: "site.business.fees.perMonth",
  },
  {
    label: "site.business.fees.limitedCompany",
    value: "€9",
    note: "site.business.fees.limitedCompanyNote",
  },
  {
    label: "site.business.fees.sepaTransfers",
    value: "€0",
    note: "site.business.fees.unlimited",
  },
  {
    label: "site.business.fees.cashDeposits",
    value: "0.6%",
    note: "site.business.fees.cashDepositsNote",
  },
  {
    label: "site.business.fees.workingCapital",
    value: "Euribor + 1.25%",
    note: "site.business.fees.workingCapitalNote",
  },
];

const faqs = [
  {
    q: "site.business.faq.whoCanOpen",
    a: "site.business.faq.whoCanOpenAnswer",
  },
  {
    q: "site.business.faq.namedContact",
    a: "site.business.faq.namedContactAnswer",
  },
  {
    q: "site.business.faq.accountingTools",
    a: "site.business.faq.accountingToolsAnswer",
  },
];

export function PageContent() {
  const t = useT();
  return (
    <>
      <ProductHero
        title={t("site.business.hero.title")}
        lead={t("site.business.hero.lead")}
        bullets={[
          t("site.business.hero.bullet1"),
          t("site.business.hero.bullet2"),
          t("site.business.hero.bullet3"),
        ]}
        primary={{
          href: "/business-account",
          label: t("site.business.hero.cta"),
        }}
        tone="bg-mint"
        photo="/images/photos/team-work.jpg"
        aside={
          <Image
            src={images.workshopWall.src}
            alt={images.workshopWall.alt}
            width={images.workshopWall.width}
            height={images.workshopWall.height}
            sizes="(max-width: 768px) 100vw, 520px"
            quality={85}
            className="aspect-[4/3] w-full rounded-card object-cover"
          />
        }
      />

      <StatStrip
        items={stats.map((stat) => ({
          label: t(stat.label),
          value: t(stat.value),
          note: t(stat.note),
        }))}
      />

      <Section className="bg-lifted">
        <Container>
          <div className="flex flex-col gap-20 sm:gap-28">
            <FeatureRow
              title={t("site.business.features.invoicesTitle")}
              body={t("site.business.features.invoicesBody")}
              points={[
                t("site.business.features.invoicesPoint1"),
                t("site.business.features.invoicesPoint2"),
                t("site.business.features.invoicesPoint3"),
              ]}
              image={images.tailorAtLaptop}
            />
            <FeatureRow
              title={t("site.business.features.creditTitle")}
              body={t("site.business.features.creditBody")}
              points={[
                t("site.business.features.creditPoint1"),
                t("site.business.features.creditPoint2"),
                t("site.business.features.creditPoint3"),
              ]}
              image={images.benchTools}
              reverse
            />
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
            <SectionHead
              ghost={t("site.business.fees.ghost")}
              title={t("site.business.fees.title")}
              lead={t("site.business.fees.lead")}
            />
            <RateTable
              caption={t("site.business.fees.caption")}
              rows={fees.map((fee) => ({
                label: t(fee.label),
                value: fee.value,
                note: t(fee.note),
              }))}
            />
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.business.faq.ghost")}
              title={t("site.business.faq.title")}
            />
            <Faq
              items={faqs.map((faq) => ({
                q: t(faq.q),
                a: t(faq.a),
              }))}
            />
          </div>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.business.cta.title")}
        body={t("site.business.cta.body")}
        primary={{
          href: "/business-account",
          label: t("site.business.cta.primary"),
        }}
        secondary={{ href: "/help", label: t("site.business.cta.secondary") }}
        video={videos.corporateBuilding}
      />
    </>
  );
}

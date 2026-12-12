"use client";

import { CardMock } from "@/components/card-mock";
import { Faq } from "@/components/faq";
import {
  CtaBanner,
  FeatureRow,
  ProductHero,
  RateTable,
} from "@/components/sections";
import { Container, Section, SectionHead } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { images } from "@/lib/images";

const fees: { label: string; value: string; note?: string }[] = [
  { label: "site.current.feeMonthly", value: "€0" },
  {
    label: "site.current.feeCardAbroad",
    value: "€0",
    note: "site.current.feeCardAbroadNote",
  },
  {
    label: "site.current.feeCashAbroad",
    value: "€0",
    note: "site.current.feeCashAbroadNote",
  },
  {
    label: "site.current.feeOverdraft",
    value: "19.9% EAR",
    note: "site.current.feeOverdraftNote",
  },
  {
    label: "site.current.feeUnarranged",
    value: "€0",
    note: "site.current.feeUnarrangedNote",
  },
];

const faqs = [
  {
    q: "site.current.faq1Q",
    a: "site.current.faq1A",
  },
  {
    q: "site.current.faq2Q",
    a: "site.current.faq2A",
  },
  {
    q: "site.current.faq3Q",
    a: "site.current.faq3A",
  },
];

export function PageContent() {
  const t = useT();
  return (
    <>
      <ProductHero
        title={t("site.current.heroTitle")}
        lead={t("site.current.heroLead")}
        bullets={[
          t("site.current.heroBulletFee"),
          t("site.current.heroBulletFree"),
          t("site.current.heroBulletProtected"),
        ]}
        primary={{ href: "/current-account", label: t("site.openAccount") }}
        tone="bg-sky"
        photo="/images/photos/desk-phone.jpg"
        aside={<CardMock className="ml-auto" />}
      />

      <Section className="bg-lifted">
        <Container>
          <div className="flex flex-col gap-20 sm:gap-28">
            <FeatureRow
              title={t("site.current.featurePaymentsTitle")}
              body={t("site.current.featurePaymentsBody")}
              points={[
                t("site.current.featurePaymentsPoint1"),
                t("site.current.featurePaymentsPoint2"),
                t("site.current.featurePaymentsPoint3"),
              ]}
              image={images.deskPair}
            />
            <FeatureRow
              title={t("site.current.featureBalanceTitle")}
              body={t("site.current.featureBalanceBody")}
              points={[
                t("site.current.featureBalancePoint1"),
                t("site.current.featureBalancePoint2"),
                t("site.current.featureBalancePoint3"),
              ]}
              image={images.billsAhead}
              reverse
            />
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
            <SectionHead
              ghost={t("site.current.feesGhost")}
              title={t("site.current.feesTitle")}
              lead={t("site.current.feesLead")}
            />
            <RateTable
              caption={t("site.current.rateCaption")}
              rows={fees.map((fee) => ({
                ...fee,
                label: t(fee.label),
                note: fee.note ? t(fee.note) : undefined,
              }))}
            />
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.current.questionsGhost")}
              title={t("site.current.questionsTitle")}
            />
            <Faq items={faqs.map((f) => ({ q: t(f.q), a: t(f.a) }))} />
          </div>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.current.ctaTitle")}
        body={t("site.current.ctaBody")}
        primary={{ href: "/current-account", label: t("site.current.ctaStart") }}
        secondary={{ href: "/premium", label: t("site.current.ctaCompare") }}
      />
    </>
  );
}

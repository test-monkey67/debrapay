"use client";

import type { CSSProperties } from "react";
import { Faq } from "@/components/faq";
import { RevealGroup } from "@/components/reveal";
import { CardMock } from "@/components/card-mock";
import { CtaBanner, ProductHero } from "@/components/sections";
import { Button, Container, Section, SectionHead } from "@/components/ui";
import { useT } from "@/lib/i18n";

type Plan = {
  name: string;
  price: string;
  cadence: string;
  summary: string;
  features: string[];
  featured?: boolean;
};

const plans: Plan[] = [
  {
    name: "site.premium.plans.standard",
    price: "€0",
    cadence: "site.premium.plans.perMonth",
    summary: "site.premium.plans.standardSummary",
    features: [
      "site.premium.plans.standardFeature1",
      "site.premium.plans.standardFeature2",
      "site.premium.plans.standardFeature3",
      "site.premium.plans.standardFeature4",
    ],
  },
  {
    name: "site.premium.plans.plus",
    price: "€5",
    cadence: "site.premium.plans.perMonth",
    summary: "site.premium.plans.plusSummary",
    featured: true,
    features: [
      "site.premium.plans.plusFeature1",
      "site.premium.plans.plusFeature2",
      "site.premium.plans.plusFeature3",
      "site.premium.plans.plusFeature4",
      "site.premium.plans.plusFeature5",
    ],
  },
  {
    name: "site.premium.plans.premium",
    price: "€17",
    cadence: "site.premium.plans.perMonth",
    summary: "site.premium.plans.premiumSummary",
    features: [
      "site.premium.plans.premiumFeature1",
      "site.premium.plans.premiumFeature2",
      "site.premium.plans.premiumFeature3",
      "site.premium.plans.premiumFeature4",
      "site.premium.plans.premiumFeature5",
      "site.premium.plans.premiumFeature6",
    ],
  },
];

const faqs = [
  {
    q: "site.premium.faq.changePlan",
    a: "site.premium.faq.changePlanAnswer",
  },
  {
    q: "site.premium.faq.minimumTerm",
    a: "site.premium.faq.minimumTermAnswer",
  },
  {
    q: "site.premium.faq.underwriters",
    a: "site.premium.faq.underwritersAnswer",
  },
];

export function PageContent() {
  const t = useT();
  return (
    <>
      <ProductHero
        title={t("site.premium.hero.title")}
        lead={t("site.premium.hero.lead")}
        bullets={[
          t("site.premium.hero.bullet1"),
          t("site.premium.hero.bullet2"),
          t("site.premium.hero.bullet3"),
        ]}
        primary={{ href: "/premium", label: t("site.premium.hero.comparePlans") }}
        tone="bg-butter"
        photo="/images/photos/celebrate.jpg"
        aside={<CardMock className="ml-auto" />}
      />

      <Section className="bg-lifted">
        <Container>
          <SectionHead
            ghost={t("site.premium.plans.ghost")}
            title={t("site.premium.plans.title")}
            lead={t("site.premium.plans.lead")}
          />
          {/* Left to right, which is the order the prices are meant to be
              read in: the free one lands before the paid ones do */}
          <RevealGroup className="mt-12 grid gap-5 lg:grid-cols-3">
            {plans.map((plan, index) => (
              <div
                key={plan.name}
                style={{ "--i": index } as CSSProperties}
                className={`reveal-item flex flex-col rounded-card border p-7 ${
                  plan.featured
                    ? "border-accent bg-lifted"
                    : "border-line bg-lifted"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-h3">{t(plan.name)}</h3>
                  {plan.featured ? (
                    <span className="rounded-pill bg-accent/15 px-3 py-1 text-[0.72rem] uppercase tracking-[0.12em] text-accent-deep">
                      {t("site.premium.plans.mostChosen")}
                    </span>
                  ) : null}
                </div>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="tnum text-[clamp(1.875rem,1.57rem+1.29vw,2.4rem)] leading-none">
                    {plan.price}
                  </span>
                  <span className="text-[0.9rem] text-ink-soft">
                    {t(plan.cadence)}
                  </span>
                </p>
                <p className="mt-3 text-[0.95rem] text-ink-soft">
                  {t(plan.summary)}
                </p>
                {/* A tick says "included in this plan"; a dot said nothing */}
                <ul className="mt-6 flex flex-col gap-3 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        className="mt-1 shrink-0 text-accent-deep"
                      >
                        <path
                          d="M3 8.4l3.2 3.1L13 4.8"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="text-slate">{t(feature)}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  href="/current-account"
                  tone={plan.featured ? "primary" : "outline"}
                  className="mt-8 w-full"
                >
                  {t("site.premium.plans.choose", { name: t(plan.name) })}
                </Button>
              </div>
            ))}
          </RevealGroup>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.premium.faq.ghost")}
              title={t("site.premium.faq.title")}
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
        title={t("site.premium.cta.title")}
        body={t("site.premium.cta.body")}
        primary={{
          href: "/current-account",
          label: t("site.premium.cta.primary"),
        }}
      />
    </>
  );
}

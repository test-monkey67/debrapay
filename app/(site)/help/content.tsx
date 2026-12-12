"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { RevealGroup } from "@/components/reveal";
import { Faq } from "@/components/faq";
import { CtaBanner, PageIntro } from "@/components/sections";
import { videos } from "@/lib/video";
import { Container, Section, SectionHead } from "@/components/ui";
import { useT } from "@/lib/i18n";

const topics = [
  {
    title: "site.help.topics.cards",
    body: "site.help.topics.cardsBody",
    href: "/help",
  },
  {
    title: "site.help.topics.switching",
    body: "site.help.topics.switchingBody",
    href: "/current-account",
  },
  {
    title: "site.help.topics.fraud",
    body: "site.help.topics.fraudBody",
    href: "/help",
  },
  {
    title: "site.help.topics.moneyWorries",
    body: "site.help.topics.moneyWorriesBody",
    href: "/loans",
  },
  {
    title: "site.help.topics.accounts",
    body: "site.help.topics.accountsBody",
    href: "/help",
  },
  {
    title: "site.help.topics.complaints",
    body: "site.help.topics.complaintsBody",
    href: "/help",
  },
];

const faqs = [
  {
    q: "site.help.faq.lostCard",
    a: "site.help.faq.lostCardAnswer",
  },
  {
    q: "site.help.faq.scammed",
    a: "site.help.faq.scammedAnswer",
  },
  {
    q: "site.help.faq.complaint",
    a: "site.help.faq.complaintAnswer",
  },
  {
    q: "site.help.faq.repayments",
    a: "site.help.faq.repaymentsAnswer",
  },
];

export function PageContent() {
  const t = useT();
  return (
    <>
      <PageIntro
        ghost={t("site.help")}
        title={t("site.help.intro.title")}
        lead={t("site.help.intro.lead")}
        photo="/images/photos/advisor.jpg"
      />

      <Section className="pt-4">
        <Container>
          <RevealGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic, index) => (
              <Link
                key={topic.title}
                href={topic.href}
                style={{ "--i": index } as CSSProperties}
                className="reveal-item lift group rounded-card border border-line bg-lifted p-6 transition-colors duration-200 hover:border-accent/40"
              >
                <h2 className="text-h3">{t(topic.title)}</h2>
                <p className="mt-2.5 text-[0.93rem] text-ink-soft">
                  {t(topic.body)}
                </p>
                <span className="mt-5 flex w-fit items-center gap-1 text-[0.88rem] font-medium">
                  {t("site.help.readMore")}
                  <span className="arrow-swap w-4" aria-hidden="true">
                    <span>
                      <span className="w-4 shrink-0">→</span>
                      <span className="w-4 shrink-0">→</span>
                    </span>
                  </span>
                </span>
              </Link>
            ))}
          </RevealGroup>
        </Container>
      </Section>

      <Section className="bg-lifted">
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.help.faq.ghost")}
              title={t("site.help.faq.title")}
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

      <Section>
        <Container>
          <RevealGroup className="grid gap-6 sm:grid-cols-3">
            {[
              {
                label: t("site.help.contact.email"),
                value: "hello@debrapay.com",
                note: t("site.help.contact.emailNote"),
              },
              {
                label: t("site.help.contact.inApp"),
                value: t("site.help.contact.inAppValue"),
                note: t("site.help.contact.inAppNote"),
              },
              {
                label: t("site.help.contact.lostCard"),
                value: t("site.help.contact.lostCardValue"),
                note: t("site.help.contact.lostCardNote"),
              },
            ].map((item, index) => (
              <div
                key={item.label}
                style={{ "--i": index } as CSSProperties}
                className="reveal-item rounded-card border border-line bg-lifted p-6"
              >
                <p className="eyebrow text-ink-soft/70">{item.label}</p>
                <p className="tnum mt-3 text-h3">{item.value}</p>
                <p className="mt-1.5 text-[0.85rem] text-ink-soft">
                  {item.note}
                </p>
              </div>
            ))}
          </RevealGroup>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.help.cta.title")}
        body={t("site.help.cta.body")}
        primary={{ href: "/help", label: t("site.help.cta.primary") }}
        video={videos.legal}
      />
    </>
  );
}

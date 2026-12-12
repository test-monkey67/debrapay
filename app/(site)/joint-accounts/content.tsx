"use client";

import Image from "next/image";
import { Faq } from "@/components/faq";
import { CtaBanner, FeatureRow, ProductHero } from "@/components/sections";
import { Container, Section, SectionHead } from "@/components/ui";
import { images } from "@/lib/images";
import { useT } from "@/lib/i18n";

export function PageContent() {
  const t = useT();

  const faqs = [
    {
      q: t("site.joint.faq1q"),
      a: t("site.joint.faq1a"),
    },
    {
      q: t("site.joint.faq2q"),
      a: t("site.joint.faq2a"),
    },
    {
      q: t("site.joint.faq3q"),
      a: t("site.joint.faq3a"),
    },
    {
      q: t("site.joint.faq4q"),
      a: t("site.joint.faq4a"),
    },
  ];

  return (
    <>
      <ProductHero
        title={t("site.joint.heroTitle")}
        lead={t("site.joint.heroLead")}
        bullets={[
          t("site.joint.heroBulletFee"),
          t("site.joint.heroBulletOpen"),
          t("site.joint.heroBulletAccess"),
        ]}
        primary={{ href: "/joint-accounts", label: t("site.joint.openAccount") }}
        tone="bg-blush"
        photo="/images/photos/support-phone.jpg"
        aside={
          <Image
            src={images.coupleWalking.src}
            alt={images.coupleWalking.alt}
            width={images.coupleWalking.width}
            height={images.coupleWalking.height}
            sizes="(max-width: 768px) 100vw, 520px"
            quality={85}
            className="aspect-[4/3] w-full rounded-card object-cover"
          />
        }
      />

      <Section className="bg-lifted">
        <Container>
          <div className="flex flex-col gap-20 sm:gap-28">
            <FeatureRow
              title={t("site.joint.owesTitle")}
              body={t("site.joint.owesBody")}
              points={[
                t("site.joint.owesPoint1"),
                t("site.joint.owesPoint2"),
                t("site.joint.owesPoint3"),
              ]}
              image={images.meetingRoom}
            />
            <FeatureRow
              title={t("site.joint.privacyTitle")}
              body={t("site.joint.privacyBody")}
              points={[
                t("site.joint.privacyPoint1"),
                t("site.joint.privacyPoint2"),
                t("site.joint.privacyPoint3"),
              ]}
              image={images.workingAlone}
              reverse
            />
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
            <SectionHead
              ghost={t("site.joint.questionsGhost")}
              title={t("site.joint.questionsTitle")}
            />
            <Faq items={faqs} />
          </div>
        </Container>
      </Section>

      <CtaBanner
        title={t("site.joint.ctaTitle")}
        body={t("site.joint.ctaBody")}
        primary={{ href: "/current-account", label: t("site.joint.ctaPrimary") }}
        secondary={{ href: "/help", label: t("site.joint.ctaSecondary") }}
      />
    </>
  );
}

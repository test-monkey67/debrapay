"use client";

import Link from "next/link";
import { navGroups } from "@/lib/nav";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";

/**
 * The sitemap, the way out, and the language.
 *
 * The two Portuguese scheme names below are proper nouns — they name a
 * regulator and a fund, not a thing — so they are the same words in every
 * language and are not in the catalogue.
 */
const company: { key: MessageKey; href: string }[] = [
  { key: "site.login", href: "/login" },
  { key: "site.helpCentre", href: "/help" },
  { key: "site.contactUs", href: "/help" },
  { key: "site.careers", href: "/help" },
];

const legal = [
  { label: "Provedor do Cliente", href: "/help", external: true },
  { label: "Fundo de Garantia de Depósitos", href: "/help", external: true },
];

export function SiteFooter() {
  const t = useT();

  const columns: {
    key: string;
    heading: string;
    links: { label: string; href: string; external?: boolean }[];
  }[] = [
    ...navGroups.map((group) => ({
      key: group.key,
      heading: t(group.key),
      links: group.columns.flatMap((column) =>
        column.links.map((link) => ({
          label: t(link.key),
          href: link.href,
          external: false,
        })),
      ),
    })),
    {
      key: "site.company",
      heading: t("site.company"),
      links: company.map((link) => ({
        label: t(link.key),
        href: link.href,
        external: false,
      })),
    },
    { key: "site.needHelp", heading: t("site.needHelp"), links: legal },
  ];

  return (
    <footer className="bg-ink text-canvas">
      <div className="mx-auto w-full max-w-[1280px] px-6 pb-12 pt-24 sm:px-12 sm:pt-28">
        {/* Conversational headline, the way you would open a message */}
        <h2 className="max-w-[20ch] text-h2">{t("site.footerHeadline")}</h2>

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
          <a
            href="mailto:hello@caixadecredito.pt"
            className="inline-flex items-center gap-1.5 border-b border-canvas/35 pb-1 transition-colors duration-200 hover:border-coral hover:text-coral"
          >
            hello@caixadecredito.pt
            <span aria-hidden="true">↗</span>
          </a>
          {/* The same door as the header's, repeated at the foot of the
              page: someone who has read to the bottom is exactly the
              person who was looking for it. */}
          <Link
            href="/login"
            className="underline-grow inline-flex items-center gap-1 text-canvas transition-colors duration-200 hover:text-coral"
          >
            {t("site.loginBanking")}
          </Link>
        </div>

        <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((column) => (
            <div key={column.key}>
              <h3 className="eyebrow mb-5 text-canvas/50">{column.heading}</h3>
              <ul className="flex flex-col gap-3 text-sm">
                {column.links.map((link) => (
                  <li key={`${column.key}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="underline-grow inline-flex items-center gap-1 text-canvas/80 transition-colors duration-200 hover:text-coral"
                    >
                      {link.label}
                      {link.external ? <span aria-hidden="true">↗</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Oversized wordmark, cropped to the gutter. No `aria-label`: the
            link's own text already names it, and a label that repeats the
            words would be one more string to translate for nothing. */}
        <div className="mt-20 overflow-hidden">
          <Link
            href="/"
            className="block text-[clamp(2.25rem,10vw-1rem,8rem)] font-medium leading-[0.82] tracking-[-0.045em] transition-colors duration-[400ms] hover:text-coral"
          >
            Caixa de Crédito
          </Link>
        </div>

        <div className="mt-12 flex flex-col gap-6 border-t border-canvas/30 pt-8 text-sm text-canvas/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <p>{t("site.copyright", { year: new Date().getFullYear() })}</p>
            <p className="tnum">{t("site.depositGuarantee")}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

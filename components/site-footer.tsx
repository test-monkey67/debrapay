"use client";

import Link from "next/link";
import { navGroups } from "@/lib/nav";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import { Wordmark } from "./wordmark";

/**
 * The sitemap, the legal block and the way back in.
 *
 * A light footer on the page's own grey, so the last band of a page reads
 * as the end of the document rather than a second, darker product.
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

const legalLinks = [
  "Website terms",
  "Legal agreements",
  "Privacy",
  "Complaints",
];

const security = [
  { label: "Provedor do Cliente", href: "/help" },
  { label: "Fundo de Garantia de Depósitos", href: "/help" },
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
    {
      key: "footer.legal",
      heading: "Legal",
      links: legalLinks.map((label) => ({ label, href: "/help" })),
    },
    {
      key: "site.needHelp",
      heading: t("site.needHelp"),
      links: security.map((link) => ({ ...link, external: true })),
    },
  ];

  return (
    <footer className="home-ref relative isolate mt-2 overflow-hidden bg-night text-canvas pt-16 pb-10 md:pt-24">
      {/* The watermark: the name again, set in the serif at the size of a
          wall and faded into the ground, so the sitemap above it stays the
          subject. */}
      <span
        aria-hidden="true"
        className="serif pointer-events-none absolute inset-x-0 -bottom-3 -z-10 select-none text-center text-[clamp(4.5rem,20vw,16rem)] leading-[0.85] whitespace-nowrap text-canvas/[0.08] [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)]"
      >
        Debrapay
      </span>

      <div className="relative mx-auto w-full max-w-[1080px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-12 lg:flex-row lg:gap-16">
          <div className="flex max-w-sm flex-col items-start">
            <Wordmark tone="canvas" className="mb-5" />
            <p className="text-[13px] leading-relaxed text-white/55">
              A bank built for how people actually handle money: everyday
              banking, savings and payments in one clear, intelligent app.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-12 md:gap-16">
            {columns.map((column) => (
              <div key={column.key} className="flex flex-col">
                <h3 className="mb-4 text-[11px] font-medium uppercase tracking-[0.09em] text-white/45">
                  {column.heading}
                </h3>
                <ul className="space-y-3">
                  {column.links.map((link) => (
                    <li key={`${column.key}-${link.label}`}>
                      <Link
                        href={link.href}
                        className="inline-flex items-center gap-1 text-[12px] text-white/65 transition-colors duration-200 hover:text-white"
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
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/12 pt-5 text-[12px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("site.copyright", { year: new Date().getFullYear() })}</p>
          <div className="flex flex-wrap items-center gap-6">
            {legalLinks.map((label) => (
              <Link
                key={label}
                href="/help"
                className="transition-colors duration-200 hover:text-white"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <p className="tnum mt-8 max-w-[90ch] text-[11px] leading-[1.6] text-white/35">
          {t("site.depositGuarantee")}
        </p>
      </div>
    </footer>
  );
}

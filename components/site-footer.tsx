"use client";

import Link from "next/link";
import { navGroups } from "@/lib/nav";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import { Wordmark } from "./wordmark";

/**
 * The sitemap, the legal block and the way back in.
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
    <footer className="home-ref border-t border-line bg-canvas">
      <div className="mx-auto w-full max-w-[1440px] px-5 pt-16 pb-10 sm:px-10 sm:pt-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((column) => (
            <div key={column.key}>
              <h3 className="text-[13px] font-medium text-slate">
                {column.heading}
              </h3>
              <ul className="mt-4 flex flex-col gap-3 text-[14px]">
                {column.links.map((link) => (
                  <li key={`${column.key}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="inline-flex items-center gap-1 text-ink transition-opacity duration-200 hover:opacity-60"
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

        <div className="mt-16 flex flex-col gap-8 border-t border-line pt-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-4">
            <Wordmark />
            <p className="text-[13px] text-slate">
              {t("site.copyright", { year: new Date().getFullYear() })}
            </p>
            <p className="tnum max-w-[70ch] text-[12px] leading-[1.5] text-slate/80">
              {t("site.depositGuarantee")}
            </p>
          </div>
          <Link
            href="/login"
            className="w-fit shrink-0 rounded-pill bg-ink px-5 py-2.5 text-[14px] font-medium text-canvas transition-colors duration-200 hover:bg-black"
          >
            {t("site.loginBanking")}
          </Link>
        </div>
      </div>
    </footer>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { AuthProviders } from "./app/auth-bits";
import { Wordmark } from "./wordmark";

/**
 * The frame around signing in and opening an account: the form on white,
 * and on a wide screen a photograph beside it, so the step from the
 * marketing site into the bank feels like going further into the same
 * place rather than to another one.
 *
 * The language switch lives in the root layout, where it is on every
 * page, including this one.
 */
/* Each door into the bank opens on its own photograph and its own line,
   so signing in, opening an account, resetting a password and confirming
   an email do not all look like the same room. */
const panels = [
  {
    href: "/open-account",
    photo: "/images/photos/auth-open.jpg",
    head: "An account",
    serif: "open in ten minutes.",
  },
  {
    href: "/forgot-password",
    photo: "/images/photos/auth-forgot.jpg",
    head: "A quiet",
    serif: "way back in.",
  },
  {
    href: "/verify-email",
    photo: "/images/photos/auth-verify.jpg",
    head: "One code, then",
    serif: "you are in.",
  },
  {
    href: "/login",
    photo: "/images/photos/auth-login.jpg",
    head: "Your money,",
    serif: "still where you left it.",
  },
];

export function AuthFrame({ children }: Readonly<{ children: ReactNode }>) {
  const t = useT();
  const path = usePathname() ?? "";
  const panel =
    panels.find((entry) => path.startsWith(entry.href)) ?? panels[panels.length - 1];

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <Wordmark />
          <Link
            href="/help"
            className="text-sm font-medium text-slate transition-colors hover:text-ink"
          >
            {t("site.needHelp")}
          </Link>
        </header>

        <main
          id="main"
          className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-12"
        >
          <AuthProviders>{children}</AuthProviders>
        </main>

        <p className="text-[12px] leading-relaxed text-slate">
          {t("auth.securityNote")}
        </p>
      </div>

      {/* The panel holds still while the form beside it scrolls: opening an
          account is a long form, and the promise is what someone looks back
          at while filling it in. */}
      <div className="hidden p-4 lg:block">
        <aside className="sticky top-4 isolate flex h-[calc(100dvh-2rem)] flex-col justify-end overflow-hidden rounded-[26px] bg-ink p-10 text-white">
          <img
            src={panel.photo}
            alt=""
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/70 to-ink/10"
          />
          <p className="max-w-[17ch] text-[clamp(1.9rem,1.3rem+1.6vw,2.6rem)] leading-[1.05] font-medium tracking-[-0.03em]">
            {panel.head} <span className="serif">{panel.serif}</span>
          </p>
          <p className="mt-4 max-w-[34ch] text-[13px] leading-relaxed text-white/65">
            {t("site.depositGuarantee")}
          </p>
        </aside>
      </div>
    </div>
  );
}

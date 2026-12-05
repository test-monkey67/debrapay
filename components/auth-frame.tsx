"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { AuthProviders } from "./app/auth-bits";
import { CardMock } from "./card-mock";

/**
 * The frame around signing in and opening an account: the form on the
 * canvas, and on a wide screen an ink panel beside it carrying the card
 * and the orbit, so the step from the marketing site into the bank feels
 * like going further into the same place rather than to another one.
 *
 * The language lives here rather than only in the footer, because this is
 * the one screen where getting it wrong is a dead end: someone who
 * cannot read the sign-in page cannot reach the footer to change it.
 *
 * Split out of the route's `layout.tsx` so that file can stay a server
 * component and keep its `metadata` export.
 */
export function AuthFrame({ children }: Readonly<{ children: ReactNode }>) {
  const t = useT();

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-12 sm:py-8">
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[1.3rem] font-extrabold tracking-[-0.05em] transition-colors duration-200 hover:text-ink-soft"
          >
            debrapay
            <span className="size-2 rounded-full bg-accent-deep" />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/help"
              className="underline-grow text-sm font-medium text-slate transition-colors hover:text-ink"
            >
              {t("site.needHelp")}
            </Link>
          </div>
        </header>
        <main
          id="main"
          className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12"
        >
          <AuthProviders>{children}</AuthProviders>
        </main>
        <p className="text-sm text-slate">{t("auth.securityNote")}</p>
      </div>

      {/* The panel holds still while the form beside it scrolls. Opening an
          account is a long form, and the card and the deposit guarantee are
          what someone looks back at while filling it in — but only up to a
          point: the panel is pinned to this wrapper rather than to the page,
          so it lets go at the end of the form instead of floating over the
          footer below it.

          The wrapper is also what keeps the 16px gutter the panel used to
          get from a margin. A sticky box with margins on the axis it sticks
          is a box whose resting offset depends on how the browser treats
          them, and a wrapper's padding has no such question. */}
      <div className="hidden p-4 lg:block">
        <aside
          aria-hidden="true"
          className="sticky top-4 isolate flex h-[calc(100dvh-2rem)] flex-col justify-between overflow-hidden rounded-card bg-ink p-14 text-canvas"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-20 -z-10 size-80 rounded-full bg-accent/20 blur-3xl"
          />
          <svg
            viewBox="0 0 600 800"
            fill="none"
            preserveAspectRatio="none"
            className="absolute inset-0 -z-10 h-full w-full opacity-60"
          >
            <path
              d="M-40 620C120 420 300 380 420 430c90 38 150 110 220 240"
              stroke="#C9F24D"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <path
              d="M-60 200C160 120 420 150 660 60"
              stroke="#C9F24D"
              strokeOpacity="0.4"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </svg>
          <div className="enter mx-auto w-full max-w-sm -rotate-6 [--enter-delay:120ms]">
            <CardMock />
          </div>
          <div>
            <p className="max-w-[18ch] text-h2">{t("auth.promise")}</p>
            <p className="mt-4 max-w-sm text-canvas/60">
              {t("site.depositGuarantee")}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

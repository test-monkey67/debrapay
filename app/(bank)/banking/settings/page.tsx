"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  Bell,
  ChevronRight,
  Coins,
  FileText,
  IdCard,
  Landmark,
  LifeBuoy,
  Mail,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Panel, PanelHead, ScreenHeader, Skeleton } from "@/components/app/ui";
import { useAccounts, useDevices, useProfile } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";

/**
 * Settings, as a door rather than a form.
 *
 * Every one of these is a screen of its own because each one is a
 * different kind of decision: who you are, how you get in, what we tell
 * you about, and where you are signed in. Stacking them on one page is
 * how settings pages end up with four save buttons and no one knowing
 * which one took.
 */
export default function SettingsPage() {
  const t = useT();
  const { data: me } = useProfile();
  const { data: sessions } = useDevices();
  const { data: accounts, error: accountsError } = useAccounts();

  const signedIn =
    sessions?.active_count ?? sessions?.sessions?.length ?? 0;

  return (
    <>
      <ScreenHeader label={t("settings.title")} />

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("settings.account")} />
            <Section
              rows={[
                {
                  href: "/banking/settings/profile",
                  icon: UserRound,
                  label: t("settings.yourDetails"),
                  body: t("settings.yourDetailsBody"),
                },
                {
                  href: "/banking/settings/security",
                  icon: ShieldCheck,
                  label: t("settings.security"),
                  body: t("settings.securityBody"),
                },
                {
                  href: "/banking/settings/identity",
                  icon: IdCard,
                  label: t("settings.identity"),
                  body: t("settings.identityBody"),
                },
                {
                  href: "/banking/currency",
                  icon: Coins,
                  label: t("settings.currency"),
                  body: t("settings.currencyBody"),
                },
                {
                  href: "/banking/settings/preferences",
                  icon: SlidersHorizontal,
                  label: t("settings.notifications"),
                  body: t("settings.notificationsBody"),
                },
                {
                  href: "/banking/statements",
                  icon: FileText,
                  label: t("settings.statements"),
                  body: t("settings.statementsBody"),
                },
              ]}
            />
          </Panel>

          <Panel>
            <PanelHead title={t("settings.contact")} />
            <Section
              rows={[
                {
                  href: "mailto:hello@caixadecredito.pt",
                  icon: Mail,
                  label: t("settings.emailUs"),
                  body: t("settings.emailUsBody"),
                },
                {
                  href: "/help",
                  icon: LifeBuoy,
                  label: t("settings.help"),
                  body: t("settings.helpBody"),
                },
              ]}
            />
          </Panel>
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("settings.glance")} />
            {me ? (
              <dl className="flex flex-col gap-4 text-sm">
                <Line
                  label={t("settings.signedInAs")}
                  value={`${me.firstName} ${me.lastName}`}
                />
                <Line
                  label={t("settings.customerSince")}
                  value={
                    me.customerSince
                      ? new Date(me.customerSince).getFullYear().toString()
                      : t("bank.security.notRecorded")
                  }
                />
                <Line
                  label={t("settings.accounts")}
                  value={
                    accounts ? (
                      t("settings.accountCount", {
                        count: accounts.data.length,
                      })
                    ) : accountsError ? (
                      t("bank.security.notRecorded")
                    ) : (
                      <Skeleton className="inline-block h-4 w-16 align-middle" />
                    )
                  }
                />
                <Line
                  label={t("settings.devices")}
                  value={
                    sessions ? (
                      t("settings.deviceCount", { count: signedIn })
                    ) : (
                      <Skeleton className="inline-block h-4 w-20 align-middle" />
                    )
                  }
                />
              </dl>
            ) : (
              <div aria-hidden="true" className="flex flex-col gap-4">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-4 w-40" />
                ))}
              </div>
            )}
          </Panel>

          {/* The reassurance the guide puts next to anything where money
              or identity is on the line. It is true for the whole bank
              and belongs somewhere permanent rather than in a footnote. */}
          <Panel>
            <PanelHead title={t("settings.protected")} />
            <ul className="measure-tight flex flex-col gap-3 text-sm text-slate">
              <li className="flex gap-3">
                <Landmark
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>{t("settings.protectedDeposits")}</span>
              </li>
              <li className="flex gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>{t("settings.protectedNever")}</span>
              </li>
              <li className="flex gap-3">
                <Bell
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>
                  {t("settings.protectedNotificationsBefore")}{" "}
                  <Link
                    href="/banking/settings/preferences"
                    className="font-medium underline underline-offset-4"
                  >
                    {t("settings.protectedNotificationsLink")}
                  </Link>
                  {t("settings.protectedNotificationsAfter")}
                </span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ---- Bits -------------------------------------------------------------- */

type Row = { href: string; icon: LucideIcon; label: string; body: string };

function Section({ rows }: { rows: Row[] }) {
  return (
    <ul className="flex flex-col divide-y divide-line">
      {rows.map((row, i) => {
        const Icon = row.icon;
        const external = !row.href.startsWith("/");
        const inner = (
          <>
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas"
            >
              <Icon className="size-5 text-ink-soft" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{row.label}</span>
              <span className="block text-sm text-slate">{row.body}</span>
            </span>
            <ChevronRight
              aria-hidden="true"
              className="size-5 shrink-0 text-slate transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </>
        );
        return (
          <li
            key={row.href}
            className="row-in"
            style={{ "--i": i } as CSSProperties}
          >
            {external ? (
              <a
                href={row.href}
                className="group flex items-center gap-4 rounded-btn py-4 transition-colors hover:bg-canvas"
              >
                {inner}
              </a>
            ) : (
              <Link
                href={row.href}
                className="group flex items-center gap-4 rounded-btn py-4 transition-colors hover:bg-canvas"
              >
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Line({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-slate">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

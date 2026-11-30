"use client";

import Link from "next/link";
import {
  Bell,
  Eye,
  EyeOff,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/app/toast";
import {
  ErrorState,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  Switch,
} from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";
import { usePreferences } from "@/lib/bank/hooks";
import type { NotificationChannelKey, Preferences } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";
import { currentLocale } from "@/lib/i18n/store";
import { msg } from "@/lib/i18n/translate";

/**
 * Does this document carry the switches the page reads?
 *
 * The service ships `/settings/notifications`, but its document is not
 * confirmed to be this shape. A missing `notifications` or `marketing`
 * branch used to be read as "everything is off", which is a setting the
 * customer never chose, so the page refuses the document instead.
 */
function isPreferences(value: unknown): value is Preferences {
  if (!value || typeof value !== "object") return false;
  const prefs = value as Partial<Preferences>;
  return (
    typeof prefs.hideBalances === "boolean" &&
    Boolean(prefs.notifications) &&
    typeof prefs.notifications === "object" &&
    Boolean(prefs.marketing) &&
    typeof prefs.marketing === "object"
  );
}

/**
 * What we tell you about, and where.
 *
 * The channel list is a grid rather than a list of three global toggles,
 * because the answer genuinely differs by kind: nobody wants a text for
 * every card payment, and everybody wants one when a standing order is
 * about to leave an account with nothing in it. Three columns of six is
 * eighteen decisions, which sounds like a lot until you notice that
 * every row is one sentence of explanation away from being obvious.
 */
export default function PreferencesPage() {
  const t = useT();
  const toast = useToast();
  const { data: preferences, error, mutate } = usePreferences();

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.prefs.label")}
          back={{ href: "/banking/settings", label: t("settings.title") }}
        />
        <ErrorState
          message={t("bank.prefs.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!preferences) {
    return (
      <>
        <ScreenHeader
          label={t("bank.prefs.label")}
          back={{ href: "/banking/settings", label: t("settings.title") }}
        />
        <Panel>
          <Skeleton className="h-5 w-44" />
          <div className="mt-6 flex flex-col gap-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </Panel>
      </>
    );
  }

  // `/settings/notifications` is a shipped route but its document is not
  // confirmed to be this shape. Reading a switch off a document that does
  // not carry it would draw an unchecked box as if it were off, so the
  // screen says plainly that the two halves do not agree yet.
  if (!isPreferences(preferences)) {
    return (
      <>
        <ScreenHeader
          label={t("bank.prefs.label")}
          back={{ href: "/banking/settings", label: t("settings.title") }}
        />
        <ErrorState
          message={t("bank.prefs.badShape")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  return (
    <>
      <ScreenHeader
        label={t("bank.prefs.label")}
        back={{ href: "/banking/settings", label: t("settings.title") }}
      />

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <ChannelGrid
            preferences={preferences}
            mutate={mutate}
            toast={toast}
          />

          <Panel>
            <PanelHead title={t("bank.prefs.marketingTitle")} />
            <p className="measure-tight text-sm text-slate">
              {t("bank.prefs.marketingBody")}
            </p>
            <div className="mt-6 flex flex-col divide-y divide-line">
              <Toggle
                label={t("bank.prefs.marketingEmail")}
                body={t("bank.prefs.marketingEmailBody")}
                checked={preferences.marketing.email}
                onChange={(next) =>
                  saveMarketing(preferences, { email: next }, mutate, toast)
                }
              />
              <Toggle
                label={t("bank.prefs.marketingPost")}
                body={t("bank.prefs.marketingPostBody")}
                checked={preferences.marketing.post}
                onChange={(next) =>
                  saveMarketing(preferences, { post: next }, mutate, toast)
                }
              />
            </div>
          </Panel>
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("bank.prefs.balancesTitle")} />
            <p className="measure-tight text-sm text-slate">
              {t("bank.prefs.balancesBody")}
            </p>
            <div className="mt-4">
              <Toggle
                label={
                  preferences.hideBalances
                    ? t("bank.prefs.balancesHidden")
                    : t("bank.prefs.balancesShown")
                }
                body={t("bank.prefs.balancesBody2")}
                checked={preferences.hideBalances}
                onChange={(next) =>
                  saveBalances(preferences, next, mutate, toast)
                }
                icon={preferences.hideBalances ? EyeOff : Eye}
              />
            </div>
          </Panel>

          <Panel>
            <PanelHead title={t("bank.prefs.alwaysTitle")} />
            <ul className="measure-tight flex flex-col gap-3 text-sm text-slate">
              <li className="flex gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-credit"
                  strokeWidth={1.75}
                />
                <span>{t("bank.prefs.alwaysBody1")}</span>
              </li>
              <li className="flex gap-3">
                <Bell
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>
                  {t("bank.prefs.alwaysBody2Before")}{" "}
                  <Link
                    href="/banking/notifications"
                    className="font-medium underline underline-offset-4"
                  >
                    {t("bank.prefs.alwaysBody2Link")}
                  </Link>{" "}
                  {t("bank.prefs.alwaysBody2After")}
                </span>
              </li>
              <li className="flex gap-3">
                <TriangleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-caution"
                  strokeWidth={1.75}
                />
                <span>{t("bank.prefs.alwaysBody3")}</span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ---- The grid ---------------------------------------------------------- */

const channels: {
  key: NotificationChannelKey;
  labelKey: string;
  bodyKey: string;
}[] = [
  {
    key: "payments_in",
    labelKey: "bank.prefs.channelPaymentsIn",
    bodyKey: "bank.prefs.channelPaymentsInBody",
  },
  {
    key: "payments_out",
    labelKey: "bank.prefs.channelPaymentsOut",
    bodyKey: "bank.prefs.channelPaymentsOutBody",
  },
  {
    key: "card",
    labelKey: "bank.prefs.channelCard",
    bodyKey: "bank.prefs.channelCardBody",
  },
  {
    key: "security",
    labelKey: "bank.prefs.channelSecurity",
    bodyKey: "bank.prefs.channelSecurityBody",
  },
  {
    key: "savings",
    labelKey: "bank.prefs.channelSavings",
    bodyKey: "bank.prefs.channelSavingsBody",
  },
  {
    key: "statements",
    labelKey: "bank.prefs.channelStatements",
    bodyKey: "bank.prefs.channelStatementsBody",
  },
];

const ways = [
  { key: "email", labelKey: "bank.prefs.wayEmail", switchKey: "bank.prefs.switchEmail" },
  { key: "push", labelKey: "bank.prefs.wayApp", switchKey: "bank.prefs.switchApp" },
  { key: "sms", labelKey: "bank.prefs.wayText", switchKey: "bank.prefs.switchText" },
] as const;

function ChannelGrid({
  preferences,
  mutate,
  toast,
}: {
  preferences: Preferences;
  mutate: Mutate;
  toast: Toast;
}) {
  const t = useT();
  return (
    <Panel>
      <PanelHead title={t("bank.prefs.channelsTitle")} />

      {/* A desk gets a table with three columns; a phone gets a card per
          kind with three labelled switches, because three unlabelled
          toggles in a row is a guessing game. */}
      <div className="hidden sm:block">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            {t("bank.prefs.channelsCaption")}
          </caption>
          <thead>
            <tr className="border-b border-line text-left text-slate">
              <th scope="col" className="py-3 pr-4 font-normal">
                {t("bank.prefs.channelAbout")}
              </th>
              {ways.map((way) => (
                <th
                  key={way.key}
                  scope="col"
                  className="w-20 py-3 text-center font-normal"
                >
                  {t(way.labelKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {channels.map((channel) => (
              <tr
                key={channel.key}
                className="border-b border-line/60 last:border-0"
              >
                <th
                  scope="row"
                  className="py-4 pr-4 text-left align-top font-normal"
                >
                  <span className="block font-medium">
                    {t(channel.labelKey)}
                  </span>
                  <span className="block text-slate">
                    {t(channel.bodyKey)}
                  </span>
                </th>
                {ways.map((way) => (
                  <td key={way.key} className="py-4 text-center align-middle">
                    <Switch
                      checked={preferences.notifications[channel.key][way.key]}
                      label={t(way.switchKey, {
                        channel: t(channel.labelKey),
                      })}
                      onChange={(next) =>
                        saveChannel(
                          preferences,
                          channel,
                          way.key,
                          next,
                          mutate,
                          toast,
                        )
                      }
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col divide-y divide-line sm:hidden">
        {channels.map((channel) => (
          <div key={channel.key} className="py-5 first:pt-0 last:pb-0">
            <p className="font-medium">{t(channel.labelKey)}</p>
            <p className="text-sm text-slate">{t(channel.bodyKey)}</p>
            <div className="mt-4 flex flex-col gap-1">
              {ways.map((way) => (
                <div
                  key={way.key}
                  className="flex items-center justify-between gap-4 py-1.5"
                >
                  <span className="text-sm">{t(way.labelKey)}</span>
                  <Switch
                    checked={preferences.notifications[channel.key][way.key]}
                    label={t(way.switchKey, {
                      channel: t(channel.labelKey),
                    })}
                    onChange={(next) =>
                      saveChannel(
                        preferences,
                        channel,
                        way.key,
                        next,
                        mutate,
                        toast,
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="measure-tight mt-6 border-t border-line pt-5 text-sm text-slate">
        {t("bank.prefs.footerNote")}
      </p>
    </Panel>
  );
}

/* ---- One labelled switch in a card ------------------------------------- */

function Toggle({
  label,
  body,
  checked,
  onChange,
  icon: Icon,
}: {
  label: string;
  body: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
      {Icon ? (
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas"
        >
          <Icon className="size-5 text-ink-soft" strokeWidth={1.75} />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        <span className="block text-sm text-slate">{body}</span>
      </span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

/* ---- Saving ------------------------------------------------------------ */

/**
 * Preferences are a switch you flick, so the change is drawn before it is
 * sent and put back if the API refuses. A toggle that waits for a round
 * trip before moving feels broken whatever the latency is.
 */
type Toast = ReturnType<typeof useToast>;
type Mutate = ReturnType<typeof usePreferences>["mutate"];

function saveChannel(
  preferences: Preferences,
  channel: { key: NotificationChannelKey },
  way: "email" | "push" | "sms",
  next: boolean,
  mutate: Mutate,
  toast: Toast,
) {
  const merged = { ...preferences.notifications[channel.key], [way]: next };
  return send(
    { notifications: { [channel.key]: merged } },
    {
      ...preferences,
      notifications: { ...preferences.notifications, [channel.key]: merged },
    },
    mutate,
    toast,
  );
}

function saveMarketing(
  preferences: Preferences,
  patch: Partial<Preferences["marketing"]>,
  mutate: Mutate,
  toast: Toast,
) {
  const merged = { ...preferences.marketing, ...patch };
  return send(
    { marketing: patch },
    { ...preferences, marketing: merged },
    mutate,
    toast,
  );
}

function saveBalances(
  preferences: Preferences,
  next: boolean,
  mutate: Mutate,
  toast: Toast,
) {
  return send(
    { hideBalances: next },
    { ...preferences, hideBalances: next },
    mutate,
    toast,
  );
}

async function send(
  body: Record<string, unknown>,
  optimistic: Preferences,
  mutate: Mutate,
  toast: Toast,
) {
  try {
    await mutate(api.patch("/v1/me/preferences", body), {
      optimisticData: optimistic,
      rollbackOnError: true,
      revalidate: false,
    });
  } catch (e) {
    toast.error(
      msg(currentLocale(), "bank.prefs.saveError"),
      errorMessage(e),
    );
  }
}

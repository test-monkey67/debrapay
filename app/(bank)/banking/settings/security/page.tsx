"use client";

import { useState } from "react";
import {
  KeyRound,
  Monitor,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useAuthorise } from "@/components/app/authorise";
import { useConfirm } from "@/components/app/overlay";
import { useToast } from "@/components/app/toast";
import {
  Action,
  ActionLink,
  ErrorState,
  Facts,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  TextInput,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { formatDate, relativeTime } from "@/lib/bank/format";
import { refreshAll, useDevices, useMe } from "@/lib/bank/hooks";
import type { Session } from "@/lib/bank/trust";
import { useT } from "@/lib/i18n";

/**
 * How you get in, and everywhere you are already in.
 *
 * Two halves and they answer different questions. The top half is about
 * proving it is you: a password, and a code to somewhere only you have.
 * The bottom half is the audit — every device holding a session, when it
 * last did anything, and the one button that ends it. A customer who
 * thinks they have been broken into does not want a password form; they
 * want the list.
 */
export default function SecurityPage() {
  const t = useT();
  const { data: me, error, mutate } = useMe();

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.security.label")}
          back={{ href: "/banking/settings", label: t("settings.title") }}
        />
        <ErrorState
          message={t("bank.security.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!me) {
    return (
      <>
        <ScreenHeader
          label={t("bank.security.label")}
          back={{ href: "/banking/settings", label: t("settings.title") }}
        />
        <Panel>
          <Skeleton className="h-5 w-36" />
          <div className="mt-6 flex flex-col gap-4">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-56" />
            ))}
          </div>
        </Panel>
      </>
    );
  }

  return (
    <>
      <ScreenHeader
        label={t("bank.security.label")}
        back={{ href: "/banking/settings", label: t("settings.title") }}
      />

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <Password />
          <Devices />
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("bank.security.approveTitle")} />
            <Facts
              items={[
                {
                  label: t("bank.security.approveVia"),
                  value: me.security
                    ? me.security.twoFactorMethod === "app"
                      ? t("bank.security.approveApp")
                      : t("bank.security.approveText")
                    : t("bank.security.notRecorded"),
                },
                {
                  label: t("bank.security.to"),
                  value: me.phone
                    ? maskPhone(me.phone)
                    : t("bank.security.notRecorded"),
                },
                {
                  label: t("bank.security.lastSignedIn"),
                  value: me.security?.lastLoginAt
                    ? `${formatDate(me.security.lastLoginAt)} · ${relativeTime(me.security.lastLoginAt)}`
                    : t("bank.security.notRecorded"),
                },
                {
                  label: t("bank.security.passwordChanged"),
                  value: me.security?.passwordChangedAt
                    ? relativeTime(me.security.passwordChangedAt)
                    : t("bank.security.notSinceJoined"),
                },
              ]}
            />
            <p className="measure-tight mt-6 border-t border-line pt-5 text-sm text-slate">
              {t("bank.security.switchBody")}
            </p>
            <div className="mt-5">
              <ActionLink href="/help" tone="outline" size="sm">
                {t("bank.security.howToReach")}
              </ActionLink>
            </div>
          </Panel>

          <Panel>
            <PanelHead title={t("bank.security.wrongTitle")} />
            <ul className="measure-tight flex flex-col gap-3 text-sm text-slate">
              <li className="flex gap-3">
                <TriangleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-alert"
                  strokeWidth={1.75}
                />
                <span>{t("bank.security.wrongBody1")}</span>
              </li>
              <li className="flex gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-credit"
                  strokeWidth={1.75}
                />
                <span>{t("bank.security.wrongBody2")}</span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ---- Password ---------------------------------------------------------- */

/**
 * Three fields, one of which is the current password, because changing a
 * password without knowing the old one is not a change, it is a reset.
 * The new one is checked for length before it goes: a round trip to be
 * told it is too short is a worse way to learn it.
 */
function Password() {
  const t = useT();
  const toast = useToast();
  const authorise = useAuthorise();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const tooShort = next.length > 0 && next.length < 10;
  const mismatch = again.length > 0 && again !== next;
  const ready = current.length > 0 && next.length >= 10 && again === next;

  async function save() {
    setBusy(true);
    setFields({});
    try {
      const result = await authorise<{ ok: boolean }>(() =>
        api
          .post("/v1/me/password", {
            current_password: current,
            new_password: next,
          })
          // A successful change is a 204 with no body. The wrapper reads
          // a null result as "the customer backed out of the challenge",
          // so the success is made explicit here.
          .then(() => ({ ok: true })),
      );
      if (!result) {
        setBusy(false);
        return;
      }
      setCurrent("");
      setNext("");
      setAgain("");
      await refreshAll();
      toast.success(
        t("bank.security.changed"),
        t("bank.security.changedBody"),
      );
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length)
        setFields(e.fields);
      else toast.error(t("bank.security.changeError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.security.passwordTitle")} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !busy) save();
        }}
        className="flex flex-col gap-6"
      >
        <Field
          label={t("bank.security.currentPassword")}
          htmlFor="current"
          error={fields.current_password}
        >
          <TextInput
            id="current"
            type="password"
            value={current}
            invalid={Boolean(fields.current_password)}
            autoComplete="current-password"
            onChange={(e) => {
              setCurrent(e.target.value);
              setFields((f) => ({ ...f, current_password: "" }));
            }}
          />
        </Field>

        <Field
          label={t("bank.security.newPassword")}
          htmlFor="next"
          error={
            fields.new_password ??
            (tooShort ? t("auth.tooShort") : undefined)
          }
          hint={t("auth.passwordHint")}
        >
          <TextInput
            id="next"
            type="password"
            value={next}
            invalid={Boolean(fields.new_password) || tooShort}
            autoComplete="new-password"
            onChange={(e) => {
              setNext(e.target.value);
              setFields((f) => ({ ...f, new_password: "" }));
            }}
          />
        </Field>

        <Field
          label={t("auth.again")}
          htmlFor="again"
          error={mismatch ? t("auth.mismatch") : undefined}
          hint={t("bank.security.againHint")}
        >
          <TextInput
            id="again"
            type="password"
            value={again}
            invalid={mismatch}
            autoComplete="new-password"
            onChange={(e) => setAgain(e.target.value)}
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <p className="measure-tight flex items-start gap-3 text-sm text-slate">
            <KeyRound
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
            />
            <span>{t("bank.security.codeNote")}</span>
          </p>
          <Action
            type="submit"
            busy={busy}
            disabled={!ready}
            className="shrink-0"
          >
            {t("bank.security.changePassword")}
          </Action>
        </div>
      </form>
    </Panel>
  );
}

/* ---- Devices ----------------------------------------------------------- */

/* ---- Sessions ---------------------------------------------------------- */

/**
 * The service's session row is `{ id, created_at, expires_at, is_current }`.
 * It does not carry a device name, a location, a last-used time or a
 * trusted flag, so the list below draws the four fields it does have and
 * does not fill the others in. A document that is not even a list of
 * sessions is still refused as a whole.
 */

/**
 * Every session, including this one. The device you are reading this on
 * cannot be removed from here — signing out is the way to end that one —
 * so it is labelled rather than being offered a button that fails.
 */
function Devices() {
  const t = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const { data, error, mutate } = useDevices();
  const [busy, setBusy] = useState<string | null>(null);

  async function remove(session: Session) {
    const name = session.is_current
      ? t("bank.security.thisDevice")
      : t("bank.security.otherSession");
    const answer = await confirm({
      title: t("bank.security.removeTitle", { name }),
      body: t("bank.security.removeBody"),
      confirmLabel: t("bank.security.removeConfirm"),
      tone: "danger",
    });
    if (!answer.confirmed) return;
    setBusy(session.id);
    try {
      await api.delete(`/v1/me/devices/${session.id}`);
      await mutate();
      toast.success(
        t("bank.security.removed", { name }),
        t("bank.security.removedBody"),
      );
    } catch (e) {
      toast.error(t("bank.security.removeError"), errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  /**
   * The one request that covers the whole list: a customer who has just
   * realised someone else has their password does not want to remove each
   * device in turn, and the one they are on has to survive it.
   */
  async function revokeOthers() {
    const answer = await confirm({
      title: t("bank.security.signOutOthersTitle"),
      body: t("bank.security.signOutOthersBody"),
      confirmLabel: t("bank.security.signOutOthersConfirm"),
      tone: "danger",
    });
    if (!answer.confirmed) return;
    setBusy("others");
    try {
      await api.post("/auth/sessions/revoke-others", {});
      await mutate();
      toast.success(
        t("bank.security.signedOutOthers"),
        t("bank.security.signedOutOthersBody"),
      );
    } catch (e) {
      toast.error(t("bank.security.signOutOthersError"), errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  // The document is `{ sessions: Session[], active_count }`. A missing or
  // unreadable `sessions` is shown as an error, not as an empty list: one
  // says "you are signed in nowhere", which is a false reassurance.
  const rows = data?.sessions ?? [];
  const unreadable =
    data != null &&
    !(
      Array.isArray(data.sessions) &&
      data.sessions.every(
        (session) => session && typeof session.id === "string",
      )
    );

  return (
    <Panel>
      <PanelHead
        title={t("bank.security.devicesTitle")}
        action={
          data && !unreadable ? (
            <span className="text-sm text-slate">
              {t("bank.security.deviceCount", { count: rows.length })}
            </span>
          ) : null
        }
      />
      {error || unreadable ? (
        <ErrorState
          message={
            unreadable
              ? t("bank.security.devicesBadShape")
              : t("bank.security.devicesLoadError")
          }
          onRetry={() => mutate()}
        />
      ) : !data ? (
        <div aria-hidden="true" className="flex flex-col gap-4">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-line">
            {rows.map((session) => {
              const name = session.is_current
                ? t("bank.security.thisDevice")
                : t("bank.security.otherSession");
              return (
                <li
                  key={session.id}
                  className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-11 shrink-0 place-items-center rounded-full ${session.is_current ? "bg-mint" : "bg-canvas"}`}
                  >
                    <Monitor className="size-5 text-ink-soft" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{name}</span>
                    <span className="block text-sm text-slate">
                      {session.created_at
                        ? t("bank.security.sessionStarted", {
                            when: relativeTime(session.created_at),
                          })
                        : t("bank.security.notRecorded")}
                    </span>
                  </span>
                  {session.is_current ? null : (
                    <Action
                      tone="quiet"
                      size="sm"
                      busy={busy === session.id}
                      onClick={() => remove(session)}
                      className="shrink-0"
                    >
                      {t("bank.security.remove")}
                    </Action>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="measure-tight mt-6 border-t border-line pt-5 text-sm text-slate">
            {t("bank.security.devicesNote")}
          </p>
          {rows.length > 1 ? (
            <div className="mt-4">
              <Action
                tone="outline"
                size="sm"
                busy={busy === "others"}
                onClick={revokeOthers}
              >
                {t("bank.security.signOutOthers")}
              </Action>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  );
}

/* ---- Shared ------------------------------------------------------------ */

/** •••• 4821, so the screen is enough to recognise without giving it away. */
function maskPhone(phone: string) {
  return `•••• ${phone.slice(-4)}`;
}

"use client";

import { useEffect, useState } from "react";
import { CircleCheck, Pencil, ShieldCheck, TriangleAlert } from "lucide-react";
import { useAuthorise } from "@/components/app/authorise";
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
  StatusPill,
  TextInput,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { formatDate } from "@/lib/bank/format";
import { refreshAll, useProfile } from "@/lib/bank/hooks";
import type { Customer } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";

/**
 * Who you are, as we hold it.
 *
 * The split on this page is deliberate. The things a customer can change
 * about themselves — what we call them, which number we text — are forms.
 * The things that are a matter of record — legal name, date of birth,
 * address — are shown but not editable, because changing them is an
 * identity check, not a text field, and pretending otherwise is how a
 * bank ends up with two versions of somebody.
 */
export default function ProfilePage() {
  const t = useT();
  const { data: me, error, mutate } = useProfile();

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.profile.label")}
          back={{ href: "/banking/settings", label: t("settings.title") }}
        />
        <ErrorState
          message={t("bank.profile.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!me) {
    return (
      <>
        <ScreenHeader
          label={t("bank.profile.label")}
          back={{ href: "/banking/settings", label: t("settings.title") }}
        />
        <Panel>
          <Skeleton className="h-5 w-40" />
          <div className="mt-6 flex flex-col gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-64 max-w-full" />
            ))}
          </div>
        </Panel>
      </>
    );
  }

  // `/auth/me` does not carry a date of birth, an address or a join date,
  // and `/profile` does not either beyond `created_at`. Each row is drawn
  // only when the service actually sent the field, so an absent record is
  // a missing row rather than an empty value or an invented one.
  const address = me.address;
  const dateOfBirth = me.dateOfBirth;
  const customerSince = me.customerSince;

  return (
    <>
      <ScreenHeader
        label={t("bank.profile.label")}
        back={{ href: "/banking/settings", label: t("settings.title") }}
      />

      {me.emailVerified === false ? (
        <Panel className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-caution"
              strokeWidth={1.75}
            />
            <p className="measure-tight">
              <span className="block font-medium">
                {t("bank.profile.confirmEmailTitle")}
              </span>
              <span className="text-sm text-slate">
                {t("bank.profile.confirmEmailBody", { email: me.email })}
              </span>
            </p>
          </div>
          <ActionLink
            href={`/verify-email?email=${encodeURIComponent(me.email)}`}
            icon={
              <CircleCheck
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.75}
              />
            }
          >
            {t("bank.profile.confirmNow")}
          </ActionLink>
        </Panel>
      ) : null}

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <PreferredName me={me} />
          <Phone me={me} />
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("bank.profile.onRecord")} />
            <Facts
              items={[
                {
                  label: t("bank.profile.fullName"),
                  value: `${me.firstName} ${me.lastName}`.trim(),
                },
                ...(dateOfBirth
                  ? [
                      {
                        label: t("bank.profile.dob"),
                        value: formatDate(dateOfBirth),
                      },
                    ]
                  : []),
                ...(customerSince
                  ? [
                      {
                        label: t("bank.profile.customerSince"),
                        value: formatDate(customerSince),
                      },
                    ]
                  : []),
                ...(address
                  ? [
                      {
                        label: t("bank.profile.address"),
                        value: (
                          <span className="flex flex-col">
                            <span>{address.line1}</span>
                            {address.line2 ? (
                              <span>{address.line2}</span>
                            ) : null}
                            <span>{address.city}</span>
                            <span>{address.postcode}</span>
                          </span>
                        ),
                      },
                    ]
                  : []),
                {
                  label: t("bank.profile.email"),
                  value: (
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="break-all">{me.email}</span>
                      {me.emailVerified === true ? (
                        <StatusPill tone="credit">
                          {t("bank.profile.confirmed")}
                        </StatusPill>
                      ) : me.emailVerified === false ? (
                        <StatusPill tone="caution">
                          {t("bank.profile.notConfirmed")}
                        </StatusPill>
                      ) : null}
                    </span>
                  ),
                },
              ]}
            />
          </Panel>

          <Panel>
            <PanelHead title={t("bank.profile.changingTitle")} />
            <p className="measure-tight text-sm text-slate">
              {t("bank.profile.changingBody")}
            </p>
            <div className="mt-5">
              <ActionLink
                href="/help"
                tone="outline"
                size="sm"
                icon={
                  <Pencil
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.75}
                  />
                }
              >
                {t("bank.profile.howToReach")}
              </ActionLink>
            </div>
          </Panel>

          <Panel>
            <PanelHead title={t("bank.profile.keepingTitle")} />
            <p className="measure-tight flex items-start gap-3 text-sm text-slate">
              <span>{t("bank.profile.keepingBody")}</span>
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ---- What we call you -------------------------------------------------- */

function PreferredName({ me }: { me: Customer }) {
  const t = useT();
  const toast = useToast();
  const authorise = useAuthorise();
  const [name, setName] = useState(me.preferredName ?? "");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const changed = name.trim() !== (me.preferredName ?? "");

  async function save() {
    setBusy(true);
    setError(undefined);
    try {
      const result = await authorise<Customer>(() =>
        api.patch("/v1/me", { preferredName: name.trim() }),
      );
      if (!result) {
        setBusy(false);
        return;
      }
      await refreshAll();
      toast.success(
        t("bank.profile.saved"),
        name.trim()
          ? t("bank.profile.savedNamed", { name: name.trim() })
          : t("bank.profile.savedFirstName"),
      );
    } catch (e) {
      if (e instanceof ApiError && e.fields.preferredName)
        setError(e.fields.preferredName);
      else setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.profile.callYouTitle")} />
      <p className="measure-tight text-sm text-slate">
        {t("bank.profile.callYouBody", {
          name: `${me.firstName} ${me.lastName}`,
        })}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (changed && !busy) save();
        }}
        className="mt-6 flex flex-col gap-5"
      >
        <Field
          label={t("bank.profile.preferredName")}
          htmlFor="preferred"
          optional
          error={error}
          hint={t("bank.profile.preferredNameHint")}
        >
          <TextInput
            id="preferred"
            value={name}
            invalid={Boolean(error)}
            placeholder={me.firstName}
            autoComplete="given-name"
            onChange={(e) => {
              setName(e.target.value);
              setError(undefined);
            }}
          />
        </Field>
        <div className="flex justify-end">
          <Action type="submit" busy={busy} disabled={!changed}>
            {t("bank.profile.save")}
          </Action>
        </div>
      </form>
    </Panel>
  );
}

/* ---- The number we text ------------------------------------------------ */

function Phone({ me }: { me: Customer }) {
  const t = useT();
  const toast = useToast();
  const authorise = useAuthorise();
  // The service does not expose a phone number yet. An absent one is an
  // empty field, not a number made up from nothing; saving still goes to
  // `/profile`, which refuses the field and says so.
  const stored = me.phone ?? "";
  const [phone, setPhone] = useState(toLocal(stored));
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  // The stored number can change under us after an approval lands, so the
  // field follows it rather than keeping a stale value on screen.
  useEffect(() => setPhone(toLocal(me.phone ?? "")), [me.phone]);

  const next = toE164(phone);
  const changed = next !== stored;

  async function save() {
    if (!next) return;
    setBusy(true);
    setError(undefined);
    try {
      const result = await authorise<Customer>(() =>
        api.patch("/v1/me", { phone: next }),
      );
      if (!result) {
        setBusy(false);
        return;
      }
      await refreshAll();
      toast.success(
        t("bank.profile.phoneChanged"),
        t("bank.profile.phoneChangedBody", { phone: next }),
      );
    } catch (e) {
      if (e instanceof ApiError && e.fields.phone) setError(e.fields.phone);
      else setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.profile.phoneTitle")} />
      <p className="measure-tight text-sm text-slate">
        {t("bank.profile.phoneBody")}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (changed && !busy && next) save();
        }}
        className="mt-6 flex flex-col gap-5"
      >
        <Field
          label={t("bank.profile.phoneLabel")}
          htmlFor="phone"
          error={error}
          hint={t("bank.profile.phoneHint")}
        >
          <TextInput
            id="phone"
            type="tel"
            value={phone}
            invalid={Boolean(error)}
            autoComplete="tel-national"
            inputMode="tel"
            onChange={(e) => {
              setPhone(e.target.value);
              setError(undefined);
            }}
          />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate">
            {next
              ? t("bank.profile.phoneWillText", { phone: next })
              : t("bank.profile.phoneInvalid")}
          </p>
          <Action type="submit" busy={busy} disabled={!changed || !next}>
            {t("bank.profile.changeIt")}
          </Action>
        </div>
      </form>
    </Panel>
  );
}

/* ---- Numbers ----------------------------------------------------------- */

/**
 * Stored as +351912345678 and shown as 912 345 678, which is the form
 * people write and recognise. Anything the customer types that is not a
 * Portuguese mobile comes back null rather than being sent to be refused.
 */
function toE164(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const national = digits.startsWith("351")
    ? digits.slice(3)
    : digits.replace(/^0/, "");
  if (!/^9\d{8}$/.test(national)) return null;
  return `+351${national}`;
}

function toLocal(stored: string) {
  const digits = stored.replace(/\D/g, "");
  const national = digits.startsWith("44") ? digits.slice(2) : digits;
  return national ? `0${national}` : "";
}

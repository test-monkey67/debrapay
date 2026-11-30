"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Pencil,
  Trash,
} from "lucide-react";
import { potTint } from "@/components/app/pots";
import { MoveMoneySheet } from "@/components/app/move-money";
import { useConfirm } from "@/components/app/overlay";
import { useToast } from "@/components/app/toast";
import {
  Action,
  Amount,
  ChoiceCards,
  ErrorState,
  Facts,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ProgressRing,
  ScreenHeader,
  Skeleton,
  Switch,
  TextInput,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { formatDate, money, moneyWhole } from "@/lib/bank/format";
import { refreshAll, useAccounts, usePot } from "@/lib/bank/hooks";
import type { Pot } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";

/**
 * One pot, on its own.
 *
 * A pot is the least complicated thing in the app and this screen is
 * written to match: what is in it, what it is for, and the two buttons
 * that matter. Moving money in and out of your own accounts needs no
 * code, so nothing here asks for one, and the form says so rather than
 * letting the customer wonder.
 */
export default function PotPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const { data: pot, error, mutate } = usePot(id);
  const [closing, setClosing] = useState(false);

  async function close() {
    if (!pot) return;
    const answer = await confirm({
      title: t("bank.pot.closeConfirmTitle", { name: pot.name }),
      body:
        pot.balance > 0
          ? t("bank.pot.closeConfirmBody", { amount: money(pot.balance) })
          : t("bank.pot.closeEmptyBody"),
      confirmLabel: t("bank.pot.closeLabel"),
      tone: "danger",
    });
    if (!answer.confirmed) return;
    setClosing(true);
    try {
      await api.delete(`/v1/pots/${pot.id}`);
      await refreshAll();
      toast.success(
        t("bank.pot.closed", { name: pot.name }),
        pot.balance > 0
          ? t("bank.pot.closedBody", { amount: money(pot.balance) })
          : undefined,
      );
      router.push("/banking/savings");
    } catch (e) {
      toast.error(t("bank.pot.closeError"), errorMessage(e));
      setClosing(false);
    }
  }

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.pot.label")}
          back={{ href: "/banking/savings", label: t("nav.savings") }}
        />
        <ErrorState
          message={t("bank.pot.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!pot) {
    return (
      <>
        <ScreenHeader
          label={t("bank.pot.label")}
          title={<Skeleton className="h-9 w-40" />}
          back={{ href: "/banking/savings", label: t("nav.savings") }}
        />
        <Panel>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-3 h-4 w-64" />
        </Panel>
      </>
    );
  }

  const progress = pot.target ? pot.balance / pot.target : 0;
  const left = pot.target ? Math.max(0, pot.target - pot.balance) : 0;

  return (
    <>
      <ScreenHeader
        title={pot.name}
        label={t("bank.pot.label")}
        back={{ href: "/banking/savings", label: t("nav.savings") }}
      />

      {/* The pot as the guide's portrait: the ring on the tint chosen for
          it, with the balance inside, and the three numbers that decide
          whether it is on track beside it. */}
      <Panel>
        <div className="flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
          <div
            className={`grid aspect-square w-52 shrink-0 place-items-center rounded-full ${potTint[pot.tint]}`}
          >
            <ProgressRing
              value={progress}
              size={208}
              stroke={4}
              delay={200}
              className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
            >
              <span className="flex flex-col items-center px-4">
                <Amount cents={pot.balance} hideable className="text-xl" />
                {pot.target ? (
                  <span className="tnum mt-1 text-sm text-ink-soft">
                    {t("pots.percentOf", {
                      percent: Math.round(progress * 100),
                      amount: moneyWhole(pot.target),
                    })}
                  </span>
                ) : (
                  <span className="mt-1 text-sm text-ink-soft">
                    {t("pots.noTarget")}
                  </span>
                )}
              </span>
            </ProgressRing>
          </div>

          <dl className="grid w-full gap-x-8 gap-y-5 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-slate">{t("bank.savings.target")}</dt>
              <dd className="tnum mt-0.5 font-medium">
                {pot.target ? moneyWhole(pot.target) : t("bank.pot.noneSet")}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate">{t("bank.pot.stillToGo")}</dt>
              <dd className="tnum mt-0.5 font-medium">
                {pot.target ? moneyWhole(left) : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-slate">
                {pot.targetDate ? t("bank.pot.toBeOnTime") : t("bank.pot.aMonthBuys")}
              </dt>
              <dd className="tnum mt-0.5 font-medium">{monthly(pot, t)}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate">{t("bank.pot.interestThisMonth")}</dt>
              <dd className="tnum mt-0.5 font-medium text-credit">
                {pot.interestAccrued
                  ? `+${money(pot.interestAccrued)}`
                  : t("bank.pot.nothingYet")}
              </dd>
            </div>
          </dl>
        </div>
      </Panel>

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <MoveMoney pot={pot} />
          <EditPot pot={pot} />
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("bank.pot.roundUps")} />
            <RoundUps pot={pot} />
          </Panel>

          <Panel>
            <PanelHead title={t("bank.pot.about")} />
            <Facts
              items={[
                { label: t("bank.fixed.opened"), value: formatDate(pot.createdAt) },
                {
                  label: t("bank.pot.heldWith"),
                  value: <AccountName id={pot.accountId} />,
                },
                ...(pot.targetDate
                  ? [
                      {
                        label: t("bank.pot.targetDate"),
                        value: formatDate(pot.targetDate),
                      },
                    ]
                  : []),
                {
                  label: t("bank.fixed.interestRate"),
                  value: (
                    <span className="text-slate">
                      {t("bank.pot.rateValue")}
                    </span>
                  ),
                },
              ]}
            />
          </Panel>

          <Panel>
            <PanelHead title={t("bank.pot.closeTitle")} />
            <p className="text-sm text-slate">{t("bank.pot.closeBody")}</p>
            <div className="mt-5">
              <Action
                tone="danger"
                busy={closing}
                onClick={close}
                icon={
                  <Trash
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.75}
                  />
                }
              >
                {t("bank.pot.closeAction", { name: pot.name })}
              </Action>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ---- Moving money about ------------------------------------------------ */

/**
 * A transfer between your own accounts and pots is not a payment. Nobody
 * is being paid, nothing leaves the bank, and no code is needed, so this
 * reuses the same sheet the home screen uses rather than inventing a
 * second way to do the same thing.
 */
function MoveMoney({ pot }: { pot: Pot }) {
  const t = useT();
  const [direction, setDirection] = useState<"in" | "out" | null>(null);

  return (
    <Panel>
      <PanelHead title={t("move.title")} />

      <div className="flex flex-wrap gap-3">
        <Action
          onClick={() => setDirection("in")}
          icon={
            <ArrowDownLeft
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.75}
            />
          }
        >
          {t("bank.pot.putIn")}
        </Action>
        <Action
          tone="outline"
          onClick={() => setDirection("out")}
          disabled={pot.balance <= 0}
          icon={
            <ArrowUpRight
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.75}
            />
          }
        >
          {t("bank.pot.moveOut")}
        </Action>
      </div>

      {pot.balance <= 0 ? (
        <p className="mt-4 text-sm text-slate">
          {t("bank.pot.nothingToMove")}
        </p>
      ) : null}

      <MoveMoneySheet
        open={direction === "in"}
        onClose={() => setDirection(null)}
        to={{ type: "pot", id: pot.id }}
      />
      <MoveMoneySheet
        open={direction === "out"}
        onClose={() => setDirection(null)}
        from={{ type: "pot", id: pot.id }}
      />
    </Panel>
  );
}

/* ---- Round-ups --------------------------------------------------------- */

/**
 * Round-ups only ever run to one pot at a time, which is a rule the API
 * enforces rather than a preference. Saying so here is what stops the
 * customer turning it on for a second pot and wondering why the first
 * one went quiet.
 */
function RoundUps({ pot }: { pot: Pot }) {
  const t = useT();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [on, setOn] = useState(pot.roundUps);

  async function toggle(next: boolean) {
    setOn(next);
    setBusy(true);
    try {
      await api.patch(`/v1/pots/${pot.id}`, { roundUps: next });
      await refreshAll();
      toast.success(
        next
          ? t("bank.pot.roundUpsGoTo", { name: pot.name })
          : t("bank.pot.roundUpsStopped"),
      );
    } catch (e) {
      setOn(!next);
      toast.error(t("bank.pot.roundUpsError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Switch
        checked={on}
        busy={busy}
        onChange={toggle}
        label={t("bank.pot.roundUpsLabel", { name: pot.name })}
      />
      <p className="measure-tight mt-4 text-sm text-slate">
        <span className="mb-2 flex items-center gap-2 font-medium text-ink">
          <Coins
            aria-hidden="true"
            className="size-4 text-slate"
            strokeWidth={1.75}
          />
          {t("bank.pot.whatIsRoundUp")}
        </span>
        {t("bank.pot.roundUpBody")}
      </p>
    </>
  );
}

/* ---- Editing ----------------------------------------------------------- */

function EditPot({ pot }: { pot: Pot }) {
  const t = useT();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(pot.name);
  const [target, setTarget] = useState(
    pot.target ? (pot.target / 100).toFixed(2) : "",
  );
  const [targetDate, setTargetDate] = useState(pot.targetDate ?? "");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const cents = target
    ? Math.round(Number(target.replace(/[^\d.]/g, "")) * 100)
    : 0;

  async function save() {
    setBusy(true);
    setFields({});
    try {
      await api.patch(`/v1/pots/${pot.id}`, {
        name,
        target: cents || null,
        targetDate: targetDate || null,
      });
      await refreshAll();
      toast.success(t("bank.pot.saved"), t("bank.pot.savedBody"));
      setOpen(false);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length)
        setFields(e.fields);
      else toast.error(t("bank.pot.saveError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Panel>
        <PanelHead title={t("bank.pot.changeTitle")} />
        <div className="mt-5">
          <Action
            tone="outline"
            onClick={() => setOpen(true)}
            icon={
              <Pencil
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.75}
              />
            }
          >
            {t("bank.pot.editAction", { name: pot.name })}
          </Action>
        </div>
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHead title={t("bank.pot.changeTitle")} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) save();
        }}
        className="flex flex-col gap-6"
      >
        <Field
          label={t("bank.pot.nameLabel")}
          htmlFor="edit-name"
          error={fields.name}
          counter={`${name.length}/30`}
        >
          <TextInput
            id="edit-name"
            value={name}
            maxLength={30}
            invalid={Boolean(fields.name)}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        <Field
          label={t("bank.savings.target")}
          htmlFor="edit-target"
          optional
          error={fields.target}
          hint={t("bank.pot.targetHint")}
        >
          <MoneyInput id="edit-target" value={target} onChange={setTarget} />
        </Field>

        <Field label={t("bank.savings.byWhen")} htmlFor="edit-date" optional>
          <TextInput
            id="edit-date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </Field>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 font-medium">{t("bank.savings.colour")}</legend>
          <TintPicker pot={pot} />
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-6">
          <Action type="button" tone="quiet" onClick={() => setOpen(false)}>
            {t("bank.savings.cancel")}
          </Action>
          <Action type="submit" busy={busy} disabled={!name.trim()}>
            {t("bank.pot.saveChanges")}
          </Action>
        </div>
      </form>
    </Panel>
  );
}

/** The tint saves on tap, the way a colour choice should. */
function TintPicker({ pot }: { pot: Pot }) {
  const t = useT();
  const toast = useToast();
  const [tint, setTint] = useState(pot.tint);

  async function pick(next: Pot["tint"]) {
    const previous = tint;
    setTint(next);
    try {
      await api.patch(`/v1/pots/${pot.id}`, { tint: next });
      await refreshAll();
    } catch (e) {
      setTint(previous);
      toast.error(t("bank.pot.colourError"), errorMessage(e));
    }
  }

  return (
    <ChoiceCards
      name="pot-tint"
      value={tint}
      onChange={pick}
      columns={3}
      options={(["blush", "butter", "sky", "mint", "lilac"] as const).map(
        (value) => ({
          value,
          label: t(`label.tint.${value}`),
          icon: (
            <span
              aria-hidden="true"
              className={`block size-6 rounded-full ${potTint[value]}`}
            />
          ),
        }),
      )}
    />
  );
}

/* ---- Shared ------------------------------------------------------------ */

function AccountName({ id }: { id: string }) {
  const { data } = useAccounts();
  const account = data?.data.find((a) => a.id === id);
  return account ? (
    <>{account.name}</>
  ) : (
    <Skeleton className="inline-block h-4 w-28 align-middle" />
  );
}

/**
 * What has to go in each month to land on the target date. It is an
 * estimate and it is labelled as one: interest is doing some of the work
 * and the exact figure moves with it.
 */
function monthly(pot: Pot, t: ReturnType<typeof useT>) {
  if (!pot.target || !pot.targetDate) return "—";
  const days = Math.max(
    1,
    Math.round((new Date(pot.targetDate).getTime() - Date.now()) / 86_400_000),
  );
  const months = Math.max(1, Math.round(days / 30.44));
  const left = Math.max(0, pot.target - pot.balance);
  if (!left) return t("bank.pot.done");
  return t("bank.pot.perMonth", {
    amount: moneyWhole(Math.ceil(left / months / 100) * 100),
  });
}

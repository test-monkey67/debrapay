"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CircleCheck, Lock, ShieldCheck, TrendingUp } from "lucide-react";
import { useAuthorise } from "@/components/app/authorise";
import { useToast } from "@/components/app/toast";
import {
  Action,
  ActionLink,
  Checkbox,
  ChoiceCards,
  EmptyState,
  ErrorState,
  Facts,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  Skeleton,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { formatDate, money, moneyWhole } from "@/lib/bank/format";
import { refreshAll, useAccounts, useProducts } from "@/lib/bank/hooks";
import type { FixedSaving, SavingsProduct } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";

/**
 * Opening a fixed rate saver.
 *
 * The key facts come before the form, not after it, because the thing
 * being agreed to is not "save some money" but "you cannot have it back
 * until this date". The form does not appear until they have been read
 * and ticked, which is the same order the paperwork has always worked in.
 */
export default function OpenSavingPage() {
  const t = useT();
  const { slug } = useParams<{ slug: string }>();
  const { data: products, error, mutate } = useProducts();
  const product = products?.data.find((p) => p.slug === slug);

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.fixed.label")}
          back={{ href: "/banking/savings", label: t("nav.savings") }}
        />
        <ErrorState
          message={t("bank.open.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!products) {
    return (
      <>
        <ScreenHeader
          label={t("bank.fixed.label")}
          title={<Skeleton className="h-9 w-56" />}
          back={{ href: "/banking/savings", label: t("nav.savings") }}
        />
        <Panel>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-3 h-4 w-64" />
        </Panel>
      </>
    );
  }

  if (!product) {
    return (
      <>
        <ScreenHeader
          label={t("bank.open.notOnOffer")}
          back={{ href: "/banking/savings", label: t("nav.savings") }}
        />
        <Panel>
          <EmptyState
            word={t("bank.open.gone")}
            title={t("bank.open.goneTitle")}
            body={t("bank.open.goneBody")}
            action={
              <ActionLink href="/banking/savings">
                {t("bank.open.seeOffers")}
              </ActionLink>
            }
          />
        </Panel>
      </>
    );
  }

  return <Apply product={product} />;
}

function Apply({ product }: { product: SavingsProduct }) {
  const router = useRouter();
  const authorise = useAuthorise();
  const toast = useToast();
  const t = useT();

  const { data: accountsData } = useAccounts();
  const accounts = (accountsData?.data ?? []).filter(
    (a) => a.status === "active",
  );

  const [fromId, setFromId] = useState("");
  const [amount, setAmount] = useState("");
  const [instruction, setInstruction] =
    useState<FixedSaving["maturityInstruction"]>("to_current");
  const [accepted, setAccepted] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (fromId) return;
    const everyday = accounts.find((a) => a.type === "current") ?? accounts[0];
    if (everyday) setFromId(everyday.id);
  }, [accounts, fromId]);

  const from = accounts.find((a) => a.id === fromId);
  const cents = amount
    ? Math.round(Number(amount.replace(/[^\d.]/g, "")) * 100)
    : 0;
  const spendable = from
    ? Math.max(0, from.balance.available - (from.overdraft?.limit ?? 0))
    : 0;
  const overAvailable = cents > spendable;
  const ready = Boolean(
    from &&
    cents >= product.minDeposit &&
    cents <= product.maxDeposit &&
    !overAvailable &&
    accepted,
  );

  // What it will have earned, worked out from the rate on offer rather
  // than promised: the API has the authoritative projection and shows a
  // different one on the account itself.
  const years = product.termMonths / 12;
  const duration =
    product.termMonths % 12 === 0
      ? t(
          product.termMonths === 12
            ? "bank.open.year"
            : "bank.open.years",
          { years },
        )
      : t("bank.open.months", { months: product.termMonths });
  const projected =
    cents && years
      ? Math.round(cents * (Math.pow(1 + product.aer / 100, years) - 1))
      : 0;

  async function open() {
    if (!from) return;
    setBusy(true);
    setError(undefined);
    setFields({});
    try {
      const saving = await authorise<FixedSaving>(() =>
        api.post("/v1/savings/fixed", {
          productId: product.id,
          amount: cents,
          fromAccountId: from.id,
          maturityInstruction: instruction,
          keyFactsAccepted: true,
        }),
      );
      if (!saving) return;
      await refreshAll();
      toast.success(
        t("bank.savings.potOpened", { name: product.name }),
        t("bank.open.openedBody", {
          amount: money(cents),
          date: formatDate(saving.maturesOn),
        }),
      );
      router.push(`/banking/savings/fixed/${saving.id}`);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) {
        setFields(e.fields);
        setError(Object.values(e.fields)[0]);
      } else {
        setError(errorMessage(e));
      }
      setBusy(false);
    }
  }

  return (
    <>
      <ScreenHeader
        label={t("bank.fixed.label")}
        title={product.name}
        back={{ href: "/banking/savings", label: t("nav.savings") }}
      />

      {error && !Object.keys(fields).length ? (
        <ErrorState message={error} />
      ) : null}

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          {/* The key facts, laid out the way a key facts document is:
              the rate first, the restrictions second, the small print
              last. Nobody has ever read one happily. */}
          <Panel>
            <PanelHead title={t("bank.open.keyFacts")} />
            <Facts
              items={[
                {
                  label: t("bank.fixed.interestRate"),
                  value: (
                    <span className="tnum">
                      {t("bank.open.rateGross", {
                        aer: product.aer,
                        gross: product.gross,
                      })}
                    </span>
                  ),
                },
                {
                  label: t("bank.open.fixedFor"),
                  value: duration,
                },
                {
                  label: t("bank.open.howMuchToOpen"),
                  value: (
                    <span className="tnum">
                      {t("bank.savings.minToMax", {
                        min: moneyWhole(product.minDeposit),
                        max: moneyWhole(product.maxDeposit),
                      })}
                    </span>
                  ),
                },
                {
                  label: t("bank.savings.interestPaid"),
                  value:
                    product.interestPaid === "monthly"
                      ? t("bank.open.everyMonth")
                      : t("bank.savings.atEndOfTerm"),
                },
                {
                  label: t("bank.open.payingMore"),
                  value: product.fundingWindowDays
                    ? t("bank.open.fundingWindow", {
                        days: product.fundingWindowDays,
                      })
                    : t("bank.open.noTopUps"),
                },
                {
                  label: t("bank.open.earlyOut"),
                  value: t("bank.open.earlyOutValue"),
                },
              ]}
            />
            <p className="measure-tight mt-6 border-t border-line pt-5 text-sm text-slate">
              {t("bank.open.protection")}
            </p>
          </Panel>

          <Panel>
            <PanelHead title={t("bank.open.putMoneyIn")} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (ready && !busy) open();
              }}
              className="flex flex-col gap-6"
            >
              <Field
                label={t("move.from")}
                htmlFor="from"
                error={fields.fromAccountId}
                hint={
                  from
                    ? t("bank.open.fromHint", { amount: money(spendable) })
                    : undefined
                }
              >
                <Select
                  id="from"
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                  invalid={Boolean(fields.fromAccountId)}
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label={t("bank.open.howMuch")}
                htmlFor="amount"
                error={
                  fields.amount ??
                  (overAvailable
                    ? t("bank.open.overAvailable", {
                        amount: money(spendable),
                      })
                    : undefined)
                }
                hint={t("bank.open.amountHint", {
                  min: moneyWhole(product.minDeposit),
                  max: moneyWhole(product.maxDeposit),
                })}
              >
                <MoneyInput
                  id="amount"
                  value={amount}
                  invalid={Boolean(fields.amount) || overAvailable}
                  onChange={(v) => {
                    setAmount(v);
                    setFields((f) => ({ ...f, amount: "" }));
                  }}
                />
              </Field>

              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1 font-medium">
                  {t("bank.open.whenTermEnds")}
                </legend>
                <ChoiceCards
                  name="maturity"
                  value={instruction}
                  onChange={setInstruction}
                  options={[
                    {
                      value: "to_current",
                      label: t("bank.open.backToAccount"),
                      body: t("bank.open.backToAccountBody"),
                    },
                    {
                      value: "renew",
                      label: t("bank.open.rollItOver"),
                      body: t("bank.open.rollItOverBody"),
                    },
                  ]}
                />
              </fieldset>

              <div className="border-t border-line pt-6">
                <Checkbox
                  checked={accepted}
                  onChange={setAccepted}
                  id="key-facts"
                >
                  {t("bank.open.keyFactsAccepted")}
                </Checkbox>
                {fields.keyFactsAccepted ? (
                  <p className="mt-2 text-sm text-alert">
                    {fields.keyFactsAccepted}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="measure-tight text-sm text-slate">
                  {t("bank.open.codeNote")}
                </p>
                <Action
                  type="submit"
                  busy={busy}
                  disabled={!ready}
                  className="shrink-0"
                  icon={
                    <Lock
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.75}
                    />
                  }
                >
                  {cents
                    ? t("bank.open.openWith", { amount: money(cents) })
                    : t("bank.open.openTheAccount")}
                </Action>
              </div>
            </form>
          </Panel>
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <section
            aria-label={t("bank.open.couldEarn")}
            className="rounded-[32px] bg-ink px-6 py-7 text-canvas sm:rounded-card sm:px-8"
          >
            <p className="text-sm text-canvas/60">
              {t("bank.open.wholeTerm")}
            </p>
            <div className="mt-2 min-h-[3.5rem]">
              {projected ? (
                <p className="tnum text-[clamp(2rem,1.4rem+2.4vw,3rem)] leading-none font-medium text-canvas">
                  +{money(projected)}
                </p>
              ) : (
                <p className="text-[clamp(2rem,1.4rem+2.4vw,3rem)] leading-none font-medium text-canvas/25">
                  0.00
                </p>
              )}
            </div>
            <dl className="mt-6 flex flex-col gap-3 border-t border-canvas/20 pt-5 text-sm">
              <div className="flex justify-between gap-6">
                <dt className="text-canvas/60">{t("bank.open.rate")}</dt>
                <dd className="font-medium">{product.aer}% AER</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="text-canvas/60">{t("bank.open.fixedFor")}</dt>
                <dd className="font-medium">{duration}</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="text-canvas/60">{t("bank.open.moneyThen")}</dt>
                <dd className="tnum font-medium">{money(cents + projected)}</dd>
              </div>
            </dl>
            <p className="mt-5 text-xs text-canvas/50">
              {t("bank.open.estimateNote")}
            </p>
          </section>

          <Panel>
            <PanelHead title={t("bank.open.beforeOpening")} />
            <ul className="flex flex-col gap-4 text-sm">
              <li className="flex gap-3">
                <Lock
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>
                  <span className="block font-medium">
                    {t("bank.open.lockedTitle")}
                  </span>
                  <span className="text-slate">
                    {t("bank.open.lockedBody")}
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <TrendingUp
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-credit"
                  strokeWidth={1.75}
                />
                <span>
                  <span className="block font-medium">
                    {t("bank.open.rateFixedTitle")}
                  </span>
                  <span className="text-slate">
                    {t("bank.open.rateFixedBody")}
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-credit"
                  strokeWidth={1.75}
                />
                <span>
                  <span className="block font-medium">
                    {t("bank.open.protectedTitle")}
                  </span>
                  <span className="text-slate">
                    {t("bank.open.protectedBody")}
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>
                  <span className="block font-medium">
                    {t("bank.open.coolingTitle")}
                  </span>
                  <span className="text-slate">
                    {t("bank.open.coolingBody")}
                  </span>
                </span>
              </li>
            </ul>
          </Panel>

          <Panel>
            <PanelHead title={t("bank.open.notSure")} />
            <p className="measure-tight text-sm text-slate">
              {t("bank.open.notSureBody")}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ActionLink
                href="/banking/savings?new=pot"
                tone="outline"
                size="sm"
              >
                {t("bank.open.openPotInstead")}
              </ActionLink>
              <ActionLink href="/help" tone="quiet" size="sm">
                {t("bank.open.askFirst")}
              </ActionLink>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

"use client";

import { Suspense, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Lock, Plus } from "lucide-react";
import { PotPortrait, potTint } from "@/components/app/pots";
import { useToast } from "@/components/app/toast";
import {
  Action,
  ActionLink,
  ChoiceCards,
  EmptyState,
  ErrorState,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  TextInput,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { formatDate, money, moneyWhole } from "@/lib/bank/format";
import {
  refreshAll,
  useFixedSavings,
  usePots,
  useProducts,
  useWithdrawals,
} from "@/lib/bank/hooks";
import type {
  FixedSaving,
  Pot,
  PotTint,
  SavingsProduct,
  Withdrawal,
} from "@/lib/bank/types";
import { useT } from "@/lib/i18n";

/**
 * Everything set aside.
 *
 * Two very different things are called saving and they are separated here
 * for the reason the guide separates them: a pot is money you can take
 * back on a Tuesday afternoon, and a fixed rate is money you have agreed
 * not to touch until a date. Showing them in one list with one balance
 * would make the page tidier and the decision worse.
 */
export default function SavingsPage() {
  return (
    <Suspense fallback={<SavingsSkeleton />}>
      <Savings />
    </Suspense>
  );
}

function Savings() {
  const t = useT();
  const router = useRouter();
  const search = useSearchParams();
  const creating = search.get("new") === "pot";

  const { data: pots, error: potsError, mutate: reloadPots } = usePots();
  const {
    data: fixed,
    error: fixedError,
    mutate: reloadFixed,
  } = useFixedSavings();
  const {
    data: products,
    error: productsError,
    mutate: reloadProducts,
  } = useProducts();

  const error = potsError ?? fixedError ?? productsError;
  const retry = () => {
    reloadPots();
    reloadFixed();
    reloadProducts();
  };

  const open = (fixed?.data ?? []).filter((s) => s.status === "active");
  const onOffer = products?.data ?? [];
  const total = (pots?.data ?? []).reduce((sum, p) => sum + p.balance, 0);

  return (
    <>
      <ScreenHeader
        label={t("nav.savings")}
        actions={
          <ActionLink
            href="/banking/savings?new=pot"
            icon={
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            }
          >
            {t("bank.savings.openPot")}
          </ActionLink>
        }
      />

      {error ? (
        <ErrorState
          message={t("bank.savings.loadError")}
          onRetry={retry}
        />
      ) : null}

      {creating ? (
        <NewPot onDone={() => router.replace("/banking/savings")} />
      ) : null}

      {/* Pots lead. They are the thing people come here to do, and the
          balance across them is the one figure worth adding up. */}
      <Panel>
        <PanelHead
          title={t("bank.savings.pots")}
          action={
            pots && pots.data.length ? (
              <span className="tnum text-sm text-slate">
                {t("bank.savings.across", {
                  amount: moneyWhole(total),
                  count: pots.data.length,
                })}
              </span>
            ) : null
          }
        />

        {!pots ? (
          potsError ? null : (
            <div
              aria-hidden="true"
              className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3"
            >
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex flex-col items-center gap-4">
                  <Skeleton className="aspect-square w-full max-w-40 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          )
        ) : pots.data.length ? (
          <>
            <div className="grid gap-10 sm:grid-cols-2 sm:gap-8 xl:grid-cols-3">
              {pots.data.map((pot, i) => (
                <PotPortrait key={pot.id} pot={pot} index={i} />
              ))}
            </div>
            <p className="mt-10 border-t border-line pt-5 text-sm text-slate">
              {t("bank.savings.potProtected")}
            </p>
          </>
        ) : (
          <EmptyState
            word={t("bank.savings.pots")}
            title={t("bank.savings.emptyTitle")}
            body={t("bank.savings.emptyBody")}
            action={
              <ActionLink href="/banking/savings?new=pot">
                {t("bank.savings.openFirstPot")}
              </ActionLink>
            }
          />
        )}
      </Panel>

      {/* Fixed rates second: they are the ones with a lock on them, and
          the ones where the date matters more than the balance. */}
      <Panel>
        <PanelHead title={t("bank.savings.fixedRates")} />
        {!fixed ? (
          fixedError ? null : (
            <RowsSkeleton rows={2} />
          )
        ) : open.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {open.map((saving, i) => (
              <FixedRow key={saving.id} saving={saving} index={i} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate">{t("bank.savings.noneOpen")}</p>
        )}
      </Panel>

      <WithdrawalRequests />

      <Panel>
        <PanelHead title={t("bank.savings.offering")} />
        {!products ? (
          productsError ? null : (
            <RowsSkeleton rows={2} />
          )
        ) : onOffer.length ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {onOffer.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </div>
        ) : (
          <p className="measure-tight text-sm text-slate">
            {t("bank.savings.noOffers")}
          </p>
        )}
      </Panel>
    </>
  );
}

/* ---- Rows -------------------------------------------------------------- */

function WithdrawalRequests() {
  const t = useT();
  const { data } = useWithdrawals();
  const rows = (data?.data ?? []).slice(0, 5);
  if (rows.length === 0) return null;
  return (
    <Panel>
      <PanelHead title={t("bank.savings.withdrawalRequests")} />
      <ul className="flex flex-col divide-y divide-line">
        {rows.map((w: Withdrawal, i: number) => (
          <li key={w.id} className="row-in py-4" style={{ "--i": i } as CSSProperties}>
            <p className="flex flex-wrap items-center gap-2 font-medium">
              <span className="min-w-0 flex-1 truncate">
                {w.sourceName} · {moneyWhole(w.amount)}
              </span>
              <span
                className={`rounded-pill px-2.5 py-1 text-xs font-medium ${
                  w.status === "approved"
                    ? "bg-credit/15 text-credit"
                    : w.status === "declined"
                      ? "bg-ink/10 text-slate"
                      : "bg-butter text-ink"
                }`}
              >
                {w.status === "pending"
                  ? t("bank.savings.waitingOnUs")
                  : w.status === "approved"
                    ? t("label.kyc.approved")
                    : t("bank.savings.declined")}
              </span>
            </p>
            <p className="mt-1 text-sm text-slate">
              {w.status === "pending"
                ? t("bank.savings.withdrawalPending")
                : (w.decisionReason ?? "")}
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function FixedRow({ saving, index }: { saving: FixedSaving; index: number }) {
  const t = useT();
  return (
    <li className="row-in" style={{ "--i": index } as CSSProperties}>
      <Link
        href={`/banking/savings/fixed/${saving.id}`}
        className="group flex flex-wrap items-center gap-x-4 gap-y-3 rounded-btn py-4 transition-colors hover:bg-canvas"
      >
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-butter"
        >
          <Lock className="size-5 text-ink-soft" strokeWidth={1.75} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{saving.name}</span>
          <span className="tnum block text-sm text-slate">
            {t("bank.savings.fixedRowMeta", {
              amount: moneyWhole(saving.principal),
              rate: saving.aer,
              date: formatDate(saving.maturesOn),
            })}
          </span>
        </span>
        <span className="tnum text-right text-sm text-slate">
          <span className="block font-medium text-credit">
            +{money(saving.interestAccrued)}
          </span>
          <span className="block">{t("bank.savings.earnedSoFar")}</span>
        </span>
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-slate transition-transform duration-200 group-hover:translate-x-0.5"
          strokeWidth={1.75}
        />
      </Link>
    </li>
  );
}

function ProductCard({
  product,
  index,
}: {
  product: SavingsProduct;
  index: number;
}) {
  const t = useT();
  const years = product.termMonths / 12;
  const term =
    product.termMonths % 12 === 0
      ? t(
          product.termMonths === 12
            ? "bank.savings.fixedForYear"
            : "bank.savings.fixedForYears",
          { years },
        )
      : t("bank.savings.fixedForMonths", { months: product.termMonths });
  return (
    <article
      className="row-in flex flex-col rounded-[28px] bg-canvas p-5"
      style={{ "--i": index } as CSSProperties}
    >
      <p className="text-sm text-slate">{product.summary}</p>
      <p className="mt-4 flex items-baseline gap-1.5">
        <span className="tnum text-[clamp(2rem,1.4rem+2.4vw,2.75rem)] leading-none font-medium">
          {product.aer}%
        </span>
        <span className="text-sm text-slate">AER</span>
      </p>
      <dl className="tnum mt-5 flex flex-col gap-1.5 text-sm text-slate">
        <div className="flex justify-between gap-4">
          <dt>{t("bank.savings.term")}</dt>
          <dd className="text-ink">{term}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>{t("bank.savings.toOpenWith")}</dt>
          <dd className="text-ink">
            {t("bank.savings.minToMax", {
              min: moneyWhole(product.minDeposit),
              max: moneyWhole(product.maxDeposit),
            })}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>{t("bank.savings.interestPaid")}</dt>
          <dd className="text-ink">
            {product.interestPaid === "monthly"
              ? t("bank.savings.everyMonth")
              : t("bank.savings.atEndOfTerm")}
          </dd>
        </div>
      </dl>
      <div className="mt-6">
        <ActionLink
          href={`/banking/savings/open/${product.slug}`}
          tone="outline"
          size="sm"
          className="w-full justify-center"
        >
          {t("bank.savings.readKeyFacts")}
        </ActionLink>
      </div>
    </article>
  );
}

/* ---- Opening a pot ----------------------------------------------------- */

const tints: { value: PotTint; label: string }[] = [
  { value: "blush", label: "label.tint.blush" },
  { value: "butter", label: "label.tint.butter" },
  { value: "sky", label: "label.tint.sky" },
  { value: "mint", label: "label.tint.mint" },
  { value: "lilac", label: "label.tint.lilac" },
];

/**
 * A pot needs a name and nothing else. The target and the date are the
 * two things people add when they mean it, and both can be filled in
 * later from the pot itself, so neither blocks this form.
 */
function NewPot({ onDone }: { onDone: () => void }) {
  const t = useT();
  const toast = useToast();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [tint, setTint] = useState<PotTint>("butter");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const cents = target
    ? Math.round(Number(target.replace(/[^\d.]/g, "")) * 100)
    : 0;

  async function create() {
    setBusy(true);
    setFields({});
    try {
      const pot = await api.post<Pot>("/v1/pots", {
        name,
        target: cents || null,
        targetDate: targetDate || null,
        tint,
      });
      await refreshAll();
      toast.success(
        t("bank.savings.potOpened", { name: pot.name }),
        t("bank.savings.potOpenedBody"),
      );
      onDone();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length)
        setFields(e.fields);
      else toast.error(t("bank.savings.openPotError"), errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Panel className="flex flex-col gap-6">
      <PanelHead title={t("bank.savings.newPot")} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && !busy) create();
        }}
        className="flex flex-col gap-6"
      >
        <Field
          label={t("bank.savings.potNameLabel")}
          htmlFor="pot-name"
          error={fields.name}
          hint={t("bank.savings.potNameHint")}
          counter={`${name.length}/30`}
        >
          <TextInput
            id="pot-name"
            value={name}
            maxLength={30}
            autoFocus
            placeholder={t("bank.savings.potNamePlaceholder")}
            invalid={Boolean(fields.name)}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        <Field
          label={t("bank.savings.target")}
          htmlFor="pot-target"
          optional
          error={fields.target}
          hint={t("bank.savings.targetHint")}
        >
          <MoneyInput id="pot-target" value={target} onChange={setTarget} />
        </Field>

        <Field
          label={t("bank.savings.byWhen")}
          htmlFor="pot-date"
          optional
          hint={t("bank.savings.byWhenHint")}
        >
          <TextInput
            id="pot-date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </Field>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 font-medium">{t("bank.savings.colour")}</legend>
          <ChoiceCards
            name="tint"
            value={tint}
            onChange={setTint}
            columns={3}
            options={tints.map((tint) => ({
              value: tint.value,
              label: t(tint.label),
              icon: (
                <span
                  aria-hidden="true"
                  className={`block size-6 rounded-full ${potTint[tint.value]}`}
                />
              ),
            }))}
          />
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-6">
          <Action type="button" tone="quiet" onClick={onDone}>
            {t("bank.savings.cancel")}
          </Action>
          <Action type="submit" busy={busy} disabled={!name.trim()}>
            {t("bank.savings.openThePot")}
          </Action>
        </div>
      </form>
    </Panel>
  );
}

/* ---- Small shared bits ------------------------------------------------- */

function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SavingsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6 sm:gap-8">
      {Array.from({ length: 3 }, (_, i) => (
        <Panel key={i}>
          <Skeleton className="h-5 w-32" />
          <div className="mt-6">
            <RowsSkeleton rows={2} />
          </div>
        </Panel>
      ))}
    </div>
  );
}

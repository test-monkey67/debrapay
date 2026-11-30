"use client";

import { useState } from "react";
import { ArrowRight, CircleAlert, Repeat } from "lucide-react";
import { useToast } from "@/components/app/toast";
import {
  Action,
  ErrorState,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  Skeleton,
  StatusPill,
} from "@/components/app/ui";
import { ApiError, api, errorMessage } from "@/lib/bank/client";
import { formatDate, formatTime, parseAmount } from "@/lib/bank/format";
import {
  refreshAll,
  useConversions,
  useCurrencyBalances,
  usePrimaryCurrency,
} from "@/lib/bank/hooks";
import {
  minor,
  type Conversion,
  type CurrencyBalance,
  type CurrencyQuote,
} from "@/lib/bank/trust";
import { useT } from "@/lib/i18n";

/**
 * Holding, and moving between, currencies.
 *
 * Three questions on one screen because they are the same question asked
 * at three lengths: what am I holding, what would a conversion cost, and
 * what have I converted. The rate is always the backend's — the app shows
 * the quote it was given and never computes one, because a rate invented
 * in the browser is a number someone would act on.
 *
 * shortcut: the service's quote endpoint accepts only
 * `source_amount_minor`, while this screen asks which two currencies to
 * convert. Sending the pair under different names would silently ignore
 * the customer's choice, so the mismatch is reported rather than papered
 * over. `PATCH /settings/primary-currency` takes `{ currency }` and the
 * GET answers `{ primary_currency }`; `lib/bank/trust.ts` maps the latter
 * to the shape this screen reads.
 */

/** What most customers hold, in the order the backend tends to return. */
const FALLBACK_CURRENCIES = ["EUR", "USD"];

export default function CurrencyPage() {
  const t = useT();
  const primary = usePrimaryCurrency();

  // The service sends no supported-currency list, so the selectors offer
  // the customer's primary currency plus the pair the product ships with.
  const primaryCode = primary.data?.currency;
  const supported =
    primaryCode && !FALLBACK_CURRENCIES.includes(primaryCode)
      ? [primaryCode, ...FALLBACK_CURRENCIES]
      : FALLBACK_CURRENCIES;

  return (
    <>
      <ScreenHeader
        label={t("bank.currency.label")}
        back={{ href: "/banking", label: t("nav.home") }}
      />

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <Convert supported={supported} />
          <History />
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Balances />
          <PrimaryCurrency supported={supported} />
        </div>
      </div>
    </>
  );
}

/* ---- Balances ----------------------------------------------------------- */

function Balances() {
  const t = useT();
  const { data, error, items, mutate } = useCurrencyBalances();

  return (
    <Panel>
      <PanelHead title={t("bank.currency.holdTitle")} />
      {error ? (
        <ErrorState
          message={t("bank.currency.balancesError")}
          onRetry={() => mutate()}
        />
      ) : !data ? (
        <div aria-hidden="true" className="flex flex-col gap-4">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-5 w-40" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate">{t("bank.currency.oneCurrency")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((balance: CurrencyBalance) => (
            <li
              key={balance.currency}
              className="flex items-baseline justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
            >
              <span className="text-sm text-slate">{balance.currency}</span>
              <span className="tnum font-medium">
                {minor(balance.balance_minor, balance.currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ---- Primary currency --------------------------------------------------- */

function PrimaryCurrency({ supported }: { supported: string[] }) {
  const t = useT();
  const toast = useToast();
  const { data, mutate } = usePrimaryCurrency();
  const [busy, setBusy] = useState(false);

  const current = data?.currency;
  const options = supported.includes(current ?? "")
    ? supported
    : current
      ? [current, ...supported]
      : supported;

  async function choose(currency: string) {
    setBusy(true);
    try {
      await api.patch("/settings/primary-currency", { currency });
      await mutate();
      void refreshAll();
      toast.success(
        t("bank.currency.changed", { currency }),
        t("bank.currency.changedBody"),
      );
    } catch (e) {
      toast.error(t("bank.currency.changeError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.currency.mainTitle")} />
      {!data ? (
        <Skeleton className="h-12 w-full" />
      ) : (
        <>
          <Field
            label={t("bank.currency.mainLabel")}
            htmlFor="primary"
            hint={t("bank.currency.mainHint")}
          >
            <Select
              id="primary"
              value={current ?? ""}
              disabled={busy}
              onChange={(e) => void choose(e.target.value)}
            >
              {options.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </Field>
          <p className="mt-4 text-sm text-slate">
            {t("bank.currency.mainNote")}
          </p>
        </>
      )}
    </Panel>
  );
}

/* ---- Convert ------------------------------------------------------------ */

function Convert({ supported }: { supported: string[] }) {
  const t = useT();
  const toast = useToast();
  const [from, setFrom] = useState(supported[0] ?? "EUR");
  const [to, setTo] = useState(supported[1] ?? supported[0] ?? "USD");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<CurrencyQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});

  const cents = parseAmount(amount);
  const same = from === to;
  const ready = cents != null && cents > 0 && !same;

  async function getQuote() {
    if (cents == null) return;
    setBusy(true);
    setFields({});
    setQuote(null);
    try {
      const result = await api.post<CurrencyQuote>("/currency/quotes", {
        from_currency: from,
        to_currency: to,
        amount_minor: cents,
      });
      setQuote(result);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length)
        setFields(e.fields);
      else toast.error(t("bank.currency.noRate"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function confirmQuote() {
    if (!quote) return;
    setBusy(true);
    try {
      await api.post(`/currency/quotes/${quote.quote_id}/confirm`, {});
      toast.success(
        t("bank.currency.done"),
        t("bank.currency.doneBody", {
          from: minor(quote.amount_minor, quote.from_currency),
          to: minor(quote.converted_amount_minor, quote.to_currency),
        }),
      );
      setQuote(null);
      setAmount("");
      void refreshAll();
    } catch (e) {
      toast.error(t("bank.currency.completeError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.currency.convertTitle")} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !busy && !quote) void getQuote();
        }}
        className="flex flex-col gap-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("move.from")} htmlFor="from">
            <Select
              id="from"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setQuote(null);
              }}
            >
              {supported.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("move.to")} htmlFor="to">
            <Select
              id="to"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setQuote(null);
              }}
            >
              {supported.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label={t("bank.currency.howMuch")}
          htmlFor="convert-amount"
          error={fields.amount_minor}
          hint={same ? t("bank.currency.pickDifferent") : undefined}
        >
          <MoneyInput
            id="convert-amount"
            value={amount}
            onChange={(value) => {
              setAmount(value);
              setQuote(null);
            }}
            invalid={Boolean(fields.amount_minor) || same}
          />
        </Field>

        {quote ? (
          <div className="rounded-btn bg-canvas/70 px-4 py-5">
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate">{t("bank.currency.youConvert")}</dt>
                <dd className="tnum font-medium">
                  {minor(quote.amount_minor, quote.from_currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="flex items-center gap-1.5 text-slate">
                  {t("bank.currency.youGet")}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={2}
                  />
                </dt>
                <dd className="tnum font-medium">
                  {minor(quote.converted_amount_minor, quote.to_currency)}
                </dd>
              </div>
              {quote.rate != null ? (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate">{t("bank.currency.rate")}</dt>
                  <dd className="tnum">{quote.rate}</dd>
                </div>
              ) : null}
            </dl>
            {quote.expires_at ? (
              <p className="mt-3 text-sm text-slate">
                {t("bank.currency.holdsUntil", {
                  time: formatTime(quote.expires_at),
                })}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <p className="measure-tight flex items-start gap-2.5 text-sm text-slate">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
            />
            <span>{t("bank.currency.rateNote")}</span>
          </p>
          {quote ? (
            <Action busy={busy} onClick={confirmQuote} className="shrink-0">
              {t("bank.currency.accept")}
            </Action>
          ) : (
            <Action
              type="submit"
              busy={busy}
              disabled={!ready}
              className="shrink-0"
            >
              {t("bank.currency.getRate")}
            </Action>
          )}
        </div>
      </form>
    </Panel>
  );
}

/* ---- History ------------------------------------------------------------ */

/** The states a settled or in-flight conversion comes back in, in words. */
function statusKey(status: string) {
  if (status === "completed" || status === "done")
    return "bank.currency.statusDone";
  if (status === "pending" || status === "processing")
    return "bank.currency.statusPending";
  return status;
}

function History() {
  const t = useT();
  const { data, error, items, mutate } = useConversions();

  return (
    <Panel>
      <PanelHead title={t("bank.currency.historyTitle")} />
      {error ? (
        <ErrorState
          message={t("bank.currency.historyError")}
          onRetry={() => mutate()}
        />
      ) : !data ? (
        <div aria-hidden="true" className="flex flex-col gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-5 w-56" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="flex items-start gap-3 text-sm text-slate">
          <Repeat
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0"
            strokeWidth={1.75}
          />
          <span>{t("bank.currency.historyEmpty")}</span>
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((conversion: Conversion) => (
            <li
              key={conversion.id}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4 first:pt-0 last:pb-0"
            >
              <span className="min-w-0">
                <span className="tnum block font-medium">
                  {minor(conversion.amount_minor, conversion.from_currency)}
                  <span className="px-1.5 text-slate">→</span>
                  {minor(conversion.converted_amount_minor, conversion.to_currency)}
                </span>
                <span className="block text-sm text-slate">
                  {conversion.created_at ? formatDate(conversion.created_at) : ""}
                </span>
              </span>
              {conversion.status ? (
                <StatusPill
                  tone={
                    conversion.status === "completed" ||
                    conversion.status === "done"
                      ? "credit"
                      : "neutral"
                  }
                >
                  {t(statusKey(conversion.status))}
                </StatusPill>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

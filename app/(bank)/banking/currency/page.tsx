"use client";

import { useId, useState } from "react";
import {
  Action,
  ErrorState,
  Facts,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  StatusPill,
} from "@/components/app/ui";
import {
  useConversions,
  useCurrencyBalances,
  refreshAll,
} from "@/lib/api/hooks";
import { confirmCurrencyConversion, quoteCurrencyConversion } from "@/lib/api/endpoints";
import { errorMessage, newIdempotencyKey } from "@/lib/api/client";
import type * as S from "@/lib/api/schema";
import { formatDate, money, parseAmount } from "@/lib/bank/format";

/**
 * Currency, from `/currency/balances`, `/currency/quotes` and
 * `/currency/quotes/{id}/confirm`.
 *
 * A quote is made from a source amount and lasts a short time; the
 * conversion happens only when that quote is confirmed. The rate is a
 * rational number, so the destination amount is the API's figure and not
 * one this screen calculates.
 */
export default function CurrencyPage() {
  const balances = useCurrencyBalances();
  const conversions = useConversions();
  const id = useId();
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<S.FXQuoteResponse>();
  const [busy, setBusy] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();

  async function getQuote(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    setNotice(undefined);
    const cents = parseAmount(amount);
    if (!cents || cents <= 0) return setProblem("Enter an amount, for example 50.00.");
    setBusy("quote");
    try {
      setQuote(await quoteCurrencyConversion({ body: { source_amount_minor: cents } }));
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  async function confirm() {
    if (!quote) return;
    setBusy("confirm");
    setProblem(undefined);
    try {
      const result = await confirmCurrencyConversion({
        quote_id: quote.id,
        idempotencyKey: newIdempotencyKey(),
      });
      setNotice(
        `${money(result.source_amount_minor)} ${result.source_currency} became ${money(
          result.destination_amount_minor,
        )} ${result.destination_currency}.`,
      );
      setQuote(undefined);
      setAmount("");
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Currency" />

      <Panel>
        <PanelHead title="Your balances" />
        {balances.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : balances.error ? (
          <ErrorState message={errorMessage(balances.error)} onRetry={() => void refreshAll()} />
        ) : (
          <ul className="divide-y divide-line">
            {(balances.data?.balances ?? []).map((balance) => (
              <li key={balance.currency} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <span className="flex items-center gap-2 font-medium">
                  {balance.currency}
                  {balance.is_primary ? <StatusPill tone="info">Primary</StatusPill> : null}
                </span>
                <span className="tnum font-medium">
                  {balance.balance_minor} <span className="text-sm text-slate">{balance.currency} minor units</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-slate">
          The primary currency is {balances.data?.primary_currency ?? "not set"}. Change it in
          Preferences.
        </p>
      </Panel>

      <Panel>
        <PanelHead title="Convert" />
        <form onSubmit={getQuote} noValidate className="flex flex-col gap-4">
          <Field label="Amount to convert (EUR)" htmlFor={id}>
            <MoneyInput id={id} value={amount} onChange={setAmount} size="md" />
          </Field>
          {problem ? <ErrorState message={problem} /> : null}
          {notice ? (
            <p role="status" className="rounded-btn bg-mint px-4 py-3 text-sm text-credit">
              {notice}
            </p>
          ) : null}
          <Action type="submit" busy={busy === "quote"} className="self-start">
            Get a quote
          </Action>
        </form>

        {quote ? (
          <div className="mt-6 border-t border-line pt-5">
            <Facts
              items={[
                { label: "You convert", value: `${money(quote.source_amount_minor)} ${quote.source_currency}` },
                { label: "You receive", value: `${money(quote.destination_amount_minor)} ${quote.destination_currency}` },
                {
                  label: "Rate",
                  value: `${quote.rate_numerator} / ${quote.rate_denominator}`,
                  hint: "Numerator and denominator of the rate the API quoted.",
                },
                { label: "Quote expires", value: formatDate(quote.expires_at) },
              ]}
            />
            <div className="mt-5 flex flex-wrap gap-3">
              <Action busy={busy === "confirm"} onClick={() => void confirm()}>
                Confirm conversion
              </Action>
              <Action tone="quiet" onClick={() => setQuote(undefined)}>
                Discard
              </Action>
            </div>
          </div>
        ) : null}
      </Panel>

      <Panel>
        <PanelHead title="Past conversions" />
        {conversions.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : (conversions.data?.items ?? []).length === 0 ? (
          <p className="text-sm text-slate">No conversions yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {(conversions.data?.items ?? []).map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <span>
                  <span className="block font-medium">
                    {money(item.source_amount_minor)} {item.source_currency} →{" "}
                    {money(item.destination_amount_minor)} {item.destination_currency}
                  </span>
                  <span className="block text-sm text-slate">{formatDate(item.created_at)}</span>
                </span>
                <span className="text-sm text-slate">{item.id}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </main>
  );
}

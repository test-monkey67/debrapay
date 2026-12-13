"use client";

import { useId, useState } from "react";
import {
  Action,
  EmptyState,
  ErrorState,
  Facts,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  TextInput,
} from "@/components/app/ui";
import { useAccountStatement, refreshAll } from "@/lib/api/hooks";
import { errorMessage } from "@/lib/api/client";
import { formatDate, money } from "@/lib/bank/format";

/**
 * The account statement, from `GET /v1/account/statement`: the ledger
 * between two dates, with the balance the ledger adds up to.
 *
 * There is no PDF document to download. The monthly statement routes
 * answer with an empty list and no document, so this screen draws the
 * statement the API actually produces.
 */
export default function StatementsPage() {
  const ids = { from: useId(), to: useId() };
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const [page, setPage] = useState(1);
  const { data, error, isLoading } = useAccountStatement(range.from, range.to, page);

  const entries = data?.entries ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Statement" />

      <Panel>
        <PanelHead title="Choose a period" />
        <div className="flex flex-wrap items-end gap-4">
          <Field label="From" htmlFor={ids.from}>
            <TextInput id={ids.from} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To" htmlFor={ids.to}>
            <TextInput id={ids.to} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Action
            onClick={() => {
              setPage(1);
              setRange({ from: from || undefined, to: to || undefined });
              void refreshAll();
            }}
          >
            Show statement
          </Action>
        </div>
      </Panel>

      <Panel>
        <PanelHead
          title={
            data
              ? `Statement${data.from_date ? ` from ${data.from_date}` : ""}${
                  data.to_date ? ` to ${data.to_date}` : " to today"
                }`
              : "Statement"
          }
        />
        {isLoading && !data ? (
          <Skeleton className="h-32 w-full" />
        ) : error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refreshAll()} />
        ) : !data || entries.length === 0 ? (
          <EmptyState
            word="Clear"
            title="No entries in this period"
            body="Change the dates above, or make a transfer and come back."
          />
        ) : (
          <>
            <Facts
              items={[
                { label: "Account balance", value: money(data.account_balance_minor) },
                { label: "Ledger balance", value: money(data.ledger_balance_minor) },
                {
                  label: "Difference",
                  value: money(data.balance_difference_minor),
                  hint:
                    data.balance_difference_minor === 0
                      ? "The ledger agrees with the account."
                      : "The ledger and the account do not agree. Support has been told.",
                },
              ]}
            />
            <ul className="mt-6 divide-y divide-line">
              {entries.map((entry) => {
                const incoming = entry.direction === "credit";
                return (
                  <li key={entry.entry_id} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{label(entry.transaction_type)}</span>
                      <span className="block text-sm text-slate">
                        {formatDate(entry.created_at)}
                        {entry.counterparty_account_number
                          ? ` · ••••${entry.counterparty_account_number.slice(-4)}`
                          : ""}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className={`tnum block font-medium ${incoming ? "text-credit" : ""}`}>
                        {incoming ? "+" : "−"}
                        {money(entry.amount_minor)}
                      </span>
                      <span className="tnum block text-sm text-slate">
                        {money(entry.ledger_running_balance_minor)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            {pages > 1 ? (
              <div className="mt-5 flex items-center gap-3">
                <Action size="sm" tone="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Newer
                </Action>
                <span className="tnum text-sm text-slate">
                  Page {data.page} of {pages}
                </span>
                <Action size="sm" tone="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                  Older
                </Action>
              </div>
            ) : null}
          </>
        )}
      </Panel>

      <Panel>
        <PanelHead title="Monthly documents" />
        <p className="text-sm text-slate">
          Monthly statement PDFs are not produced by this API yet. The statement
          above is the same ledger, drawn on screen.
        </p>
      </Panel>
    </main>
  );
}

function label(type: string) {
  switch (type) {
    case "transfer":
      return "Bank transfer";
    case "transfer_reversal":
      return "Transfer reversal";
    case "admin_balance_adjustment":
      return "Balance adjustment";
    case "crypto_deposit":
      return "Crypto deposit";
    case "currency_conversion":
      return "Currency conversion";
    default:
      return type;
  }
}

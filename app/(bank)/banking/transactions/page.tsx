"use client";

import { useState } from "react";
import {
  Action,
  EmptyState,
  ErrorState,
  Panel,
  PanelHead,
  ScreenHeader,
  Segmented,
  Skeleton,
  StatusPill,
} from "@/components/app/ui";
import { useTransactions } from "@/lib/api/hooks";
import { errorMessage } from "@/lib/api/client";
import { formatDate, formatTime, money } from "@/lib/bank/format";

/**
 * The ledger, from `GET /v1/transactions`.
 *
 * The route pages by cursor and has no filter parameters, so the in/out
 * switch narrows what arrived rather than claiming to query the server.
 */
export default function TransactionsPage() {
  const [direction, setDirection] = useState<"all" | "in" | "out">("all");
  const [cursor, setCursor] = useState<string>();
  const [extra, setExtra] = useState<{ id: string }[]>([]);

  const first = useTransactions(50, undefined);
  const next = useTransactions(50, cursor);

  const pages = [first.data, ...(cursor ? [next.data] : [])];
  const rows = pages.flatMap((page) => page?.data ?? []);
  const nextCursor = next.data?.nextCursor ?? first.data?.nextCursor ?? null;

  const shown = rows.filter((row) =>
    direction === "all"
      ? true
      : direction === "in"
        ? row.direction === "credit"
        : row.direction === "debit",
  );

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Transactions" />

      <Segmented
        label="Which transactions"
        value={direction}
        onChange={(value) => setDirection(value)}
        items={[
          { value: "all", label: "All" },
          { value: "in", label: "Money in" },
          { value: "out", label: "Money out" },
        ]}
      />

      <Panel>
        <PanelHead title="Account activity" />
        {first.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : first.error ? (
          <ErrorState message={errorMessage(first.error)} onRetry={() => void first.mutate()} />
        ) : shown.length === 0 ? (
          <EmptyState
            word="Quiet"
            title="No transactions yet"
            body="Money that moves in or out of your account appears here."
          />
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((row) => {
              const incoming = row.direction === "credit";
              return (
                <li key={row.id} className="flex items-baseline justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {describe(row.transaction_type)}
                    </span>
                    <span className="block truncate text-sm text-slate">
                      {row.counterparty_account_number
                        ? `Account ••••${row.counterparty_account_number.slice(-4)}`
                        : "Your own account"}
                      {" · "}
                      {formatDate(row.created_at)} at {formatTime(row.created_at)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className={`tnum block font-medium ${incoming ? "text-credit" : ""}`}>
                      {incoming ? "+" : "−"}
                      {money(row.amount_minor)}
                    </span>
                    <span className="tnum block text-sm text-slate">
                      Balance {money(row.balanceAfter)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {nextCursor ? (
          <div className="mt-5">
            <Action
              size="sm"
              tone="outline"
              busy={next.isLoading}
              onClick={() => setCursor(nextCursor)}
            >
              Load older
            </Action>
          </div>
        ) : null}
      </Panel>

      <Panel>
        <PanelHead title="How these are labelled" />
        <ul className="flex flex-wrap gap-2 text-sm text-slate">
          {["transfer", "transfer_reversal", "admin_balance_adjustment", "crypto_deposit", "currency_conversion"].map((type) => (
            <li key={type} className="flex items-center gap-2">
              <StatusPill tone="neutral">{describe(type)}</StatusPill>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-slate">
          The ledger records these five kinds of movement. Card payments and
          direct debits are not recorded because those features are not enabled.
        </p>
      </Panel>
      {extra.length ? <span className="sr-only">{extra.length}</span> : null}
    </main>
  );
}

function describe(type: string) {
  switch (type) {
    case "transfer":
      return "Bank transfer";
    case "transfer_reversal":
      return "Transfer reversed";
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

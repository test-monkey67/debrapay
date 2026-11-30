"use client";

import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import {
  categoryLabel,
  dayHeading,
  formatTime,
  lisbonDay,
  signedMoney,
} from "@/lib/bank/format";
import type { Transaction } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";
import { Amount, Skeleton, StatusPill } from "./ui";

/**
 * The circle at the head of a row. One of two arrows: down-left for money
 * in, up-right for money out. The circle stays neutral on purpose — the
 * amount beside it already carries the green/red, so the row has one colour
 * voice. Circular, like every portrait on the site.
 */
export function MerchantMark({
  amount,
  size = "md",
}: {
  amount: number;
  size?: "md" | "lg";
}) {
  const incoming = amount > 0;
  const Icon = incoming ? ArrowDownLeft : ArrowUpRight;
  const box = size === "lg" ? "size-16 text-lg" : "size-11 text-sm";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-canvas text-ink ${box}`}
    >
      <Icon className={size === "lg" ? "size-7" : "size-5"} strokeWidth={1.6} />
    </span>
  );
}

export function TransactionRow({
  txn,
  index = 0,
  showTime = true,
}: {
  txn: Transaction;
  index?: number;
  showTime?: boolean;
}) {
  const t = useT();
  const pending = txn.status === "pending";
  const reversed = txn.status === "reversed" || txn.status === "declined";
  const detail = pending
    ? t("money.pending")
    : `${t(categoryLabel[txn.category])}${showTime ? ` · ${formatTime(txn.createdAt)}` : ""}`;
  return (
    <li className="row-in" style={{ "--i": index } as CSSProperties}>
      <Link
        href={`/banking/transactions/${txn.id}`}
        className="group -mx-3 flex min-h-16 items-center gap-4 rounded-btn px-3 py-2.5 transition-colors duration-200 hover:bg-canvas focus-visible:bg-canvas"
      >
        <MerchantMark amount={txn.amount} />
        <span className="min-w-0 flex-1">
          <span
            className={`block truncate font-medium ${reversed ? "text-slate line-through" : ""}`}
          >
            {txn.counterparty.name}
          </span>
          <span className="flex items-center gap-2 text-sm text-slate">
            {pending ? (
              <StatusPill tone="caution" waiting>
                {t("money.pending")}
              </StatusPill>
            ) : (
              <span className="truncate">{detail}</span>
            )}
            {txn.dispute?.status === "open" ? (
              <StatusPill tone="info">{t("money.disputed")}</StatusPill>
            ) : null}
          </span>
        </span>
        <span
          className={`text-end ${pending || reversed ? "text-slate" : txn.amount > 0 ? "text-credit" : "text-alert"}`}
        >
          <Amount
            cents={txn.amount}
            signed
            hideable
            className={reversed ? "line-through opacity-60" : ""}
          />
          <span className="sr-only">
            {txn.amount > 0 ? t("money.in") : t("money.out")}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * Transactions under day headings, the way a statement groups them, with
 * the day's net figure beside each heading so a busy Saturday can be
 * seen at a glance before the rows are read.
 */
export function TransactionList({
  items,
  emptyNote,
}: {
  items: Transaction[];
  emptyNote?: string;
}) {
  const tr = useT();
  const days = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of items) {
      const day = lisbonDay(t.createdAt);
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(t);
    }
    return [...map.entries()];
  }, [items]);

  if (!items.length) {
    return (
      <p className="py-8 text-center text-slate">
        {emptyNote ?? tr("money.empty")}
      </p>
    );
  }

  let index = 0;
  return (
    <div className="flex flex-col gap-6">
      {days.map(([day, rows]) => {
        const net = rows
          .filter((r) => r.status !== "reversed" && r.status !== "declined")
          .reduce((s, r) => s + r.amount, 0);
        return (
          <section key={day} aria-label={dayHeading(day)}>
            <div className="mb-1 flex items-baseline justify-between gap-4 border-b border-line pb-2">
              <h3 className="text-sm font-medium">{dayHeading(day)}</h3>
              <span className="tnum hideable text-sm text-slate">
                {signedMoney(net)}
              </span>
            </div>
            <ul className="flex flex-col">
              {rows.map((t) => (
                <TransactionRow key={t.id} txn={t} index={index++} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function TransactionListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-1">
      <Skeleton className="mb-3 h-4 w-24" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-16 items-center gap-4">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40 max-w-[60%]" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

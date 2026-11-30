"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Search, SlidersHorizontal, X } from "lucide-react";
import {
  TransactionList,
  TransactionListSkeleton,
} from "@/components/app/money";
import {
  Action,
  ActionLink,
  EmptyState,
  ErrorState,
  Panel,
  ScreenHeader,
  Select,
  TextInput,
  TextLink,
} from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";
import { exportTransactions } from "@/lib/bank/export";
import { categoryLabel } from "@/lib/bank/format";
import { useAccounts, useTransactions } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import type { Page, SpendingCategory, Transaction } from "@/lib/bank/types";

/**
 * The whole ledger, filterable.
 *
 * People arrive here with one of three things in mind: a name, a month,
 * or an amount. So search is always on the screen while everything else
 * waits behind Filters, and the date range is part of those filters
 * rather than a month picker of its own, because "the fortnight we were
 * away" is a question a month picker cannot answer.
 *
 * Paging is manual. The first page comes from the hook so any change to
 * the filters refetches by itself, and older pages are asked for by
 * cursor and held beside it, which is why the list is assembled here
 * instead of being handed straight through.
 */
export default function TransactionsPage() {
  const t = useT();
  const { data: accounts } = useAccounts();

  const [term, setTerm] = useState("");
  const [q, setQ] = useState("");
  const [accountId, setAccountId] = useState("");
  const [direction, setDirection] = useState("");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState(false);

  const [older, setOlder] = useState<Transaction[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string>();

  // Typing should not fire a request per keystroke; a third of a second
  // after the last one is soon enough to feel immediate.
  useEffect(() => {
    const t = setTimeout(() => setQ(term.trim()), 300);
    return () => clearTimeout(t);
  }, [term]);

  const params = useMemo(
    () => ({
      q: q || undefined,
      accountId: accountId || undefined,
      direction: direction || undefined,
      category: category || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    [q, accountId, direction, category, from, to],
  );

  const { data, error, mutate } = useTransactions(params);

  // Anything a filter change did not ask for is now stale, so it goes.
  useEffect(() => {
    setOlder([]);
    setCursor(data?.nextCursor ?? null);
    setMoreError(undefined);
  }, [data]);

  const rows = [...(data?.data ?? []), ...older];
  const active = [accountId, direction, category, from, to].filter(
    Boolean,
  ).length;
  const filtered = Boolean(q || active);

  async function loadMore() {
    if (!cursor) return;
    setLoadingMore(true);
    setMoreError(undefined);
    try {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries({ ...params, cursor })) {
        if (value) query.set(key, value);
      }
      const page = await api.get<Page<Transaction>>(
        `/v1/transactions?${query.toString()}`,
      );
      setOlder((prev) => [...prev, ...page.data]);
      setCursor(page.nextCursor);
    } catch (e) {
      setMoreError(errorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }

  function clear() {
    setAccountId("");
    setDirection("");
    setCategory("");
    setFrom("");
    setTo("");
  }

  return (
    <>
      <ScreenHeader
        label={t("nav.transactions")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Action
              tone="outline"
              size="sm"
              disabled={!rows.length}
              onClick={() =>
                exportTransactions(rows, accounts?.data, q || undefined)
              }
              icon={
                <Download
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
              }
            >
              {t("bank.txns.export")}
            </Action>
            <ActionLink href="/banking/statements" size="sm" tone="quiet">
              {t("nav.statements")}
            </ActionLink>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate"
            strokeWidth={1.75}
          />
          <TextInput
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={t("bank.txns.searchPlaceholder")}
            aria-label={t("bank.txns.searchAria")}
            className="pl-11"
            autoComplete="off"
            type="search"
          />
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="tap inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-btn border-[1.5px] border-ink/12 px-4 font-medium transition-colors duration-200 hover:border-ink/35 hover:bg-lifted"
        >
          <SlidersHorizontal
            aria-hidden="true"
            className="size-4"
            strokeWidth={1.75}
          />
          {t("bank.txns.filters")}
          {active ? (
            <span className="tnum rounded-pill bg-ink px-2 text-xs leading-5 text-canvas">
              {active}
            </span>
          ) : null}
        </button>
      </div>

      {open ? (
        <Panel className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-3">
            <label className="flex flex-col gap-2">
              <span className="text-sm text-slate">{t("export.account")}</span>
              <Select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                <option value="">{t("bank.txns.allAccounts")}</option>
                {(accounts?.data ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm text-slate">{t("bank.txns.direction")}</span>
              <Select
                value={direction}
                onChange={(e) => setDirection(e.target.value)}
              >
                <option value="">{t("bank.txns.inAndOut")}</option>
                <option value="in">{t("export.moneyIn")}</option>
                <option value="out">{t("export.moneyOut")}</option>
              </Select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm text-slate">{t("bank.txns.category")}</span>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">{t("bank.txns.everyCategory")}</option>
                {(Object.keys(categoryLabel) as SpendingCategory[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {t(categoryLabel[key])}
                    </option>
                  ),
                )}
              </Select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm text-slate">{t("move.from")}</span>
              <TextInput
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm text-slate">{t("move.to")}</span>
              <TextInput
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
          {active ? (
            <div>
              <button
                type="button"
                onClick={clear}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate transition-colors hover:text-ink"
              >
                <X aria-hidden="true" className="size-3.5" strokeWidth={2} />
                {t("bank.txns.clearFilters")}
              </button>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {error ? (
        <ErrorState
          message={t("bank.txns.loadError")}
          onRetry={() => mutate()}
        />
      ) : !data ? (
        <Panel>
          <TransactionListSkeleton rows={8} />
        </Panel>
      ) : !rows.length ? (
        <Panel>
          <EmptyState
            word={t("bank.txns.wordNothing")}
            title={
              filtered ? t("bank.txns.noMatch") : t("bank.txns.noTxns")
            }
            body={
              filtered
                ? t("bank.txns.noMatchBody")
                : t("bank.txns.noTxnsBody")
            }
            action={
              filtered ? (
                <Action
                  tone="outline"
                  onClick={() => {
                    setTerm("");
                    setQ("");
                    clear();
                  }}
                >
                  {t("bank.txns.clearEverything")}
                </Action>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <Panel>
          <p className="mb-5 text-sm text-slate">
            {t(filtered ? "bank.txns.matching" : "bank.txns.showing")}{" "}
            {t("bank.txns.count", { count: rows.length })}
            {cursor ? ` ${t("bank.txns.soFar")}` : ""}.
          </p>
          <TransactionList items={rows} />
          {moreError ? (
            <ErrorState message={moreError} onRetry={loadMore} />
          ) : null}
          {cursor ? (
            <div className="mt-6 flex justify-center">
              <Action tone="outline" busy={loadingMore} onClick={loadMore}>
                {t("bank.txns.showOlder")}
              </Action>
            </div>
          ) : null}
          {!cursor && rows.length > 20 ? (
            <p className="mt-6 text-center text-sm text-slate">
              {t("bank.txns.thatIsEverything")}{" "}
              <TextLink href="/banking/statements">
                {t("command.downloadStatement")}
              </TextLink>{" "}
              {t("bank.txns.forFormalRecord")}
            </p>
          ) : null}
        </Panel>
      )}
    </>
  );
}

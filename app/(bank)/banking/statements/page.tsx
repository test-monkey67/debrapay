"use client";

import { Suspense, type CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight, FileText, Info } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Panel,
  PanelHead,
  ScreenHeader,
  Segmented,
  Skeleton,
  TextLink,
} from "@/components/app/ui";
import { formatDate, formatMonth, money, moneyWhole } from "@/lib/bank/format";
import { useAccounts, useStatements } from "@/lib/bank/hooks";
import type { Account, Statement } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";

/**
 * Statements.
 *
 * A statement is not the same thing as a transaction list: it is a fixed
 * record of a month that has ended, with an opening and a closing
 * balance, and it does not change. The month you are living in is
 * deliberately absent, because a statement for a month that is still
 * moving would be a lie told in the past tense.
 */
export default function StatementsPage() {
  return (
    <Suspense fallback={<StatementsSkeleton />}>
      <Statements />
    </Suspense>
  );
}

function Statements() {
  const t = useT();
  const search = useSearchParams();
  const wanted = search.get("accountId");
  const {
    data: accountsData,
    error: accountsError,
    mutate: reloadAccounts,
  } = useAccounts();
  const {
    data: statements,
    error,
    mutate,
  } = useStatements(wanted ?? undefined);

  const accounts = accountsData?.data ?? [];
  const account = accounts.find((a) => a.id === wanted);

  const rows = statements?.data ?? [];
  const byAccount = groupByAccount(rows, accounts);

  return (
    <>
      <ScreenHeader label={t("bank.stmt.label")} />

      {accounts.length > 1 ? (
        <Segmented
          label={t("bank.stmt.whichAccount")}
          value={wanted ?? "all"}
          items={[
            {
              value: "all",
              label: t("bank.txns.allAccounts"),
              href: "/banking/statements",
            },
            ...accounts.map((a) => ({
              value: a.id,
              label: a.name,
              href: `/banking/statements?accountId=${a.id}`,
            })),
          ]}
        />
      ) : null}

      {accountsError ? (
        <ErrorState
          message={t("bank.home.accountsError")}
          onRetry={() => reloadAccounts()}
        />
      ) : error ? (
        <ErrorState
          message={t("bank.stmt.loadError")}
          onRetry={() => mutate()}
        />
      ) : null}

      {wanted && !account ? (
        <Panel>
          <EmptyState
            word={t("bank.stmt.goneWord")}
            title={t("bank.stmt.goneTitle")}
            body={t("bank.stmt.goneBody")}
            action={
              <TextLink href="/help">{t("bank.stmt.askForThem")}</TextLink>
            }
          />
        </Panel>
      ) : null}

      {!statements ? (
        // A failed request leaves `statements` undefined for good, so the
        // skeleton is only for a request that is still in flight. Once it
        // has failed the banner above is the whole story.
        error || accountsError ? null : (
          <StatementsSkeleton />
        )
      ) : rows.length ? (
        <>
          {byAccount.map(([group, list]) => (
            <Panel key={group.id}>
              <PanelHead
                title={group.name}
                action={
                  <span className="tnum text-sm text-slate">
                    {t("bank.stmt.monthCount", { count: list.length })}
                  </span>
                }
              />
              <ul className="flex flex-col divide-y divide-line">
                {list.map((statement, i) => (
                  <StatementRow
                    key={statement.id}
                    statement={statement}
                    index={i}
                  />
                ))}
              </ul>
            </Panel>
          ))}

          <p className="flex items-start gap-3 px-1 text-sm text-slate">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
            />
            <span className="measure-tight">
              {t("bank.stmt.noteBefore")}{" "}
              <TextLink href="/banking/transactions">
                {t("bank.stmt.noteLink")}
              </TextLink>
              {t("bank.stmt.noteAfter")}
            </span>
          </p>
        </>
      ) : (
        <Panel>
          <EmptyState
            word={t("bank.stmt.emptyWord")}
            title={t("bank.stmt.emptyTitle")}
            body={t("bank.stmt.emptyBody")}
            action={
              <TextLink href="/banking/transactions">
                {t("bank.stmt.seeActivity")}
              </TextLink>
            }
          />
        </Panel>
      )}
    </>
  );
}

/* ---- A row ------------------------------------------------------------- */

function StatementRow({
  statement,
  index,
}: {
  statement: Statement;
  index: number;
}) {
  const t = useT();
  const moved = statement.moneyIn - statement.moneyOut;
  return (
    <li className="row-in" style={{ "--i": index } as CSSProperties}>
      <Link
        href={`/banking/statements/${statement.id}`}
        className="group flex flex-wrap items-center gap-x-4 gap-y-3 rounded-btn py-4 transition-colors hover:bg-canvas"
      >
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas"
        >
          <FileText className="size-5 text-ink-soft" strokeWidth={1.75} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">
            {formatMonth(statement.period)}
          </span>
          <span className="tnum block text-sm text-slate">
            {t("bank.stmt.moneyInOut", {
              in: moneyWhole(statement.moneyIn),
              out: moneyWhole(statement.moneyOut),
            })}
          </span>
        </span>
        <span className="text-right text-sm">
          <span className="tnum block font-medium">
            {money(statement.closingBalance)}
          </span>
          <span className="tnum block text-slate">
            {t(moved >= 0 ? "bank.stmt.movedUp" : "bank.stmt.movedDown", {
              amount: money(Math.abs(moved)),
            })}
          </span>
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

/* ---- Shared ------------------------------------------------------------ */

function groupByAccount(
  rows: Statement[],
  accounts: Account[],
): [Account, Statement[]][] {
  const groups = new Map<string, Statement[]>();
  for (const statement of rows) {
    const list = groups.get(statement.accountId) ?? [];
    list.push(statement);
    groups.set(statement.accountId, list);
  }
  return [...groups.entries()]
    .map(([id, list]) => {
      const account = accounts.find((a) => a.id === id);
      return [
        account,
        list.sort((a, b) => b.period.localeCompare(a.period)),
      ] as [Account | undefined, Statement[]];
    })
    .filter((entry): entry is [Account, Statement[]] => Boolean(entry[0]))
    .sort((a, b) => b[1][0].period.localeCompare(a[1][0].period));
}

function StatementsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6 sm:gap-8">
      {Array.from({ length: 2 }, (_, i) => (
        <Panel key={i}>
          <Skeleton className="h-5 w-36" />
          <div className="mt-6 flex flex-col gap-4">
            {Array.from({ length: 3 }, (_, j) => (
              <div key={j} className="flex items-center gap-4">
                <Skeleton className="size-11 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        </Panel>
      ))}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Download, Info, Printer } from "lucide-react";
import { useToast } from "@/components/app/toast";
import {
  Action,
  EmptyState,
  ErrorState,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  TextLink,
} from "@/components/app/ui";
import {
  formatDate,
  formatIban,
  formatNib,
  formatMonth,
  money,
} from "@/lib/bank/format";
import { useStatement } from "@/lib/bank/hooks";
import type { StatementDetail, Transaction } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";
import { currentLocale } from "@/lib/i18n/store";
import { msg } from "@/lib/i18n/translate";

/**
 * One statement, laid out as a statement.
 *
 * This is the one screen in the app that is meant to be printed, so it is
 * set out like the paper version: who holds the account, which month it
 * covers, the four figures that reconcile it, and every line in order
 * with a running balance down the side. Everything interactive is above
 * the fold and none of it appears in the printed copy.
 */
export default function StatementPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const { data: statement, error, mutate } = useStatement(id);
  const [copied, setCopied] = useState(false);

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.stmt.detailLabel")}
          back={{
            href: "/banking/statements",
            label: t("bank.stmt.label"),
          }}
        />
        <ErrorState
          message={t("bank.stmt.loadDetailError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!statement) {
    return (
      <>
        <ScreenHeader
          label={t("bank.stmt.detailLabel")}
          title={<Skeleton className="h-9 w-48" />}
          back={{
            href: "/banking/statements",
            label: t("bank.stmt.label"),
          }}
        />
        <Panel>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-3 h-4 w-72" />
        </Panel>
      </>
    );
  }

  // Oldest first, so the running balance reads downward the way a printed
  // statement does. The API returns newest first, which suits a list.
  const lines = [...statement.transactions].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );

  function download() {
    if (!statement) return;
    const csv = toCsv(statement, lines);
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `caixa-de-credito-${statement.period}-${statement.account.nib.slice(-4)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setCopied(true);
    toast.success(
      t("bank.stmt.downloaded"),
      t("bank.stmt.downloadedBody"),
    );
  }

  return (
    <>
      <ScreenHeader
        title={formatMonth(statement.period)}
        label={t("bank.stmt.detailLabel")}
        back={{
          href: "/banking/statements",
          label: t("bank.stmt.label"),
        }}
        actions={
          <div className="flex flex-wrap gap-2">
            <Action
              tone="outline"
              size="sm"
              onClick={download}
              icon={
                <Download
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
              }
            >
              {copied
                ? t("bank.stmt.downloadAgain")
                : t("bank.stmt.download")}
            </Action>
            <Action
              tone="quiet"
              size="sm"
              onClick={() => window.print()}
              icon={
                <Printer
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
              }
            >
              {t("bank.stmt.print")}
            </Action>
          </div>
        }
      />

      {/* The masthead of the statement proper: who it is for, which
          account, and which month. Printed or read on screen, this is the
          part that makes it a document rather than a list. */}
      <section
        aria-label={t("bank.stmt.detailsAria")}
        className="rounded-[28px] bg-lifted p-5 sm:rounded-card sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex flex-col gap-1">
            <p className="font-medium">Caixa de Crédito</p>
            <p className="text-sm text-slate">{t("bank.stmt.subtitle")}</p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-medium">{statement.account.name}</p>
            <p className="text-slate">{statement.holder.name}</p>
            <p className="text-slate">
              {[
                statement.holder.address.line1,
                statement.holder.address.line2,
                statement.holder.address.city,
                statement.holder.address.postcode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-x-8 gap-y-5 border-t border-line pt-6 text-sm sm:grid-cols-3">
          <div>
            <p className="text-slate">IBAN</p>
            <p className="tnum mt-0.5 font-medium break-all">
              {formatIban(statement.account.iban)}
            </p>
          </div>
          <div>
            <p className="text-slate">NIB</p>
            <p className="tnum mt-0.5 font-medium">
              {formatNib(statement.account.nib)}
            </p>
          </div>
          <div>
            <p className="text-slate">BIC</p>
            <p className="tnum mt-0.5 font-medium">{statement.account.bic}</p>
          </div>
        </div>

        <div className="mt-8 grid gap-x-8 gap-y-5 border-t border-line pt-6 sm:grid-cols-4">
          <Figure
            label={t("bank.stmt.balanceBrought")}
            value={statement.openingBalance}
          />
          <Figure label={t("export.paidIn")} value={statement.moneyIn} />
          <Figure label={t("export.paidOut")} value={statement.moneyOut} />
          <Figure
            label={t("bank.stmt.balanceCarried")}
            value={statement.closingBalance}
            strong
          />
        </div>

        <p className="mt-6 border-t border-line pt-5 text-sm text-slate">
          {t("bank.stmt.producedOn", {
            date: formatDate(statement.generatedAt),
          })}
        </p>
      </section>

      <Panel>
        <PanelHead
          title={t("bank.stmt.everyLine")}
          action={
            <span className="tnum text-sm text-slate">
              {t("bank.stmt.entryCount", { count: lines.length })}
            </span>
          }
        />
        {lines.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 border-collapse text-sm">
              <caption className="sr-only">
                {t("bank.stmt.tableCaption", {
                  month: formatMonth(statement.period),
                })}
              </caption>
              <thead>
                <tr className="border-b border-line text-left text-slate">
                  <th scope="col" className="py-3 pr-4 font-normal">
                    {t("bank.stmt.date")}
                  </th>
                  <th scope="col" className="py-3 pr-4 font-normal">
                    {t("bank.stmt.details")}
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right font-normal">
                    {t("export.paidOut")}
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right font-normal">
                    {t("export.paidIn")}
                  </th>
                  <th scope="col" className="py-3 text-right font-normal">
                    {t("bank.stmt.balance")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {lines.map((txn) => (
                  <tr
                    key={txn.id}
                    className="border-b border-line/60 last:border-0"
                  >
                    <td className="tnum py-3 pr-4 whitespace-nowrap align-top">
                      {formatDate(txn.createdAt)}
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <span className="block font-medium">
                        {txn.counterparty.name}
                      </span>
                      <span className="block text-slate">
                        {txn.reference || txn.description}
                      </span>
                    </td>
                    <td className="tnum py-3 pr-4 text-right align-top whitespace-nowrap">
                      {txn.amount < 0 ? money(-txn.amount) : ""}
                    </td>
                    <td className="tnum py-3 pr-4 text-right align-top whitespace-nowrap">
                      {txn.amount > 0 ? money(txn.amount) : ""}
                    </td>
                    <td className="tnum py-3 text-right align-top whitespace-nowrap">
                      {txn.balanceAfter === null ? "" : money(txn.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            word={t("bank.stmt.emptyWordDetail")}
            title={t("bank.stmt.emptyTitleDetail")}
            body={t("bank.stmt.emptyBodyDetail")}
            action={
              <TextLink href="/banking/statements">
                {t("bank.stmt.backToStatements")}
              </TextLink>
            }
          />
        )}
      </Panel>

      <p className="flex items-start gap-3 px-1 text-sm text-slate">
        <Info
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0"
          strokeWidth={1.75}
        />
        <span className="measure-tight">{t("bank.stmt.note")}</span>
      </p>
    </>
  );
}

/* ---- Bits -------------------------------------------------------------- */

function Figure({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <div>
      <p className="text-slate">{label}</p>
      <p
        className={`tnum mt-0.5 ${strong ? "text-h3 font-medium" : "font-medium"}`}
      >
        {money(value)}
      </p>
    </div>
  );
}

/**
 * A spreadsheet of the month, which is what most people who ask for a
 * statement are really after: something they can reconcile or hand to an
 * accountant. Excel opens it, and so does anything else.
 */
function toCsv(statement: StatementDetail, lines: Transaction[]) {
  const locale = currentLocale();
  const say = (key: string) => msg(locale, key);
  const cell = (value: string | number | null) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const amount = (cents: number) => (cents / 100).toFixed(2);

  const head = [
    `${say("export.statement")},${cell(statement.account.name)}`,
    `IBAN,${cell(formatIban(statement.account.iban))}`,
    `NIB,${cell(formatNib(statement.account.nib))}`,
    `${say("export.period")},${cell(statement.period)}`,
    `${say("export.opening")},${amount(statement.openingBalance)}`,
    `${say("export.paidIn")},${amount(statement.moneyIn)}`,
    `${say("export.paidOut")},${amount(statement.moneyOut)}`,
    `${say("export.closing")},${amount(statement.closingBalance)}`,
    "",
    [
      say("export.date"),
      say("export.details"),
      say("export.reference"),
      say("export.paidOut"),
      say("export.paidIn"),
      say("export.balance"),
    ].join(","),
  ];

  const rows = lines.map((txn) =>
    [
      cell(formatDate(txn.createdAt)),
      cell(txn.counterparty.name),
      cell(txn.reference ?? txn.description),
      txn.amount < 0 ? amount(-txn.amount) : "",
      txn.amount > 0 ? amount(txn.amount) : "",
      txn.balanceAfter === null ? "" : amount(txn.balanceAfter),
    ].join(","),
  );

  return [...head, ...rows].join("\n");
}

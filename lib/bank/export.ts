import type { Account, Transaction } from "./types";
import {
  formatDate,
  formatTime,
  transactionStatusLabel,
  transactionTypeLabel,
} from "./format";
import { currentLocale } from "@/lib/i18n/store";
import { msg } from "@/lib/i18n/translate";

/**
 * Exports.
 *
 * The one thing a bank app is asked for more than any other: something to
 * open in Excel or hand to an accountant. Everything here is written from
 * the rows the screen is already holding, so nothing is fetched twice and
 * the file always matches what was on screen when the button was pressed.
 *
 * The quoting is the fiddly part — a comma inside a merchant name would
 * otherwise split the row in three — so it is done in one place.
 */
function cell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function euros(cents: number) {
  return (cents / 100).toFixed(2);
}

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

function download(filename: string, rows: string[][]) {
  const text = rows.map((row) => row.join(",")).join("\n");
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** The account a row belongs to, by name rather than by id. */
function namer(accounts?: Account[]) {
  return (id: string) => accounts?.find((a) => a.id === id)?.name ?? "";
}

export function exportTransactions(
  rows: Transaction[],
  accounts?: Account[],
  label?: string,
) {
  const locale = currentLocale();
  const say = (key: Parameters<typeof msg>[1]) => msg(locale, key);
  const name = namer(accounts);
  const head = [
    say("export.date"),
    say("export.time"),
    say("export.description"),
    say("export.reference"),
    say("export.type"),
    say("export.status"),
    say("export.moneyOut"),
    say("export.moneyIn"),
    say("export.balanceAfter"),
    say("export.account"),
  ];
  const body = rows.map((txn) => [
    cell(formatDate(txn.createdAt)),
    cell(formatTime(txn.createdAt)),
    cell(txn.counterparty.name),
    cell(txn.reference || txn.description),
    cell(say(transactionTypeLabel[txn.type])),
    cell(say(transactionStatusLabel[txn.status])),
    cell(txn.amount < 0 ? euros(-txn.amount) : ""),
    cell(txn.amount > 0 ? euros(txn.amount) : ""),
    cell(txn.balanceAfter === null ? "" : euros(txn.balanceAfter)),
    cell(name(txn.accountId)),
  ]);
  download(
    `caixa-de-credito-transactions-${label ? `${label}-` : ""}${stamp()}.csv`,
    [head, ...body],
  );
}

export function exportTransaction(txn: Transaction, accountName?: string) {
  const locale = currentLocale();
  const say = (key: Parameters<typeof msg>[1]) => msg(locale, key);
  const rows = [
    ["Caixa de Crédito", ""],
    [say("export.date"), `${formatDate(txn.createdAt)} ${formatTime(txn.createdAt)}`],
    [say("export.description"), txn.counterparty.name],
    [say("export.reference"), txn.reference || txn.description],
    [say("export.type"), say(transactionTypeLabel[txn.type])],
    [say("export.status"), say(transactionStatusLabel[txn.status])],
    [say("export.account"), accountName ?? ""],
    [say("export.amount"), euros(txn.amount)],
    [
      say("export.balanceAfter"),
      txn.balanceAfter === null ? "" : euros(txn.balanceAfter),
    ],
    ...(txn.cardLast4 ? [["Card", `•••• ${txn.cardLast4}`]] : []),
    [],
    [say("export.field"), say("export.value")],
  ];
  download(
    `caixa-de-credito-transaction-${txn.id}.csv`,
    rows.map((row) => row.map(cell)),
  );
}

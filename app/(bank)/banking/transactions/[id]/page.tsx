"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { CircleCheck, Download, TriangleAlert } from "lucide-react";
import { MerchantMark } from "@/components/app/money";
import { useToast } from "@/components/app/toast";
import {
  Action,
  Amount,
  ErrorState,
  Facts,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  Skeleton,
  StatusPill,
  Textarea,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { exportTransaction } from "@/lib/bank/export";
import {
  categoryLabel,
  formatDate,
  formatTime,
  money,
  transactionTypeLabel,
} from "@/lib/bank/format";
import { refreshAll, useAccounts, useTransaction } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import type { SpendingCategory, Transaction } from "@/lib/bank/types";

/**
 * One transaction, and everything you can do about it.
 *
 * The two things worth doing from here are saying what it was and saying
 * it was wrong, so both are on the page rather than behind a menu. The
 * category saves the moment it changes, because it is a filing decision
 * and not a form; the notes wait to be saved, because they are a sentence
 * someone is writing.
 */
export default function TransactionPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const { data: txn, error, mutate } = useTransaction(id);
  const { data: accounts } = useAccounts();

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.txn.screenLabel")}
          back={{ href: "/banking/transactions", label: t("nav.transactions") }}
        />
        <ErrorState
          message={t("bank.txn.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!txn) {
    return (
      <>
        <ScreenHeader
          label={t("bank.txn.screenLabel")}
          title={<Skeleton className="h-9 w-48" />}
          back={{ href: "/banking/transactions", label: t("nav.transactions") }}
        />
        <Panel>
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="flex flex-col gap-3">
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        </Panel>
      </>
    );
  }

  const reversed = txn.status === "reversed" || txn.status === "declined";
  const pending = txn.status === "pending";
  // The amount carries the green/red: green for money in, red for money
  // out. Pending and voided rows stay slate — a red strikethrough reads as
  // an error rather than a void. Colour is never the only signal: the arrow
  // and the +/− sign say the same thing.
  const amountTone =
    pending || reversed
      ? "text-slate"
      : txn.amount > 0
        ? "text-credit"
        : "text-alert";

  return (
    <>
      <ScreenHeader
        title={txn.counterparty.name}
        back={{ href: "/banking/transactions", label: t("nav.transactions") }}
        actions={
          <Action
            tone="outline"
            size="sm"
            onClick={() =>
              exportTransaction(
                txn,
                accounts?.data.find((a) => a.id === txn.accountId)?.name,
              )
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
        }
      />

      {/* The amount at the size the site gives a balance, with the mark
          beside it: this is the one figure the screen exists to show. */}
      <section
        aria-label={t("bank.txn.amountAria")}
        className="flex items-center gap-5 rounded-[28px] bg-lifted p-5 sm:rounded-card sm:p-8"
      >
        <MerchantMark amount={txn.amount} size="lg" />
        <div className="min-w-0">
          <Amount
            cents={txn.amount}
            signed
            size="xl"
            className={reversed ? `${amountTone} line-through opacity-60` : amountTone}
          />
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate">
            {txn.status === "pending" ? (
              <StatusPill tone="caution" waiting>
                {t("money.pending")}
              </StatusPill>
            ) : null}
            {txn.status === "declined" ? (
              <StatusPill tone="alert">{t("bank.txn.declined")}</StatusPill>
            ) : null}
            {txn.status === "reversed" ? (
              <StatusPill tone="neutral">{t("bank.txn.reversed")}</StatusPill>
            ) : null}
            <span>
              {t("bank.txn.dateAt", {
                date: formatDate(txn.createdAt),
                time: formatTime(txn.createdAt),
              })}
            </span>
          </p>
        </div>
      </section>

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel>
          <PanelHead title={t("bank.txn.details")} />
          <Facts
            items={[
              { label: t("bank.txn.whatItWas"), value: t(transactionTypeLabel[txn.type]) },
              ...(txn.counterparty.iban
                ? [
                    {
                      label: t("bank.txn.theirDetails"),
                      value: (
                        <span className="tnum">{txn.counterparty.iban}</span>
                      ),
                    },
                  ]
                : []),
              ...(txn.cardLast4
                ? [
                    {
                      label: t("export.card"),
                      value: <span className="tnum">•••• {txn.cardLast4}</span>,
                    },
                  ]
                : []),
              ...(txn.counterparty.merchant?.location
                ? [
                    {
                      label: t("bank.txn.where"),
                      value: txn.counterparty.merchant.location,
                    },
                  ]
                : []),
              {
                label: t("bank.txn.statementLine"),
                value: <span className="tnum text-sm">{txn.description}</span>,
              },
              ...(txn.reference
                ? [{ label: t("export.reference"), value: txn.reference }]
                : []),
              { label: t("export.account"), value: <AccountName id={txn.accountId} /> },
              {
                label: t("export.balanceAfter"),
                value:
                  txn.balanceAfter === null ? (
                    <span className="text-slate">{t("bank.txn.notSettled")}</span>
                  ) : (
                    <span className="tnum">{money(txn.balanceAfter)}</span>
                  ),
              },
            ]}
          />
          {txn.paymentId ? (
            <p className="mt-6 border-t border-line pt-5 text-sm text-slate">
              {t("bank.txn.fromPayment")}
            </p>
          ) : null}
        </Panel>

        <div className="flex flex-col gap-6 sm:gap-8">
          <FileIt txn={txn} />
          <Notes txn={txn} />
          {txn.dispute ? (
            <DisputeOpen txn={txn} />
          ) : txn.disputable ? (
            <DisputeStart txn={txn} />
          ) : null}
        </div>
      </div>
    </>
  );
}

/* ---- Filing it --------------------------------------------------------- */

function FileIt({ txn }: { txn: Transaction }) {
  const toast = useToast();
  const t = useT();
  const [value, setValue] = useState<SpendingCategory>(txn.category);
  const [busy, setBusy] = useState(false);

  async function save(next: SpendingCategory) {
    const previous = value;
    setValue(next);
    setBusy(true);
    try {
      await api.patch(`/v1/transactions/${txn.id}`, { category: next });
      await refreshAll();
      toast.success(
        t("bank.txn.filedUnder", {
          category: t(categoryLabel[next]).toLowerCase(),
        }),
      );
    } catch (e) {
      setValue(previous);
      toast.error(t("bank.txn.saveError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.txn.whatWasItFor")} />
      <label className="flex flex-col gap-2">
        <span className="sr-only">{t("bank.txns.category")}</span>
        <Select
          value={value}
          disabled={busy}
          onChange={(e) => save(e.target.value as SpendingCategory)}
        >
          {(Object.keys(categoryLabel) as SpendingCategory[]).map((key) => (
            <option key={key} value={key}>
              {t(categoryLabel[key])}
            </option>
          ))}
        </Select>
      </label>
      <p className="measure-tight mt-3 text-sm text-slate">
        {t("bank.txn.categoryNote")}
      </p>
    </Panel>
  );
}

/* ---- Notes ------------------------------------------------------------- */

function Notes({ txn }: { txn: Transaction }) {
  const toast = useToast();
  const t = useT();
  const [value, setValue] = useState(txn.notes ?? "");
  const [busy, setBusy] = useState(false);
  const dirty = value !== (txn.notes ?? "");

  async function save() {
    setBusy(true);
    try {
      await api.patch(`/v1/transactions/${txn.id}`, { notes: value });
      await refreshAll();
      toast.success(t("bank.txn.noteSaved"));
    } catch (e) {
      toast.error(t("bank.txn.noteSaveError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.txn.yourNote")} />
      <Textarea
        value={value}
        maxLength={280}
        placeholder={t("bank.txn.notePlaceholder")}
        aria-label={t("bank.txn.yourNote")}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="mt-3 flex items-center justify-between gap-4">
        <span className="tnum text-sm text-slate">{value.length}/280</span>
        <Action size="sm" busy={busy} disabled={!dirty} onClick={save}>
          {t("bank.txn.saveNote")}
        </Action>
      </div>
      <p className="measure-tight mt-3 text-sm text-slate">
        {t("bank.txn.notePrivacy")}
      </p>
    </Panel>
  );
}

/* ---- Disputes ---------------------------------------------------------- */

const reasons = [
  { value: "not_mine", label: "bank.txn.reasonNotMine" },
  { value: "wrong_amount", label: "bank.txn.reasonAmount" },
  { value: "not_received", label: "bank.txn.reasonNotReceived" },
  { value: "duplicate", label: "bank.txn.reasonDuplicate" },
  { value: "cancelled", label: "bank.txn.reasonCancelled" },
  { value: "other", label: "bank.txn.reasonOther" },
];

function DisputeStart({ txn }: { txn: Transaction }) {
  const toast = useToast();
  const t = useT();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function raise() {
    setBusy(true);
    setError(undefined);
    try {
      await api.post(`/v1/transactions/${txn.id}/dispute`, { reason });
      await refreshAll();
      toast.success(
        t("bank.txn.disputeRaised"),
        t("bank.txn.disputeRaisedBody"),
      );
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (e.fields.reason ?? e.message)
          : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <PanelHead title={t("bank.txn.disputeTitle")} />
      <p className="measure-tight text-sm text-slate">
        {t("bank.txn.disputeIntro")}
      </p>
      <div className="mt-5">
        <Field label={t("bank.txn.disputeField")} htmlFor="reason" error={error}>
          <Select
            id="reason"
            value={reason}
            invalid={Boolean(error)}
            onChange={(e) => setReason(e.target.value)}
          >
            <option value="">{t("bank.txn.chooseOne")}</option>
            {reasons.map((r) => (
              <option key={r.value} value={r.value}>
                {t(r.label)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-5">
        <Action tone="outline" busy={busy} disabled={!reason} onClick={raise}>
          {t("bank.txn.disputeAction")}
        </Action>
      </div>
    </Panel>
  );
}

function DisputeOpen({ txn }: { txn: Transaction }) {
  const t = useT();
  const resolved = txn.dispute?.status !== "open";
  const refunded = txn.dispute?.status === "resolved_refund";
  return (
    <Panel>
      <PanelHead title={t("bank.txn.ourReview")} />
      <div
        className={`flex items-start gap-3 rounded-btn px-4 py-3 text-sm ${resolved ? (refunded ? "bg-mint" : "bg-canvas") : "bg-butter"}`}
      >
        {refunded ? (
          <CircleCheck
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-credit"
            strokeWidth={1.75}
          />
        ) : (
          <TriangleAlert
            aria-hidden="true"
            className={`mt-0.5 size-5 shrink-0 ${resolved ? "text-slate" : "text-caution"}`}
            strokeWidth={1.75}
          />
        )}
        <p>
          <span className="block font-medium">
            {resolved
              ? refunded
                ? t("bank.txn.refunded")
                : t("bank.txn.noRefund")
              : t("bank.txn.disputeRaised")}
          </span>
          <span className="text-ink-soft">
            {resolved
              ? refunded
                ? t("bank.txn.refundBody")
                : t("bank.txn.noRefundBody")
              : t("bank.txn.disputeOpened", {
                  date: formatDate(txn.dispute?.openedAt ?? txn.createdAt),
                })}
          </span>
        </p>
      </div>
    </Panel>
  );
}

/* ---- Shared ------------------------------------------------------------ */

function AccountName({ id }: { id: string }) {
  const { data } = useAccounts();
  const account = data?.data.find((a) => a.id === id);
  return account ? (
    <>{account.name}</>
  ) : (
    <Skeleton className="inline-block h-4 w-28 align-middle" />
  );
}

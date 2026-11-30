"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import { CalendarClock, Repeat, Trash } from "lucide-react";
import { useConfirm } from "@/components/app/overlay";
import { useToast } from "@/components/app/toast";
import {
  Action,
  ActionLink,
  EmptyState,
  ErrorState,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
} from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";
import { formatDate, initials, money } from "@/lib/bank/format";
import {
  refreshAll,
  useAccounts,
  useDirectDebits,
  usePayments,
  useStandingOrders,
} from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import type { DirectDebit, Payment, StandingOrder } from "@/lib/bank/types";

/**
 * Everything that moves on its own.
 *
 * Three kinds of thing live here and they are not the same, so they are
 * three sections rather than one list: a payment you booked for a date,
 * a standing order you set the amount of, and a direct debit where the
 * company decides the amount and tells you before it takes it. Merging
 * them would make the page shorter and the answer to "who can take money
 * out of my account?" much harder to find.
 *
 * Every row here can be stopped from here, which is why there is no
 * screen behind a row: the only thing anyone opens this page to do is
 * call one of them off.
 */
export default function ScheduledPage() {
  const {
    data: payments,
    error: paymentsError,
    mutate: reloadPayments,
  } = usePayments("scheduled");
  const {
    data: orders,
    error: ordersError,
    mutate: reloadOrders,
  } = useStandingOrders();
  const {
    data: debits,
    error: debitsError,
    mutate: reloadDebits,
  } = useDirectDebits();

  const error = paymentsError ?? ordersError ?? debitsError;
  const retry = () => {
    reloadPayments();
    reloadOrders();
    reloadDebits();
  };

  const booked = payments?.data ?? [];
  const active = (orders?.data ?? []).filter((o) => o.status === "active");
  const collecting = (debits?.data ?? []).filter((d) => d.status === "active");
  const nothingAtAll =
    payments &&
    orders &&
    debits &&
    !booked.length &&
    !active.length &&
    !collecting.length;

  const t = useT();

  return (
    <>
      <ScreenHeader
        label={t("bank.sched.title")}
        back={{ href: "/banking", label: t("nav.home") }}
      />

      {error ? (
        <ErrorState message={t("bank.sched.loadError")} onRetry={retry} />
      ) : null}

      {nothingAtAll ? (
        <Panel>
          <EmptyState
            word={t("bank.addmoney.nothing")}
            title={t("bank.sched.emptyTitle")}
            body={t("bank.sched.emptyBody")}
            action={
              <ActionLink href="/banking/send">{t("nav.sendMoney")}</ActionLink>
            }
          />
        </Panel>
      ) : null}

      {/* One-off payments booked for a date sit at the top: they are the
          ones with an expiry, and the ones people come here to cancel. */}
      {!nothingAtAll && !paymentsError ? (
        <Panel>
          <PanelHead title={t("bank.sched.booked")} />
          {!payments ? (
            <RowsSkeleton rows={2} />
          ) : booked.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {booked.map((payment, i) => (
                <BookedRow key={payment.id} payment={payment} index={i} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate">{t("bank.sched.noBooked")}</p>
          )}
        </Panel>
      ) : null}

      {!nothingAtAll && !ordersError ? (
        <Panel>
          <PanelHead
            title={t("bank.sched.standingOrders")}
            action={
              <span className="text-sm text-slate">
                {active.length
                  ? t("bank.sched.running", { count: active.length })
                  : null}
              </span>
            }
          />
          {!orders ? (
            <RowsSkeleton rows={2} />
          ) : active.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {active.map((order, i) => (
                <OrderRow key={order.id} order={order} index={i} />
              ))}
            </ul>
          ) : (
            <p className="measure-tight text-sm text-slate">
              {t("bank.sched.noOrders")}
            </p>
          )}
        </Panel>
      ) : null}

      {!nothingAtAll && !debitsError ? (
        <Panel>
          <PanelHead title={t("bank.sched.directDebits")} />
          {!debits ? (
            <RowsSkeleton rows={2} />
          ) : collecting.length ? (
            <ul className="flex flex-col divide-y divide-line">
              {collecting.map((debit, i) => (
                <DebitRow key={debit.id} debit={debit} index={i} />
              ))}
            </ul>
          ) : (
            <p className="measure-tight text-sm text-slate">
              {t("bank.sched.noDebits")}
            </p>
          )}
          <p className="measure-tight mt-6 border-t border-line pt-5 text-sm text-slate">
            {t("bank.sched.debitNote")}
          </p>
        </Panel>
      ) : null}
    </>
  );
}

/* ---- Rows -------------------------------------------------------------- */

/**
 * A payment booked for a date. Nothing has left the account, which is
 * what the confirm says, because the reason people cancel one is that
 * the money is still theirs to keep.
 */
function BookedRow({ payment, index }: { payment: Payment; index: number }) {
  const confirm = useConfirm();
  const toast = useToast();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const from = useAccountName(payment.fromAccountId);

  async function cancel() {
    const answer = await confirm({
      title: t("bank.sched.cancelPaymentTitle", { name: payment.payee.name }),
      body: t("bank.sched.cancelPaymentBody", {
        amount: money(payment.amount),
        date: formatDate(payment.scheduledFor ?? payment.createdAt),
      }),
      confirmLabel: t("bank.sched.cancelIt"),
      cancelLabel: t("confirm.keep"),
      tone: "danger",
    });
    if (!answer.confirmed) return;
    setBusy(true);
    try {
      await api.post(`/v1/payments/${payment.id}/cancel`, {});
      await refreshAll();
      toast.success(
        t("bank.sched.cancelled"),
        t("bank.sched.cancelledBody", { name: payment.payee.name }),
      );
    } catch (e) {
      toast.error(t("bank.sched.cancelError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li
      className="row-in flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0"
      style={{ "--i": index } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas"
      >
        <CalendarClock className="size-5 text-ink-soft" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{payment.payee.name}</span>
        <span className="tnum block text-sm text-slate">
          {t("bank.sched.on", {
            amount: money(payment.amount),
            date: formatDate(payment.scheduledFor ?? payment.createdAt),
          })}
          {from ? t("bank.sched.from", { account: from }) : ""}
        </span>
        {payment.reference ? (
          <span className="block truncate text-sm text-slate">
            {t("bank.sched.reference", { reference: payment.reference })}
          </span>
        ) : null}
      </span>
      <Action
        tone="quiet"
        size="sm"
        busy={busy}
        onClick={cancel}
        icon={
          <Trash aria-hidden="true" className="size-4" strokeWidth={1.75} />
        }
      >
        {t("bank.sched.cancel")}
      </Action>
    </li>
  );
}

function OrderRow({ order, index }: { order: StandingOrder; index: number }) {
  const confirm = useConfirm();
  const toast = useToast();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const from = useAccountName(order.fromAccountId);

  async function stop() {
    const answer = await confirm({
      title: t("bank.sched.stopOrderTitle", { name: order.payee.name }),
      body: t("bank.sched.stopOrderBody", {
        amount: money(order.amount),
        frequency: t(frequencyLabel[order.frequency]),
      }),
      confirmLabel: t("bank.sched.stopIt"),
      cancelLabel: t("confirm.keep"),
      tone: "danger",
    });
    if (!answer.confirmed) return;
    setBusy(true);
    try {
      await api.delete(`/v1/standing-orders/${order.id}`);
      await refreshAll();
      toast.success(
        t("bank.sched.orderStopped"),
        t("bank.sched.orderStoppedBody", { name: order.payee.name }),
      );
    } catch (e) {
      toast.error(t("bank.sched.stopOrderError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li
      className="row-in flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0"
      style={{ "--i": index } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas"
      >
        <Repeat className="size-5 text-ink-soft" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{order.payee.name}</span>
        <span className="tnum block text-sm text-slate">
          {money(order.amount)} {t(frequencyLabel[order.frequency])} ·{" "}
          {t("bank.sched.next", {
            date: formatDate(order.nextPaymentDate),
          })}
          {from ? t("bank.sched.from", { account: from }) : ""}
        </span>
        {order.reference ? (
          <span className="block truncate text-sm text-slate">
            {t("bank.sched.reference", { reference: order.reference })}
          </span>
        ) : null}
      </span>
      <Action
        tone="quiet"
        size="sm"
        busy={busy}
        onClick={stop}
        icon={
          <Trash aria-hidden="true" className="size-4" strokeWidth={1.75} />
        }
      >
        {t("bank.sched.stop")}
      </Action>
    </li>
  );
}

function DebitRow({ debit, index }: { debit: DirectDebit; index: number }) {
  const confirm = useConfirm();
  const toast = useToast();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const from = useAccountName(debit.fromAccountId);

  async function cancel() {
    const answer = await confirm({
      title: t("bank.sched.cancelDebitTitle", { name: debit.originator }),
      body: t("bank.sched.cancelDebitBody", {
        originator: debit.originator,
        account: from ?? t("bank.addmoney.yourAccount"),
      }),
      confirmLabel: t("bank.sched.cancelIt"),
      cancelLabel: t("confirm.keep"),
      tone: "danger",
    });
    if (!answer.confirmed) return;
    setBusy(true);
    try {
      await api.delete(`/v1/direct-debits/${debit.id}`);
      await refreshAll();
      toast.success(
        t("bank.sched.debitCancelled"),
        t("bank.sched.debitCancelledBody", { name: debit.originator }),
      );
    } catch (e) {
      toast.error(t("bank.sched.cancelDebitError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li
      className="row-in flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0"
      style={{ "--i": index } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas font-medium text-ink-soft"
      >
        {initials(debit.originator)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{debit.originator}</span>
        <span className="tnum block text-sm text-slate">
          {debit.nextCollection
            ? t("bank.sched.collectionOn", {
                amount: money(debit.nextCollection.amount),
                date: formatDate(debit.nextCollection.date),
              })
            : t("bank.sched.noCollection")}
          {debit.lastCollection
            ? t("bank.sched.lastCollection", {
                amount: money(debit.lastCollection.amount),
                date: formatDate(debit.lastCollection.date),
              })
            : ""}
        </span>
        <span className="tnum block truncate text-sm text-slate">
          {t("bank.sched.creditorId", { id: debit.creditorId })}
          {debit.reference ? ` · ${debit.reference}` : ""}
        </span>
      </span>
      <Action
        tone="quiet"
        size="sm"
        busy={busy}
        onClick={cancel}
        icon={
          <Trash aria-hidden="true" className="size-4" strokeWidth={1.75} />
        }
      >
        {t("bank.sched.cancel")}
      </Action>
    </li>
  );
}

function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-60" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---- Shared ------------------------------------------------------------ */

const frequencyLabel: Record<StandingOrder["frequency"], string> = {
  weekly: "bank.sched.freqWeekly",
  monthly: "bank.sched.freqMonthly",
  quarterly: "bank.sched.freqQuarterly",
  yearly: "bank.sched.freqYearly",
};

/**
 * A standing order and a direct debit both name the account they leave,
 * and neither names it in a way a person can read. The accounts list is
 * already in the cache on every screen that shows either, so this reads
 * from it rather than costing a request of its own.
 */
function useAccountName(id: string) {
  const { data } = useAccounts();
  return data?.data.find((a) => a.id === id)?.name;
}

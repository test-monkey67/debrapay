"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { CalendarClock, Lock, TrendingUp } from "lucide-react";
import {
  Action,
  ActionLink,
  Amount,
  ErrorState,
  Facts,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  StatusPill,
  Textarea,
  useNow,
} from "@/components/app/ui";
import { Sheet } from "@/components/app/overlay";
import { useToast } from "@/components/app/toast";
import { formatDate, money } from "@/lib/bank/format";
import { api, errorMessage } from "@/lib/bank/client";
import { refreshAll, useFixedSaving, useWithdrawals } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";

/**
 * One fixed rate saver.
 *
 * The number people open this screen to see is not the balance, which
 * they knew when they put it in, but what it has earned and what it will
 * have earned by the date. Those are shown as a pair, with the date
 * between them, because the second one is only true if nothing changes
 * and it would be dishonest to show it without the first.
 */
export default function FixedSavingPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const now = useNow(60_000);
  const { data: saving, error, mutate } = useFixedSaving(id);

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.fixed.label")}
          back={{ href: "/banking/savings", label: t("nav.savings") }}
        />
        <ErrorState
          message={t("bank.fixed.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!saving) {
    return (
      <>
        <ScreenHeader
          label={t("bank.fixed.label")}
          title={<Skeleton className="h-9 w-56" />}
          back={{ href: "/banking/savings", label: t("nav.savings") }}
        />
        <Panel>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-3 h-4 w-64" />
        </Panel>
      </>
    );
  }

  const matured =
    saving.status === "matured" ||
    (now ? new Date(saving.maturesOn).getTime() <= now : false);
  const daysLeft = now
    ? Math.max(
        0,
        Math.ceil((new Date(saving.maturesOn).getTime() - now) / 86_400_000),
      )
    : null;

  return (
    <>
      <ScreenHeader
        title={saving.name}
        label={t("bank.fixed.label")}
        back={{ href: "/banking/savings", label: t("nav.savings") }}
      />

      {/* The locked-in figure leads, because it is the whole point of a
          fixed rate: the money is not going anywhere until that date, and
          neither is the rate. */}
      <Panel>
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:gap-10">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate">{t("bank.fixed.inThisAccount")}</p>
            <Amount
              cents={saving.principal}
              hideable
              size="xl"
              className="mt-1"
            />
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate">
              {matured ? (
                <StatusPill tone="credit">{t("bank.fixed.matured")}</StatusPill>
              ) : (
                <StatusPill tone="info">
                  {daysLeft === null
                    ? t("bank.fixed.fixedTerm")
                    : t(
                        daysLeft === 1
                          ? "bank.fixed.dayToGo"
                          : "bank.fixed.daysToGo",
                        { days: daysLeft },
                      )}
                </StatusPill>
              )}
              <span>
                {t("bank.fixed.maturesOn", {
                  date: formatDate(saving.maturesOn),
                })}
              </span>
            </p>
          </div>

          <div className="grid w-full gap-6 sm:w-auto sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate">{t("bank.fixed.earnedSoFar")}</p>
              <p className="tnum mt-1 text-h3 font-medium text-credit">
                +{money(saving.interestAccrued)}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate">{t("bank.fixed.byMaturity")}</p>
              <p className="tnum mt-1 text-h3 font-medium">
                +{money(saving.interestProjected)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-5 text-sm text-slate">
          <span className="flex items-center gap-2">
            <TrendingUp
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.75}
            />
            <span className="tnum">
              {t("bank.fixed.perDay", {
                amount: money(saving.interestPerDay),
              })}
            </span>
          </span>
          <span className="flex items-center gap-2">
            <Lock aria-hidden="true" className="size-4" strokeWidth={1.75} />
            <span>{t("bank.fixed.fixedAt", { rate: saving.aer })}</span>
          </span>
        </div>
      </Panel>

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel>
          <PanelHead title={t("bank.fixed.terms")} />
          <Facts
            items={[
              {
                label: t("bank.fixed.interestRate"),
                value: <span className="tnum">{saving.aer}% AER</span>,
              },
              { label: t("bank.fixed.opened"), value: formatDate(saving.openedAt) },
              { label: t("bank.fixed.matures"), value: formatDate(saving.maturesOn) },
              {
                label: t("bank.fixed.whenItEnds"),
                value:
                  saving.maturityInstruction === "renew"
                    ? t("bank.fixed.rollOver")
                    : t("bank.fixed.toCurrent"),
                hint: t("bank.fixed.whenItEndsHint"),
              },
              {
                label: t("bank.savings.interestPaid"),
                value: t("bank.fixed.interestAdded"),
              },
            ]}
          />
        </Panel>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("bank.fixed.earlyTitle")} />
            <p className="measure-tight text-sm text-slate">
              {t("bank.fixed.earlyBody", {
                amount: money(saving.interestAccrued),
              })}
            </p>
            <WithdrawalRequest savingId={saving.id} active={saving.status === "active"} />
          </Panel>

          <Panel>
            <PanelHead title={t("bank.fixed.endTitle")} />
            <p className="measure-tight text-sm text-slate">
              {saving.maturityInstruction === "renew"
                ? t("bank.fixed.endRenew", {
                    date: formatDate(saving.maturesOn),
                  })
                : t("bank.fixed.endReturn", {
                    date: formatDate(saving.maturesOn),
                  })}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ActionLink href="/banking/savings" tone="outline" size="sm">
                {t("bank.fixed.otherRates")}
              </ActionLink>
              <ActionLink
                href="/help"
                tone="quiet"
                size="sm"
                icon={
                  <CalendarClock
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.75}
                  />
                }
              >
                {t("bank.fixed.askUs")}
              </ActionLink>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

function WithdrawalRequest({ savingId, active }: { savingId: string; active: boolean }) {
  const t = useT();
  const toast = useToast();
  const { data: withdrawals, mutate } = useWithdrawals();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mine = (withdrawals?.data ?? []).filter((w) => w.sourceId === savingId);
  const pending = mine.find((w) => w.status === "pending");
  const decided = mine.filter((w) => w.status !== "pending").slice(0, 2);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.post("/v1/withdrawals", {
        sourceKind: "fixed_saving",
        sourceId: savingId,
        reason,
      });
      await mutate();
      await refreshAll();
      setOpen(false);
      setReason("");
      toast.success(
        t("bank.fixed.requestSent"),
        t("bank.fixed.requestSentBody"),
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!active && !pending && decided.length === 0) return null;

  return (
    <div className="mt-5 flex flex-col gap-3">
      {pending ? (
        <p className="rounded-btn bg-ink/[0.06] px-4 py-3 text-sm">
          <span className="font-medium">{t("bank.savings.waitingOnUs")}.</span>{" "}
          {t("bank.fixed.youAsked", {
            date: new Date(pending.requestedAt).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            }),
          })}
        </p>
      ) : active ? (
        <Action tone="outline" size="sm" onClick={() => setOpen(true)}>
          {t("bank.fixed.askEarly")}
        </Action>
      ) : null}
      {decided.map((w) => (
        <p key={w.id} className="text-sm text-slate">
          {w.status === "approved"
            ? t("label.kyc.approved")
            : t("bank.savings.declined")}
          {w.decisionReason ? ` — ${w.decisionReason}` : ""}
        </p>
      ))}
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t("bank.fixed.takeOutEarly")}
        footer={
          <>
            <Action tone="quiet" onClick={() => setOpen(false)}>
              {t("bank.savings.cancel")}
            </Action>
            <Action tone="accent" onClick={submit} busy={busy} disabled={reason.trim().length < 10}>
              {t("bank.fixed.sendRequest")}
            </Action>
          </>
        }
      >
        <p className="mb-4 text-sm text-slate">
          {t("bank.fixed.earlySheetBody")}
        </p>
        <div className="flex flex-col gap-4">
          <Field
            label={t("bank.fixed.reasonLabel")}
            htmlFor="withdraw-reason"
            hint={t("bank.fixed.reasonHint")}
            error={error ?? undefined}
          >
            <Textarea
              id="withdraw-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("bank.fixed.reasonPlaceholder")}
              rows={4}
            />
          </Field>
        </div>
      </Sheet>
    </div>
  );
}

"use client";

import { useParams } from "next/navigation";
import { useId, useState } from "react";
import {
  Action,
  Bar,
  DigitsInput,
  ErrorState,
  Facts,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ProgressRing,
  ScreenHeader,
  Skeleton,
  StatusPill,
} from "@/components/app/ui";
import {
  useSavingsGoal,
  useSavingsMovements,
  refreshAll,
} from "@/lib/api/hooks";
import {
  archiveSavingsGoal,
  contributeToSavingsGoal,
  updateSavingsGoal,
  withdrawFromSavingsGoal,
} from "@/lib/api/endpoints";
import { errorMessage, newIdempotencyKey } from "@/lib/api/client";
import { formatDate, money, parseAmount } from "@/lib/bank/format";

/**
 * One savings goal: its total, its movements, and the four writes the API
 * documents for it — contribute, withdraw, edit, archive.
 *
 * A contribution or withdrawal carries the transaction PIN and an
 * idempotency key, so a retry after a dropped connection cannot move the
 * same money twice.
 */
export default function SavingsGoalPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const goal = useSavingsGoal(id);
  const movements = useSavingsMovements(id);
  const ids = { amount: useId(), pin: useId(), name: useId(), target: useId() };

  const [direction, setDirection] = useState<"contribution" | "withdrawal">("contribution");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");

  const record = goal.data;

  async function move(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    setNotice(undefined);
    const cents = parseAmount(amount);
    if (!cents) return setProblem("Enter an amount, for example 25.00.");
    if (pin.length < 4) return setProblem("Enter your transaction PIN.");
    setBusy(true);
    try {
      const body = { amount_minor: cents, pin };
      if (direction === "contribution") {
        await contributeToSavingsGoal({
          goal_id: id,
          idempotencyKey: newIdempotencyKey(),
          body,
        });
      } else {
        await withdrawFromSavingsGoal({
          goal_id: id,
          idempotencyKey: newIdempotencyKey(),
          body,
        });
      }
      setAmount("");
      setPin("");
      setNotice(
        direction === "contribution"
          ? `${money(cents)} moved into ${record?.name ?? "the goal"}.`
          : `${money(cents)} moved back to your account.`,
      );
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function saveDetails(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    const cents = target ? parseAmount(target) : undefined;
    if (target && !cents) return setProblem("Enter a target amount.");
    setBusy(true);
    try {
      await updateSavingsGoal({
        goal_id: id,
        body: { name: name.trim() || null, target_amount_minor: cents ?? null },
      });
      setEditing(false);
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function archive() {
    setBusy(true);
    setProblem(undefined);
    try {
      await archiveSavingsGoal({ goal_id: id });
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  if (goal.isLoading) {
    return (
      <main className="flex flex-col gap-6">
        <ScreenHeader label="Savings goal" back={{ href: "/banking/savings", label: "Savings" }} />
        <Skeleton className="h-40 w-full" />
      </main>
    );
  }

  if (!record) {
    return (
      <main className="flex flex-col gap-6">
        <ScreenHeader label="Savings goal" back={{ href: "/banking/savings", label: "Savings" }} />
        <ErrorState message={errorMessage(goal.error)} onRetry={() => void refreshAll()} />
      </main>
    );
  }

  const rows = movements.data?.data ?? [];

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader
        label="Savings goal"
        title={record.name}
        back={{ href: "/banking/savings", label: "Savings" }}
      />

      <Panel>
        <div className="flex flex-wrap items-center gap-6">
          <ProgressRing value={record.progressBasisPoints / 10_000} size={96}>
            <span className="tnum text-sm font-medium">
              {Math.round(record.progressBasisPoints / 100)}%
            </span>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate">Put aside</p>
            <p className="text-h2 tnum">{money(record.saved_amount_minor)}</p>
            <p className="mt-1 text-sm text-slate">
              of {money(record.target_amount_minor)}
            </p>
            <div className="mt-3">
              <Bar value={record.progressBasisPoints / 10_000} />
            </div>
          </div>
          <StatusPill tone={record.status === "active" ? "credit" : "neutral"}>
            {record.status === "active" ? "Active" : "Archived"}
          </StatusPill>
        </div>
        {record.description ? (
          <p className="measure-tight mt-4 text-sm text-slate">{record.description}</p>
        ) : null}
        <Facts
          className="mt-6"
          items={[
            { label: "Opened", value: formatDate(record.createdAt) },
            { label: "Last movement", value: formatDate(record.updatedAt) },
          ]}
        />
      </Panel>

      <Panel>
        <PanelHead title={direction === "contribution" ? "Add money" : "Take money out"} />
        <form onSubmit={move} noValidate className="flex flex-col gap-4">
          <div className="flex gap-2">
            <Action
              size="sm"
              tone={direction === "contribution" ? "ink" : "quiet"}
              onClick={() => setDirection("contribution")}
            >
              Contribute
            </Action>
            <Action
              size="sm"
              tone={direction === "withdrawal" ? "ink" : "quiet"}
              onClick={() => setDirection("withdrawal")}
            >
              Withdraw
            </Action>
          </div>
          <Field label="Amount" htmlFor={ids.amount}>
            <MoneyInput id={ids.amount} value={amount} onChange={setAmount} size="md" />
          </Field>
          <Field
            label="Transaction PIN"
            htmlFor={ids.pin}
            hint="The PIN you set in Security settings."
          >
            <DigitsInput id={ids.pin} value={pin} onChange={setPin} length={6} />
          </Field>
          {problem ? <ErrorState message={problem} /> : null}
          {notice ? (
            <p role="status" className="rounded-btn bg-mint px-4 py-3 text-sm text-credit">
              {notice}
            </p>
          ) : null}
          <Action type="submit" busy={busy} className="self-start">
            {direction === "contribution" ? "Move into goal" : "Move to account"}
          </Action>
        </form>
      </Panel>

      <Panel>
        <PanelHead title="Movements" />
        {movements.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate">No money has moved into this goal yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.id} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <span>
                  <span className="block font-medium">
                    {row.direction === "contribution" ? "Contribution" : "Withdrawal"}
                  </span>
                  <span className="block text-sm text-slate">{formatDate(row.createdAt)}</span>
                </span>
                <span className="tnum font-medium">
                  {row.direction === "contribution" ? "+" : "−"}
                  {money(row.amount_minor)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHead
          title="Goal details"
          action={
            <Action size="sm" tone="outline" onClick={() => {
              setName(record.name);
              setTarget((record.target_amount_minor / 100).toFixed(2));
              setEditing((v) => !v);
            }}>
              {editing ? "Close" : "Edit"}
            </Action>
          }
        />
        {editing ? (
          <form onSubmit={saveDetails} noValidate className="flex flex-col gap-4">
            <Field label="Name" htmlFor={ids.name}>
              <input
                id={ids.name}
                className="w-full rounded-btn border border-ink/15 bg-canvas/70 px-4 py-2.5"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Target" htmlFor={ids.target}>
              <MoneyInput id={ids.target} value={target} onChange={setTarget} size="md" />
            </Field>
            <Action type="submit" busy={busy} className="self-start">
              Save
            </Action>
          </form>
        ) : (
          <p className="text-sm text-slate">
            Editing a goal changes its name and target. It does not move money.
          </p>
        )}
        {record.status === "active" ? (
          <div className="mt-5 border-t border-line pt-5">
            <Action tone="danger" size="sm" onClick={() => void archive()} busy={busy}>
              Archive goal
            </Action>
            <p className="mt-2 text-sm text-slate">
              Archiving keeps the history and stops new contributions.
            </p>
          </div>
        ) : null}
      </Panel>
    </main>
  );
}

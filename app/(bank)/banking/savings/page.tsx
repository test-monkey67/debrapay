"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Plus } from "lucide-react";
import {
  Action,
  Bar,
  EmptyState,
  ErrorState,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  StatusPill,
  Textarea,
  TextInput,
} from "@/components/app/ui";
import { useSavingsGoals, refreshAll } from "@/lib/api/hooks";
import { createSavingsGoal } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/client";
import { money, parseAmount, formatDate } from "@/lib/bank/format";

/**
 * Savings goals, from `POST /v1/savings` and `GET /v1/savings`.
 *
 * A goal is a name, a target and an amount put aside. Money moves in and
 * out with a transaction PIN, because these calls move real balance.
 */
export default function SavingsPage() {
  const { data, error, isLoading } = useSavingsGoals();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const ids = { name: useId(), target: useId(), description: useId() };

  const goals = data?.data ?? [];

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    if (!name.trim()) return setProblem("Give the goal a name.");
    const cents = parseAmount(target);
    if (!cents) return setProblem("Enter a target amount, for example 500.00.");
    setBusy(true);
    try {
      await createSavingsGoal({
        body: {
          name: name.trim(),
          description: description.trim() || null,
          target_amount_minor: cents,
        },
      });
      setName("");
      setDescription("");
      setTarget("");
      setOpen(false);
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Savings" />

      <Panel>
        <PanelHead
          title="Your goals"
          action={
            <Action size="sm" tone="outline" onClick={() => setOpen((v) => !v)} icon={<Plus aria-hidden="true" className="size-4" data-icon="inline-start" />}>
              New goal
            </Action>
          }
        />
        {error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refreshAll()} />
        ) : isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : goals.length === 0 ? (
          <EmptyState
            word="Save"
            title="No goals yet"
            body="A goal puts money aside for something you have named, and keeps the running total where you can see it."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {goals.map((goal) => (
              <li key={goal.id}>
                <Link
                  href={`/banking/savings/${goal.id}`}
                  className="block rounded-btn border border-ink/10 p-4 transition-colors hover:border-ink/30 hover:bg-canvas/60"
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">{goal.name}</span>
                    <span className="tnum text-sm text-slate">
                      {money(goal.saved_amount_minor)} of {money(goal.target_amount_minor)}
                    </span>
                  </span>
                  <span className="mt-2 flex items-center gap-3">
                    <span className="flex-1">
                      <Bar value={goal.progressBasisPoints / 10_000} />
                    </span>
                    <span className="tnum text-sm text-slate">
                      {Math.round(goal.progressBasisPoints / 100)}%
                    </span>
                  </span>
                  <span className="mt-2 flex items-center gap-2 text-sm text-slate">
                    <StatusPill tone={goal.status === "active" ? "credit" : "neutral"}>
                      {goal.status === "active" ? "Active" : "Archived"}
                    </StatusPill>
                    Opened {formatDate(goal.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {open ? (
        <Panel>
          <PanelHead title="New goal" />
          <form onSubmit={create} noValidate className="flex flex-col gap-4">
            <Field label="Name" htmlFor={ids.name}>
              <TextInput
                id={ids.name}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Holiday"
              />
            </Field>
            <Field label="Target" htmlFor={ids.target}>
              <MoneyInput id={ids.target} value={target} onChange={setTarget} size="md" />
            </Field>
            <Field label="Note" htmlFor={ids.description} optional>
              <Textarea
                id={ids.description}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-20"
                placeholder="What this is for"
              />
            </Field>
            {problem ? <ErrorState message={problem} /> : null}
            <div className="flex gap-3">
              <Action type="submit" busy={busy}>
                Create goal
              </Action>
              <Action tone="quiet" onClick={() => setOpen(false)}>
                Cancel
              </Action>
            </div>
          </form>
        </Panel>
      ) : null}

      <Panel>
        <p className="text-sm text-slate">
          Pots are not available. A savings goal is the account feature that
          exists today; contributions and withdrawals use your transaction PIN.
        </p>
        <Link href="/banking/settings/security" className="mt-2 inline-block text-sm font-medium underline underline-offset-4">
          Set or change your PIN
        </Link>
      </Panel>
    </main>
  );
}

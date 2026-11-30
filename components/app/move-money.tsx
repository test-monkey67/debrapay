"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ArrowDown } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { CURRENCY_SYMBOL, money, parseAmount } from "@/lib/bank/format";
import { refreshAll, useAccounts, usePots } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import { Sheet } from "./overlay";
import { useToast } from "./toast";
import { Action, Field, MoneyInput, Select } from "./ui";

type End = { type: "account" | "pot"; id: string };
const key = (end: End) => `${end.type}:${end.id}`;
const parse = (value: string): End => {
  const [type, id] = value.split(":");
  return { type: type as End["type"], id };
};

/**
 * Moving money between your own accounts and pots. It is quick, it needs
 * no code (your own accounts are exempt from strong authentication), and
 * it is always about the screen it was opened from, so it is a sheet
 * rather than a page.
 */
export function MoveMoneySheet({
  open,
  onClose,
  from,
  to,
}: {
  open: boolean;
  onClose: () => void;
  from?: End;
  to?: End;
}) {
  const { data: accounts } = useAccounts();
  const { data: pots } = usePots();
  const toast = useToast();
  const t = useT();
  const amountId = useId();
  const fromId = useId();
  const toId = useId();
  const [src, setSrc] = useState<string>("");
  const [dst, setDst] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const places = useMemo(
    () => [
      ...(accounts?.data ?? [])
        .filter((a) => a.status === "active")
        .map((a) => ({
          value: key({ type: "account", id: a.id }),
          label: a.name,
          // What can move out without borrowing
          balance: Math.max(0, a.balance.available - (a.overdraft?.limit ?? 0)),
        })),
      ...(pots?.data ?? []).map((p) => ({
        value: key({ type: "pot", id: p.id }),
        label: t("move.potLabel", { name: p.name }),
        balance: p.balance,
      })),
    ],
    [accounts, pots, t],
  );

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setError(undefined);
    const firstAccount =
      places.find((p) => p.value.startsWith("account:"))?.value ?? "";
    setSrc(from ? key(from) : firstAccount);
    setDst(
      to
        ? key(to)
        : (places.find((p) => p.value !== (from ? key(from) : firstAccount))
            ?.value ?? ""),
    );
    // Only when opened; changes to the lists while open should not reset it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const source = places.find((p) => p.value === src);
  const cents = parseAmount(amount);

  async function submit() {
    if (!cents) return setError(t("move.enterAmount"));
    if (source && cents > source.balance)
      return setError(
        t("move.notEnough", {
          source: source.label,
          amount: money(source.balance),
        }),
      );
    setBusy(true);
    try {
      await api.post("/v1/transfers", {
        from: parse(src),
        to: parse(dst),
        amount: cents,
      });
      await refreshAll();
      const target = places.find((p) => p.value === dst)?.label;
      toast.success(
        t("move.done", { amount: money(cents) }),
        t("move.doneBody", { from: source?.label ?? "", to: target ?? "" }),
      );
      onClose();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (e.fields.amount ?? e.message)
          : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      dismissible={!busy}
      title={t("move.title")}
      footer={
        <Action
          busy={busy}
          onClick={submit}
          disabled={!src || !dst || src === dst}
          className="w-full"
        >
          {cents
            ? t("move.submit", { amount: money(cents) })
            : t("move.title")}
        </Action>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-2"
      >
        <Field
          label={t("move.from")}
          htmlFor={fromId}
          hint={
            source
              ? t("move.available", { amount: money(source.balance) })
              : undefined
          }
        >
          <Select
            id={fromId}
            value={src}
            onChange={(e) => setSrc(e.target.value)}
          >
            {places.map((p) => (
              <option key={p.value} value={p.value} disabled={p.value === dst}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>

        {/* Swaps the two ends, and turns over as it does so */}
        <div className="flex justify-center py-1">
          <button
            type="button"
            aria-label={t("move.swap")}
            onClick={() => {
              setSrc(dst);
              setDst(src);
            }}
            className="group tap inline-flex size-11 items-center justify-center rounded-full border border-ink/12 bg-lifted transition-[border-color] duration-200 hover:border-ink/35"
          >
            <ArrowDown
              aria-hidden="true"
              className="size-5 transition-transform duration-300 ease-out-strong group-active:rotate-180"
              strokeWidth={1.75}
            />
          </button>
        </div>

        <Field label={t("move.to")} htmlFor={toId}>
          <Select
            id={toId}
            value={dst}
            onChange={(e) => setDst(e.target.value)}
          >
            {places.map((p) => (
              <option key={p.value} value={p.value} disabled={p.value === src}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label={t("move.amount")}
          htmlFor={amountId}
          error={error}
          className="mt-4"
        >
          <MoneyInput
            id={amountId}
            value={amount}
            invalid={Boolean(error)}
            describedBy={error ? `${amountId}-error` : undefined}
            onChange={(v) => {
              setAmount(v);
              setError(undefined);
            }}
          />
        </Field>
        {source && source.balance > 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {[10, 50, 100].map((euros) => (
              <button
                key={euros}
                type="button"
                onClick={() => setAmount(String(euros))}
                className="rounded-pill border border-ink/12 px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-ink/35 hover:bg-canvas"
              >
                {CURRENCY_SYMBOL}
                {euros}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAmount((source.balance / 100).toFixed(2))}
              className="rounded-pill border border-ink/12 px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-ink/35 hover:bg-canvas"
            >
              {t("move.all")}
            </button>
          </div>
        ) : null}
      </form>
    </Sheet>
  );
}

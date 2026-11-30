"use client";

import { useEffect, useRef, useState } from "react";
import { Banknote, Camera, CircleCheck, Trash } from "lucide-react";
import { useToast } from "@/components/app/toast";
import {
  Action,
  ActionLink,
  DigitsInput,
  ErrorState,
  Field,
  MoneyInput,
  Panel,
  ScreenHeader,
  Select,
  Skeleton,
  TextInput,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { formatDate, money } from "@/lib/bank/format";
import { refreshAll, useAccounts } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import type { Cheque } from "@/lib/bank/types";

/**
 * Paying in a cheque by photographing it.
 *
 * The two things that get a cheque deposit rejected are a blurry photo and
 * a mis-keyed number, so both sides are shown back before the form can be
 * sent, and the number is entered with the cheque in hand rather than from
 * memory. Nothing here claims the money has arrived: it goes into a
 * clearing cycle and the screen says so.
 */
export default function ChequePage() {
  const toast = useToast();
  const t = useT();
  const { data: accountsData } = useAccounts();
  const accounts = (accountsData?.data ?? []).filter(
    (a) => a.status === "active",
  );

  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [payerName, setPayerName] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [front, setFront] = useState<string>();
  const [back, setBack] = useState<string>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [paidIn, setPaidIn] = useState<Cheque | null>(null);

  useEffect(() => {
    if (accountId) return;
    const everyday = accounts.find((a) => a.type === "current") ?? accounts[0];
    if (everyday) setAccountId(everyday.id);
  }, [accounts, accountId]);

  const account = accounts.find((a) => a.id === accountId);
  const cents = amount
    ? Math.round(Number(amount.replace(/[^\d.]/g, "")) * 100)
    : 0;
  const ready = Boolean(
    account &&
    cents > 0 &&
    payerName.trim() &&
    chequeNumber.length === 6 &&
    front &&
    back,
  );

  async function submit() {
    if (!account) return;
    setBusy(true);
    setError(undefined);
    setFields({});
    try {
      const cheque = await api.post<Cheque>("/v1/cheques", {
        accountId: account.id,
        amount: cents,
        payerName,
        chequeNumber,
        frontImage: front,
        backImage: back,
      });
      await refreshAll();
      setPaidIn(cheque);
      toast.success(
        t("bank.cheque.deposited"),
        t("bank.cheque.expectedBy", { date: formatDate(cheque.clearsBy) }),
      );
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) {
        setFields(e.fields);
        setError(Object.values(e.fields)[0]);
      } else {
        setError(errorMessage(e));
      }
      setBusy(false);
    }
  }

  if (paidIn) {
    return (
      <>
        <ScreenHeader
          label={t("bank.cheque.deposited")}
          back={{ href: "/banking/add-money", label: t("nav.addMoney") }}
        />
        <Panel>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <span
              aria-hidden="true"
              className="grid size-14 shrink-0 place-items-center rounded-full bg-mint"
            >
              <CircleCheck className="size-6 text-credit" strokeWidth={1.75} />
            </span>
            <div>
              <p className="tnum text-h3 font-medium">{money(paidIn.amount)}</p>
              <p className="text-sm text-slate">
                {t("bank.cheque.receipt", {
                  payer: paidIn.payerName,
                  number: paidIn.chequeNumber,
                  account: account?.name ?? t("bank.addmoney.yourAccount"),
                })}
              </p>
            </div>
          </div>

          <p className="tnum mt-8 border-t border-line pt-6 text-sm text-slate">
            {t("bank.cheque.expectedIn", {
              date: formatDate(paidIn.clearsBy),
            })}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Action
              onClick={() => {
                setPaidIn(null);
                setAmount("");
                setPayerName("");
                setChequeNumber("");
                setFront(undefined);
                setBack(undefined);
              }}
            >
              {t("bank.cheque.depositAnother")}
            </Action>
            <ActionLink href="/banking/add-money" tone="outline">
              {t("bank.cheque.done")}
            </ActionLink>
          </div>
        </Panel>
      </>
    );
  }

  return (
    <>
      <ScreenHeader
        label={t("bank.addmoney.depositCheque")}
        back={{ href: "/banking/add-money", label: t("nav.addMoney") }}
      />

      {error && !Object.keys(fields).length ? (
        <ErrorState message={error} />
      ) : null}

      <Panel>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ready && !busy) submit();
          }}
          className="flex flex-col gap-6"
        >
          <Field label={t("bank.cheque.into")} htmlFor="account" error={fields.accountId}>
            <Select
              id="account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              invalid={Boolean(fields.accountId)}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label={t("export.amount")} htmlFor="amount" error={fields.amount}>
            <MoneyInput
              id="amount"
              value={amount}
              invalid={Boolean(fields.amount)}
              onChange={(v) => {
                setAmount(v);
                setFields((f) => ({ ...f, amount: "" }));
              }}
            />
          </Field>

          <Field label={t("bank.cheque.whoWrote")} htmlFor="payer" error={fields.payerName}>
            <TextInput
              id="payer"
              value={payerName}
              invalid={Boolean(fields.payerName)}
              onChange={(e) => setPayerName(e.target.value)}
              autoComplete="off"
            />
          </Field>

          <Field
            label={t("bank.cheque.chequeNumber")}
            htmlFor="cheque-number"
            error={fields.chequeNumber}
            hint={t("bank.cheque.chequeNumberHint")}
          >
            <DigitsInput
              id="cheque-number"
              length={6}
              value={chequeNumber}
              onChange={setChequeNumber}
              invalid={Boolean(fields.chequeNumber)}
            />
          </Field>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-1 font-medium">{t("bank.cheque.photograph")}</legend>
            {fields.images ? (
              <p className="text-sm text-alert">{fields.images}</p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Photo
                label={t("bank.cheque.front")}
                value={front}
                onChange={setFront}
              />
              <Photo
                label={t("bank.cheque.back")}
                hint={t("bank.cheque.signed")}
                value={back}
                onChange={setBack}
              />
            </div>
          </fieldset>

          <div className="border-t border-line pt-6">
            <Action
              type="submit"
              busy={busy}
              disabled={!ready}
              icon={
                <Banknote
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
              }
            >
              {t("bank.cheque.deposit")}
            </Action>
          </div>
        </form>
      </Panel>
    </>
  );
}

/* ---- Photographs ------------------------------------------------------- */

function Photo({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value?: string;
  onChange: (next?: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const t = useT();
  const [reading, setReading] = useState(false);

  async function take(file: File) {
    setReading(true);
    try {
      onChange(await shrink(file));
    } finally {
      setReading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{label}</p>

      {value ? (
        <div className="relative overflow-hidden rounded-btn border border-line">
          {/* The photograph is the customer's own document, read back so
              they can see what we will see. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={t("bank.cheque.photoAlt", { label })}
            className="aspect-16/7 w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-linear-to-t from-ink/70 to-transparent p-2.5">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="rounded-pill bg-lifted/95 px-3 py-1.5 text-sm font-medium"
            >
              {t("bank.cheque.retake")}
            </button>
            <button
              type="button"
              onClick={() => onChange(undefined)}
              aria-label={t("bank.cheque.removePhoto", {
                label: label.toLowerCase(),
              })}
              className="grid size-9 place-items-center rounded-full bg-lifted/95"
            >
              <Trash aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ) : reading ? (
        <Skeleton className="aspect-16/7 w-full rounded-btn" />
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex aspect-16/7 w-full flex-col items-center justify-center gap-2 rounded-btn border-[1.5px] border-dashed border-ink/20 text-slate transition-colors duration-200 hover:border-ink/50 hover:text-ink"
        >
          <Camera aria-hidden="true" className="size-5" strokeWidth={1.5} />
          <span className="text-sm font-medium">{t("bank.cheque.takePhoto")}</span>
        </button>
      )}

      {hint ? <p className="text-sm text-slate">{hint}</p> : null}

      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) take(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/**
 * A cheque photograph taken on a phone is several megabytes. The API only
 * needs enough to read six digits and a signature, and the browser has to
 * hold the result, so it is drawn down to a sensible width before it is
 * sent. Failing to shrink it is not fatal: the original is used instead.
 */
async function shrink(file: File): Promise<string> {
  const original = await readAsDataUrl(file);
  try {
    const image = await loadImage(original);
    const max = 1200;
    const scale = Math.min(1, max / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return original;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } catch {
    return original;
  }
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("unreadable"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("unreadable"));
    image.src = src;
  });
}

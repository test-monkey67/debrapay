"use client";

import { useId, useState } from "react";
import {
  Action,
  CopyButton,
  EmptyState,
  ErrorState,
  Facts,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  Skeleton,
  StatusPill,
  TextInput,
} from "@/components/app/ui";
import { useCryptoDeposits, useCryptoMethods, refreshAll } from "@/lib/api/hooks";
import {
  cancelADepositBeforeSubmittingTheTransaction,
  createACryptoDepositRequest,
  optionallyUploadAPaymentScreenshot,
  submitATransactionHashForManualReview,
} from "@/lib/api/endpoints";
import { errorMessage, newIdempotencyKey } from "@/lib/api/client";
import { formatDate, money, parseAmount } from "@/lib/bank/format";

/**
 * Crypto deposits. A customer picks a method, asks for a EUR amount, sends
 * the crypto to the address shown, then gives the transaction hash for
 * manual review. Nothing is credited until an operator approves it.
 */
export default function CryptoPage() {
  const methods = useCryptoMethods();
  const deposits = useCryptoDeposits();
  const ids = { method: useId(), amount: useId(), hash: useId(), file: useId() };
  const [methodId, setMethodId] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [hash, setHash] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const options = methods.data?.items ?? [];
  const chosen = options.find((option) => option.id === methodId) ?? options[0];

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    setNotice(undefined);
    if (!chosen) return setProblem("No deposit method is available yet.");
    const cents = parseAmount(amount);
    if (!cents || cents <= 0) return setProblem("Enter an amount in euro.");
    setBusy("create");
    try {
      const deposit = await createACryptoDepositRequest({
        idempotencyKey: newIdempotencyKey(),
        body: { method_id: chosen.id, amount_minor: cents },
      });
      setNotice(
        `Send exactly ${deposit.expected_asset_amount} ${deposit.asset_symbol} to the address below, then give the transaction hash.`,
      );
      setAmount("");
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  const rows = deposits.data?.items ?? [];

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Crypto deposits" />

      <Panel>
        <PanelHead title="Deposit methods" />
        {methods.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : options.length === 0 ? (
          <p className="text-sm text-slate">
            No deposit method is enabled right now. A method has to be configured by
            an administrator before a deposit can be made.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {options.map((option) => (
              <li key={option.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <span>
                  <span className="block font-medium">
                    {option.name} · {option.asset_symbol}
                  </span>
                  <span className="tnum block text-sm break-all text-slate">{option.deposit_address}</span>
                  <span className="block text-sm text-slate">
                    Network {option.network} · rate {option.rate_numerator}/{option.rate_denominator}
                  </span>
                </span>
                <CopyButton value={option.deposit_address} label="deposit address" />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHead title="New deposit" />
        <form onSubmit={create} noValidate className="flex flex-col gap-4">
          <Field label="Method" htmlFor={ids.method}>
            <Select id={ids.method} value={chosen?.id ?? ""} onChange={(e) => setMethodId(e.target.value)}>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name} ({option.asset_symbol} on {option.network})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Amount to credit (EUR)" htmlFor={ids.amount}>
            <MoneyInput id={ids.amount} value={amount} onChange={setAmount} size="md" />
          </Field>
          {problem ? <ErrorState message={problem} /> : null}
          {notice ? (
            <p role="status" className="rounded-btn bg-mint px-4 py-3 text-sm text-credit">
              {notice}
            </p>
          ) : null}
          <Action type="submit" busy={busy === "create"} className="self-start" disabled={!chosen}>
            Create deposit request
          </Action>
        </form>
      </Panel>

      <Panel>
        <PanelHead title="Your deposits" />
        {deposits.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : rows.length === 0 ? (
          <EmptyState
            word="Zero"
            title="No deposits yet"
            body="A deposit appears here as soon as you ask for one."
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {rows.map((deposit) => (
              <li key={deposit.id} className="rounded-btn border border-ink/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {money(deposit.requested_amount_minor)} · {deposit.asset_symbol} on {deposit.network}
                  </span>
                  <StatusPill tone={tone(deposit.status)}>{label(deposit.status)}</StatusPill>
                </div>
                <Facts
                  className="mt-3"
                  items={[
                    { label: "Method", value: deposit.method_name },
                    {
                      label: "Address",
                      value: (
                        <span className="inline-flex items-center gap-2 break-all">
                          {deposit.deposit_address}
                          <CopyButton value={deposit.deposit_address} label="deposit address" />
                        </span>
                      ),
                    },
                    {
                      label: "Send exactly",
                      value: `${deposit.expected_asset_amount} ${deposit.asset_symbol}`,
                    },
                    { label: "Created", value: formatDate(deposit.created_at) },
                    {
                      label: "Transaction hash",
                      value: deposit.submitted_transaction_hash ?? "Not given yet",
                    },
                  ]}
                />
                {deposit.status === "awaiting_payment" ? (
                  <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
                    <Field label="Transaction hash" htmlFor={ids.hash}>
                      <TextInput
                        id={ids.hash}
                        value={hash}
                        onChange={(e) => setHash(e.target.value)}
                        placeholder="Paste the hash from your wallet"
                      />
                    </Field>
                    <Field label="Payment screenshot" htmlFor={ids.file} optional hint="Optional, up to 5 MB.">
                      <input
                        id={ids.file}
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="w-full text-sm text-slate file:mr-3 file:rounded-pill file:border-0 file:bg-ink file:px-4 file:py-2 file:text-canvas"
                      />
                    </Field>
                    <div className="flex flex-wrap gap-3">
                      <Action
                        size="sm"
                        busy={busy === `submit-${deposit.id}`}
                        onClick={() => {
                          setBusy(`submit-${deposit.id}`);
                          setProblem(undefined);
                          submitATransactionHashForManualReview({
                            deposit_id: deposit.id,
                            body: { transaction_hash: hash.trim() },
                          })
                            .then(async () => {
                              if (file) {
                                const data = new FormData();
                                data.append("file", file);
                                await optionallyUploadAPaymentScreenshot({ deposit_id: deposit.id, form: data });
                              }
                              setHash("");
                              setFile(null);
                              setNotice("Your hash is with the review team.");
                              await refreshAll();
                            })
                            .catch((cause) => setProblem(errorMessage(cause)))
                            .finally(() => setBusy(undefined));
                        }}
                      >
                        Submit for review
                      </Action>
                      <Action
                        size="sm"
                        tone="quiet"
                        busy={busy === `cancel-${deposit.id}`}
                        onClick={() => {
                          setBusy(`cancel-${deposit.id}`);
                          setProblem(undefined);
                          cancelADepositBeforeSubmittingTheTransaction({ deposit_id: deposit.id })
                            .then(async () => {
                              setNotice("The deposit request is cancelled.");
                              await refreshAll();
                            })
                            .catch((cause) => setProblem(errorMessage(cause)))
                            .finally(() => setBusy(undefined));
                        }}
                      >
                        Cancel
                      </Action>
                    </div>
                  </div>
                ) : null}
                {deposit.expected_asset_amount ? (
                  <p className="mt-3 text-sm text-slate">
                    Expected: {deposit.expected_asset_amount} {deposit.asset_symbol}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </main>
  );
}

function label(status: string) {
  return status
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function tone(status: string) {
  if (status === "approved") return "credit" as const;
  if (status === "rejected") return "alert" as const;
  if (status === "pending_review") return "info" as const;
  if (status === "cancelled") return "neutral" as const;
  return "caution" as const;
}

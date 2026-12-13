"use client";

import { useId, useState } from "react";
import {
  Action,
  DigitsInput,
  ErrorState,
  Facts,
  Field,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  TextInput,
} from "@/components/app/ui";
import { transferMoney } from "@/lib/api/endpoints";
import { errorMessage, newIdempotencyKey } from "@/lib/api/client";
import { refreshAll, useAccounts } from "@/lib/api/hooks";
import { money, parseAmount } from "@/lib/bank/format";
import type * as S from "@/lib/api/schema";

/**
 * Send money to another Debrapay account, from `POST /transfers`.
 *
 * The request needs three things: a ten-digit account number, an amount,
 * and the four-digit transaction PIN. The idempotency key makes a retry
 * safe: the same key cannot send the same money twice.
 */
export default function SendPage() {
  const ids = { account: useId(), amount: useId(), pin: useId(), currency: useId() };
  const accounts = useAccounts();
  const [destination, setDestination] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [currency, setCurrency] = useState<"EUR" | "USD">("EUR");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<S.TransferResponse>();

  const account = accounts.data?.data?.[0];

  async function send(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    setFields({});
    if (!/^\d{10}$/.test(destination)) {
      setFields({ destination_account_number: "Enter the 10-digit account number." });
      return;
    }
    const cents = parseAmount(amount);
    if (!cents || cents <= 0) {
      setFields({ amount: "Enter an amount, for example 25.00." });
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setFields({ pin: "The transaction PIN is four digits." });
      return;
    }
    setBusy(true);
    try {
      const result = await transferMoney({
        idempotencyKey: newIdempotencyKey(),
        body: {
          destination_account_number: destination,
          amount_minor: cents,
          pin,
          currency,
        },
      });
      setReceipt(result);
      setAmount("");
      setPin("");
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
      setFields(
        (cause as { fields?: Record<string, string> })?.fields ?? {},
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Send money" />

      <Panel>
        <PanelHead
          title="Pay another account"
          action={
            account ? (
              <span className="tnum text-sm text-slate">Balance {money(account.balance_minor)}</span>
            ) : null
          }
        />
        <form onSubmit={send} noValidate className="flex flex-col gap-5">
          <Field
            label="Account number"
            htmlFor={ids.account}
            error={fields.destination_account_number}
            hint="The 10 digits of the account you are paying."
          >
            <TextInput
              id={ids.account}
              inputMode="numeric"
              value={destination}
              onChange={(e) => setDestination(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="1665399757"
              className="tnum tracking-[0.08em]"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount" htmlFor={ids.amount} error={fields.amount}>
              <MoneyInput id={ids.amount} value={amount} onChange={setAmount} size="md" />
            </Field>
            <Field label="Currency" htmlFor={ids.currency}>
              <Select
                id={ids.currency}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as "EUR" | "USD")}
              >
                <option value="EUR">Euro (EUR)</option>
                <option value="USD">US dollar (USD)</option>
              </Select>
            </Field>
          </div>
          <Field
            label="Transaction PIN"
            htmlFor={ids.pin}
            error={fields.pin}
            hint="Four digits. Set or change it in Security settings."
          >
            <DigitsInput id={ids.pin} value={pin} onChange={setPin} length={4} placeholder="••••" />
          </Field>
          {problem ? <ErrorState message={problem} /> : null}
          <Action type="submit" busy={busy} className="self-start">
            Send payment
          </Action>
        </form>
      </Panel>

      {receipt ? (
        <Panel>
          <PanelHead title="Payment sent" />
          <Facts
            items={[
              { label: "From", value: receipt.sender_account_number },
              { label: "To", value: receipt.receiver_account_number },
              { label: "Amount", value: `${money(receipt.amount_minor)} ${receipt.currency}` },
              { label: "Reference", value: receipt.id },
            ]}
          />
          <p className="mt-4 text-sm text-slate">
            The payment is in both ledgers now. It also appears in your transactions.
          </p>
        </Panel>
      ) : null}

      <Panel>
        <p className="text-sm text-slate">
          Scheduled payments and payee address books are not part of this API
          yet. Each payment is sent straight away to an account number.
        </p>
      </Panel>
    </main>
  );
}

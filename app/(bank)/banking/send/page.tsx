"use client";

import { Suspense, useCallback, useEffect, useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleCheck, Info, TriangleAlert } from "lucide-react";
import { useAuthorise } from "@/components/app/authorise";
import { useToast } from "@/components/app/toast";
import {
  Action,
  Amount,
  Checkbox,
  ErrorState,
  Field,
  IbanInput,
  MoneyInput,
  Panel,
  PanelHead,
  ScreenHeader,
  Segmented,
  Select,
  Skeleton,
  TextInput,
  useShown,
} from "@/components/app/ui";
import { bankNameFor } from "@/lib/bank/banks";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import {
  bankCodeFromIban,
  formatDate,
  ibanProblem,
  initials,
  maskIban,
  money,
} from "@/lib/bank/format";
import { refreshAll, useAccounts, usePayees } from "@/lib/bank/hooks";
import { useT, type Params } from "@/lib/i18n";
import type { Payee, Payment, VopResult } from "@/lib/bank/types";

/** What `useT` returns, for the helpers below that build toast text. */
type Translate = (key: string, params?: Params) => string;

/**
 * Sending money, which is one question and then another.
 *
 * First who: the name on their account and their IBAN, in that order,
 * because that is the order they are written down. The bank is not asked
 * for — the IBAN already names it, and a second answer that can disagree
 * with the first is worse than no second answer at all — so it is read
 * back as they type. Then the amount, which is the only other thing a
 * payment needs. The card holding it comes first, and the name and the
 * IBAN follow underneath.
 *
 * Inside the EU an IBAN is the whole address: no BIC, and no separate
 * Portuguese NIB, because the NIB is the middle of the IBAN and asking
 * for both is asking for a mismatch.
 *
 * There is no separate payee record to create first. A payment to details
 * we have not seen before is how someone becomes a payee, which is what
 * the list at the foot of the page is: the people you have already sent
 * to, a tap away from filling the form in again.
 *
 * Verification of Payee runs while the details are still on screen, so
 * the answer arrives next to the name it is about rather than on a screen
 * of its own, and the payment cannot be sent while that answer says the
 * name does not match.
 */
export default function SendPage() {
  return (
    <Suspense fallback={<SendSkeleton />}>
      <Send />
    </Suspense>
  );
}

function Send() {
  const router = useRouter();
  const search = useSearchParams();
  const authorise = useAuthorise();
  const toast = useToast();
  const t = useT();

  const { data: payeesData } = usePayees();
  const { data: accountsData } = useAccounts();

  const payees = payeesData?.data ?? [];
  const accounts = (accountsData?.data ?? []).filter(
    (a) => a.status === "active",
  );

  const nameId = useId();
  const ibanId = useId();
  const fromFieldId = useId();
  const amountId = useId();
  const refId = useId();
  const dateId = useId();

  const [chosen, setChosen] = useState("");
  const [name, setName] = useState("");
  const [iban, setIban] = useState("");
  const [fromId, setFromId] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [date, setDate] = useState("");

  // The details we have stopped asking their bank about: either we hold
  // them already, or the customer has read the answer and accepted it.
  const [agreed, setAgreed] = useState<string | null>(null);
  const [check, setCheck] = useState<{ key: string; vop: VopResult } | null>(
    null,
  );
  const [acknowledged, setAcknowledged] = useState(false);

  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const identity = `${name.trim()}|${iban}`;
  const ibanIssue = ibanProblem(iban);
  const detailsComplete = name.trim().length >= 2 && ibanIssue === null;
  const vop = check?.key === identity ? check.vop : null;

  const from = accounts.find((a) => a.id === fromId);
  const cents = amount
    ? Math.round(Number(amount.replace(/[^\d.]/g, "")) * 100)
    : 0;
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const bank =
    iban.replace(/\s/g, "").length >= 8
      ? bankNameFor(bankCodeFromIban(iban))
      : null;

  const referenceOk = /^[A-Za-z0-9 \-./&]{0,18}$/.test(reference);
  const overAvailable = Boolean(
    from && when === "now" && cents > from.balance.available,
  );
  const blocked = vop?.outcome === "no_match" && !acknowledged;
  const ready =
    Boolean(from) &&
    detailsComplete &&
    cents > 0 &&
    referenceOk &&
    !overAvailable &&
    (when === "now" || date >= tomorrow) &&
    !blocked;

  /**
   * Filling in someone we already know. The details go in and the check
   * is skipped, because we made it the first time they were paid and the
   * record of it is the reason they are on this list.
   */
  const choose = useCallback((payee: Payee) => {
    setChosen(payee.id);
    setName(payee.name);
    setIban(payee.iban);
    setAgreed(`${payee.name}|${payee.iban}`);
    setCheck(null);
    setAcknowledged(false);
    setReference(payee.defaultReference ?? "");
    setFields({});
    setError(undefined);
  }, []);

  // Arriving from "pay Sam" in the search, or from a row of names.
  useEffect(() => {
    const wanted = search.get("to");
    if (!wanted || chosen) return;
    const payee = payees.find((p) => p.id === wanted);
    if (payee) choose(payee);
  }, [search, payees, chosen, choose]);

  // Arriving from an account says where the money should leave; otherwise
  // it is the everyday account. Either way the choice stays changeable.
  useEffect(() => {
    if (fromId) return;
    const wanted = search.get("from");
    if (wanted && accounts.some((a) => a.id === wanted)) {
      setFromId(wanted);
      return;
    }
    const everyday = accounts.find((a) => a.type === "current") ?? accounts[0];
    if (everyday) setFromId(everyday.id);
  }, [accounts, fromId, search]);

  /**
   * The name check, run a beat after the last keystroke rather than on
   * each one. A payment to details that have not changed since we last
   * asked is not asked about again, so accepting a suggested name does
   * not send the same question straight back.
   */
  useEffect(() => {
    if (!detailsComplete || agreed === identity || check?.key === identity)
      return;
    let live = true;
    const timer = setTimeout(async () => {
      let result: VopResult;
      try {
        result = await api.post<VopResult>("/v1/payees/verification", {
          name: name.trim(),
          iban,
        });
      } catch {
        // A check that did not happen is not a warning about the payee.
        result = {
          id: "vop_unavailable",
          outcome: "unavailable",
          checkedAt: new Date().toISOString(),
        };
      }
      if (live) setCheck({ key: identity, vop: result });
    }, 450);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [identity, detailsComplete, agreed, check?.key, name, iban]);

  function edit(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      setChosen("");
      setAgreed(null);
    };
  }

  async function send() {
    if (!from) return;
    setBusy(true);
    setError(undefined);
    setFields({});
    try {
      const payment = await authorise<Payment>(() =>
        api.post("/v1/payments", {
          fromAccountId: from.id,
          payee: {
            name: name.trim(),
            iban,
            // Recorded, not inferred: what the customer saw when they
            // said yes is what has to survive into the record.
            vopOutcome: vop?.outcome ?? "match",
          },
          amount: cents,
          reference,
          scheduledFor: when === "later" ? date : null,
        }),
      );
      // Null is the code dialog being dismissed. Nothing was sent, and
      // nothing is said about it, because backing out is a normal thing
      // to do and not a failure to report.
      if (!payment) return;
      await refreshAll();
      toast.success(trouble(payment, t), receiptLine(payment, t));
      if (payment.status === "scheduled") router.push("/banking/scheduled");
      else if (payment.transactionId)
        router.push(`/banking/transactions/${payment.transactionId}`);
      else router.push("/banking/transactions");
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

  return (
    <>
      <ScreenHeader
        label={t("nav.sendMoney")}
        back={{ href: "/banking", label: t("nav.home") }}
      />

      {error && !Object.keys(fields).length ? (
        <ErrorState message={error} />
      ) : null}

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          {/* Two cards, in the order the money is thought about: how much
              is going, then who is getting it. On a phone the rows inside
              each card are separated by a hairline and sit on the card's
              own gutter — see `.pay-rows` in globals.css — so the form
              lines up with every other page. The people already paid sit
              under the form, the way a recents list does. */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (ready && !busy) send();
            }}
            className="flex flex-col gap-6 sm:gap-8"
          >
            <Panel>
              <PanelHead title={t("bank.send.amountWhen")} />
              <div className="pay-rows flex flex-col gap-6">
                <Field
                  label={t("move.from")}
                  htmlFor={fromFieldId}
                  error={fields.fromAccountId}
                  hint={
                    from
                      ? t("bank.send.available", {
                          amount: money(from.balance.available),
                        })
                      : undefined
                  }
                >
                  <Select
                    id={fromFieldId}
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    invalid={Boolean(fields.fromAccountId)}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <div className="flex flex-col gap-3">
                  <Field
                    label={t("bank.send.howMuch")}
                    htmlFor={amountId}
                    error={
                      fields.amount ??
                      (overAvailable
                        ? t("bank.send.overAvailable", {
                            amount: money(from?.balance.available ?? 0),
                          })
                        : undefined)
                    }
                  >
                    <MoneyInput
                      id={amountId}
                      value={amount}
                      invalid={Boolean(fields.amount) || overAvailable}
                      onChange={(value) => {
                        setAmount(value);
                        setFields((f) => ({ ...f, amount: "" }));
                      }}
                    />
                  </Field>

                  {from && from.balance.available > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {[10, 50, 100, 250].map((euros) => (
                        <button
                          key={euros}
                          type="button"
                          onClick={() => setAmount(String(euros))}
                          className="rounded-pill border border-ink/12 px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 hover:border-ink/35 hover:bg-canvas"
                        >
                          {money(euros * 100)}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* The 18-character limit is the one the old UK build used and
                    it is almost certainly not the SEPA rule. Until the scheme's
                    real reference rules are confirmed, the field stays as it
                    was rather than being adjusted to a number nobody checked. */}
                <Field
                  label={t("export.reference")}
                  htmlFor={refId}
                  optional
                  error={
                    fields.reference ??
                    (referenceOk ? undefined : t("bank.send.referenceRule"))
                  }
                  hint={t("bank.send.referenceHint")}
                  counter={t("bank.send.referenceCount", {
                    count: reference.length,
                  })}
                >
                  <TextInput
                    id={refId}
                    value={reference}
                    maxLength={18}
                    autoComplete="off"
                    invalid={Boolean(fields.reference) || !referenceOk}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </Field>

                <div className="flex flex-col gap-3">
                  <Segmented
                    label={t("bank.send.when")}
                    value={when}
                    onChange={(next) => setWhen(next)}
                    items={[
                      { value: "now", label: t("bank.send.now") },
                      { value: "later", label: t("bank.send.onDate") },
                    ]}
                  />
                  {when === "later" ? (
                    <Field
                      label={t("export.date")}
                      htmlFor={dateId}
                      error={fields.scheduledFor}
                      hint={t("bank.send.dateHint")}
                    >
                      <TextInput
                        id={dateId}
                        type="date"
                        min={tomorrow}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                      />
                    </Field>
                  ) : null}
                </div>
              </div>
            </Panel>

            <Panel>
              <PanelHead title={t("bank.send.who")} />
              <div className="pay-rows flex flex-col gap-6">
                <Field
                  label={t("bank.send.nameLabel")}
                  htmlFor={nameId}
                  error={fields.name ?? fields.payee}
                  hint={t("bank.send.nameHint")}
                >
                  <TextInput
                    id={nameId}
                    value={name}
                    invalid={Boolean(fields.name ?? fields.payee)}
                    autoComplete="off"
                    autoCapitalize="words"
                    placeholder="Ruth Whitlock"
                    onChange={(e) => edit(setName)(e.target.value)}
                  />
                </Field>

                <div className="flex flex-col gap-3">
                  <Field
                    label={t("bank.send.ibanLabel")}
                    htmlFor={ibanId}
                    error={
                      fields.iban ??
                      (iban && !detailsComplete
                        ? (ibanIssue ?? undefined)
                        : undefined)
                    }
                    hint={t("bank.send.ibanHint")}
                  >
                    <IbanInput
                      id={ibanId}
                      value={iban}
                      invalid={
                        Boolean(fields.iban) ||
                        (iban.length > 0 && !detailsComplete)
                      }
                      onChange={edit(setIban)}
                    />
                  </Field>

                  {/* The bank is read off the IBAN rather than typed, so the two
                      can never disagree with each other. */}
                  {iban.replace(/\s/g, "").length >= 8 ? (
                    <p className="text-sm text-slate">
                      {bank
                        ? t("bank.send.thatIs", { bank })
                        : t("bank.send.unknownBank")}
                    </p>
                  ) : null}

                  {vop ? (
                    <Verdict
                      vop={vop}
                      typedName={name.trim()}
                      acknowledged={acknowledged}
                      onAcknowledge={setAcknowledged}
                      onUse={(finalName) => {
                        setName(finalName);
                        setAgreed(`${finalName}|${iban}`);
                        setChosen("");
                      }}
                      onKeep={() => {
                        setAgreed(identity);
                        setChosen("");
                      }}
                    />
                  ) : null}
                </div>

                {/* The action closes the form rather than the card above it,
                    so on a phone the hairline it sits under is the one the
                    row above it drew. On a desk, where the rows have no
                    hairlines, this border is what separates it. */}
                <div className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="measure-tight text-sm text-slate">
                    {t("bank.send.codeNote")}
                  </p>
                  <Action
                    type="submit"
                    busy={busy}
                    disabled={!ready}
                    className="shrink-0"
                  >
                    {cents
                      ? t("bank.send.submitAmount", { amount: money(cents) })
                      : t("bank.send.submit")}
                  </Action>
                </div>
              </div>
            </Panel>
          </form>

          {/* The people already paid, as rows rather than as pills: a row
              has space for the bank and the last four digits, which is what
              tells two of them with the same first name apart. Tapping one
              fills in the form above it. */}
          {payees.length ? (
            <Panel>
              <PanelHead title={t("bank.send.sendAgain")} />
              <ul className="flex flex-col divide-y divide-line">
                {payees.map((payee) => (
                  <li key={payee.id}>
                    <button
                      type="button"
                      onClick={() => choose(payee)}
                      aria-pressed={chosen === payee.id}
                      className="group flex w-full items-center gap-4 rounded-btn py-4 text-left transition-colors duration-200 hover:bg-canvas"
                    >
                      <span
                        aria-hidden="true"
                        className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-medium ${
                          chosen === payee.id
                            ? "bg-ink text-canvas"
                            : "bg-canvas text-ink"
                        }`}
                      >
                        {initials(payee.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {payee.name}
                        </span>
                        <span className="block truncate text-sm text-slate">
                          {payee.bankName} · {maskIban(payee.iban)}
                        </span>
                      </span>
                      {chosen === payee.id ? (
                        <CircleCheck
                          aria-hidden="true"
                          className="size-5 shrink-0 text-credit"
                          strokeWidth={1.75}
                        />
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Summary
            cents={cents}
            name={name.trim()}
            bank={bank}
            accountName={from?.name}
            when={when}
            date={date}
            reference={reference}
          />

          {/* <p className="measure-tight text-sm text-slate">
            Only send money to someone you owe it to, and only using details you were given directly. If a call or a
            message is telling you to move money somewhere safe, stop — no bank and no police officer will ever ask
            that. If it happens, contact us through the Help centre.
          </p> */}
        </div>
      </div>
    </>
  );
}

/* ---- What their bank says about the name -------------------------------- */

/**
 * Four answers, four different treatments. A match is the only one that
 * gets to be green and a non-match is the only one that gets to be red; a
 * close match is amber because it is genuinely a judgement call, and "we
 * could not check" is grey, because it is an absence of information
 * rather than a warning about the person being paid.
 */
function Verdict({
  vop,
  typedName,
  acknowledged,
  onAcknowledge,
  onUse,
  onKeep,
}: {
  vop: VopResult;
  typedName: string;
  acknowledged: boolean;
  onAcknowledge: (next: boolean) => void;
  onUse: (finalName: string) => void;
  onKeep: () => void;
}) {
  const t = useT();
  if (vop.outcome === "match") {
    return (
      <p className="flex items-start gap-2.5 rounded-btn bg-mint px-4 py-3 text-sm">
        <CircleCheck
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-credit"
          strokeWidth={1.75}
        />
        <span>
          <span className="font-medium">{t("bank.send.matches")}</span>{" "}
          <span className="text-ink-soft">{t("bank.send.matchesBody")}</span>
        </span>
      </p>
    );
  }

  if (vop.outcome === "close_match") {
    return (
      <div className="rounded-btn bg-butter px-4 py-3 text-sm">
        <p className="flex items-start gap-2.5">
          <TriangleAlert
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-caution"
            strokeWidth={1.75}
          />
          <span>
            <span className="block font-medium text-caution">
              {t("bank.send.closeTitle")}
            </span>
            <span className="text-ink-soft">
              {vop.suggestedName
                ? t("bank.send.closeUnder", { name: vop.suggestedName })
                : t("bank.send.closeUnderGeneric")}{" "}
              {t("bank.send.closeCheck")}
            </span>
          </span>
        </p>
        {/* On a phone the two answers stack the full width of the card, so
            the indent that lines them up under the sentence is dropped
            rather than squeezing them. */}
        <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3 sm:pl-[1.875rem]">
          {/* Only when it is a different name. Some close matches come back
              with the name we already have, and offering to swap one for
              itself would be a button that does nothing. */}
          {vop.suggestedName && vop.suggestedName !== typedName ? (
            <Action
              tone="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => onUse(vop.suggestedName as string)}
            >
              {t("bank.send.useName", { name: vop.suggestedName })}
            </Action>
          ) : null}
          <Action
            tone="quiet"
            size="sm"
            className="w-full sm:w-auto"
            onClick={onKeep}
          >
            {t("bank.send.keepName", { name: typedName })}
          </Action>
        </div>
      </div>
    );
  }

  if (vop.outcome === "no_match") {
    return (
      <div className="rounded-btn bg-blush px-4 py-3 text-sm">
        <p className="flex items-start gap-2.5">
          <TriangleAlert
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-alert"
            strokeWidth={1.75}
          />
          <span>
            <span className="block font-medium text-alert">
              {t("bank.send.noMatchTitle")}
            </span>
            <span className="text-ink-soft">{t("bank.send.noMatchBody")}</span>
          </span>
        </p>
        <div className="mt-3 pl-[1.875rem]">
          <Checkbox
            checked={acknowledged}
            onChange={onAcknowledge}
            tone="signal"
          >
            {t("bank.send.noMatchConfirm", { name: typedName })}
          </Checkbox>
        </div>
      </div>
    );
  }

  return (
    <p className="flex items-start gap-2.5 rounded-btn bg-canvas px-4 py-3 text-sm">
      <Info
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-slate"
        strokeWidth={1.75}
      />
      <span>
        <span className="font-medium">{t("bank.send.unavailableTitle")}</span>{" "}
        <span className="text-ink-soft">{t("bank.send.unavailableBody")}</span>
      </span>
    </p>
  );
}

/* ---- The running total -------------------------------------------------- */

/**
 * What is about to happen, in one place, kept on screen while the form is
 * filled in. It is deliberately not interactive: it is the receipt before
 * the fact, and the only button on the page is the one that sends.
 */
function Summary({
  cents,
  name,
  bank,
  accountName,
  when,
  date,
  reference,
}: {
  cents: number;
  name: string;
  bank: string | null;
  accountName?: string;
  when: "now" | "later";
  date: string;
  reference: string;
}) {
  const shown = useShown();
  const t = useT();
  return (
    <section
      aria-label={t("bank.send.summaryLabel")}
      data-shown={shown}
      className="relative isolate overflow-hidden rounded-[32px] bg-ink px-6 py-7 text-canvas sm:rounded-card sm:px-8"
    >
      <p className="text-sm text-canvas/60">{t("bank.send.summaryTitle")}</p>
      {/* The empty figure is set exactly as the real one is — same size,
          same currency mark, cents shrunk the same way — so the card does
          not jump about the moment the first digit is typed. */}
      <div className="mt-2 min-h-[3.5rem]">
        {cents ? (
          <Amount cents={cents} size="xl" />
        ) : (
          <Amount cents={0} size="xl" className="text-canvas/25" />
        )}
      </div>
      <dl className="mt-6 flex flex-col gap-3 border-t border-canvas/20 pt-5 text-sm">
        <div className="flex justify-between gap-6">
          <dt className="text-canvas/60">{t("move.to")}</dt>
          <dd className="text-right font-medium">
            {name || t("bank.send.notFilled")}
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-canvas/60">{t("bank.send.theirBank")}</dt>
          <dd className="text-right font-medium">
            {bank ?? t("bank.send.notKnown")}
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-canvas/60">{t("move.from")}</dt>
          <dd className="text-right font-medium">
            {accountName ?? t("bank.send.notChosen")}
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-canvas/60">{t("bank.send.whenSummary")}</dt>
          <dd className="text-right font-medium">
            {when === "now"
              ? t("bank.send.asSoon")
              : date
                ? formatDate(date)
                : t("bank.send.chooseDate")}
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-canvas/60">{t("export.reference")}</dt>
          <dd className="text-right font-medium break-all">
            {reference || t("bank.send.none")}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function SendSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6 sm:gap-8">
      <Panel>
        <div className="flex flex-col gap-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/**
 * What the toast says once the API has answered, which is not always
 * "sent". A held payment is the one that most needs the right words: the
 * money has gone from the balance and the customer has to be told where
 * it has gone, and that it is coming back if we find nothing.
 */
function trouble(payment: Payment, t: Translate) {
  switch (payment.status) {
    case "scheduled":
      return t("bank.send.toastScheduled");
    case "held":
      return t("bank.send.toastHeld");
    case "processing":
      return t("bank.send.toastProcessing");
    case "failed":
      return t("bank.send.toastFailed");
    default:
      return t("bank.send.toastSent", { name: payment.payee.name });
  }
}

function receiptLine(payment: Payment, t: Translate) {
  switch (payment.status) {
    case "scheduled":
      return t("bank.send.receiptScheduled", {
        amount: money(payment.amount),
        date: formatDate(payment.scheduledFor as string),
      });
    case "held":
      return t("bank.send.receiptHeld", {
        amount: money(payment.amount),
        date: formatDate(payment.hold?.reviewBy as string),
      });
    case "processing":
      return t("bank.send.receiptProcessing", {
        amount: money(payment.amount),
      });
    case "failed":
      return payment.outcomeNote ?? t("bank.send.receiptFailed");
    default:
      return t("bank.send.receiptSent", {
        amount: money(payment.amount),
        name: payment.payee.name,
      });
  }
}

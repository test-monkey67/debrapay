"use client";

import { useRef, useState, type CSSProperties } from "react";
import {
  Bitcoin,
  CheckCircle2,
  CircleAlert,
  FileUp,
  Plus,
} from "lucide-react";
import { Sheet, useConfirm } from "@/components/app/overlay";
import { useToast } from "@/components/app/toast";
import {
  Action,
  CopyButton,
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
import { ApiError, api, errorMessage, newIdempotencyKey } from "@/lib/bank/client";
import { formatDate, formatTime, parseAmount } from "@/lib/bank/format";
import { refreshAll, useCryptoDeposits, useCryptoMethods } from "@/lib/bank/hooks";
import {
  cryptoStatusLabel,
  cryptoTone,
  minor,
  type CryptoDeposit,
  type CryptoMethod,
} from "@/lib/bank/trust";
import { useT } from "@/lib/i18n";

/**
 * Paying in with crypto, as a request rather than a deposit.
 *
 * This is a manual-review workflow and the screen says so: sending coins
 * to the address starts a request, and the money is credited when somebody
 * at the bank has matched the transaction. Nothing here claims a payment
 * has been verified, because the client cannot verify one, and a screen
 * that said it had would be lying about someone's money.
 *
 * shortcut: the handoff gives these routes but not their bodies, so the
 * request keys (`method_id`, `amount_minor`, `currency`, `transaction_hash`,
 * `proof`) are the obvious names for what it describes. Confirm them with
 * the backend owner before this is relied on.
 */
export default function CryptoPage() {
  const t = useT();
  const methods = useCryptoMethods();
  const deposits = useCryptoDeposits();
  const [creating, setCreating] = useState(false);
  const [opened, setOpened] = useState<CryptoDeposit | null>(null);

  const enabled = methods.items.filter((m) => m.enabled !== false);
  const rows = deposits.items;

  return (
    <>
      <ScreenHeader
        label={t("bank.crypto.label")}
        back={{ href: "/banking/add-money", label: t("nav.addMoney") }}
        actions={
          enabled.length ? (
            <Action
              icon={
                <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
              }
              onClick={() => setCreating(true)}
            >
              {t("bank.crypto.newDeposit")}
            </Action>
          ) : null
        }
      />

      <p
        role="note"
        className="flex items-start gap-3 rounded-btn bg-butter/70 px-4 py-3 text-sm text-caution"
      >
        <CircleAlert
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0"
          strokeWidth={1.75}
        />
        <span>{t("bank.crypto.notice")}</span>
      </p>

      <Panel>
        <PanelHead title={t("bank.crypto.methodsTitle")} />
        {methods.error ? (
          <ErrorState
            message={t("bank.crypto.methodsError")}
            onRetry={() => methods.mutate()}
          />
        ) : !methods.data ? (
          <div aria-hidden="true" className="flex flex-col gap-4">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className="h-5 w-64" />
            ))}
          </div>
        ) : enabled.length === 0 ? (
          <p className="text-sm text-slate">{t("bank.crypto.methodsEmpty")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {enabled.map((method, i) => (
              <MethodRow key={method.id} method={method} index={i} />
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHead title={t("bank.crypto.requestsTitle")} />
        {deposits.error ? (
          <ErrorState
            message={t("bank.crypto.requestsError")}
            onRetry={() => deposits.mutate()}
          />
        ) : !deposits.data ? (
          <div aria-hidden="true" className="flex flex-col gap-4">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-48" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate">
            {t("bank.crypto.requestsEmpty")}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {rows.map((deposit) => (
              <DepositRow
                key={deposit.id}
                deposit={deposit}
                onOpen={() => setOpened(deposit)}
              />
            ))}
          </ul>
        )}
      </Panel>

      <CreateSheet
        open={creating}
        methods={enabled}
        onClose={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          void refreshAll();
        }}
      />

      <DepositSheet
        deposit={opened}
        onClose={() => setOpened(null)}
        onChanged={() => void refreshAll()}
      />
    </>
  );
}

/* ---- Methods ------------------------------------------------------------ */

function MethodRow({ method, index }: { method: CryptoMethod; index: number }) {
  const t = useT();
  const detail =
    method.min_amount_minor != null
      ? t("bank.crypto.minimum", {
          amount: minor(method.min_amount_minor, "EUR"),
        })
      : t("bank.crypto.noMinimum");
  return (
    <li
      className="row-in flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0"
      style={{ "--i": index } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas"
      >
        <Bitcoin className="size-5 text-ink-soft" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{method.name ?? method.asset}</span>
        <span className="block text-sm text-slate">
          {[method.network, detail].filter(Boolean).join(" · ")}
        </span>
      </span>
      <StatusPill tone="credit">{t("bank.crypto.available")}</StatusPill>
    </li>
  );
}

/* ---- Deposits list ------------------------------------------------------ */

function DepositRow({
  deposit,
  onOpen,
}: {
  deposit: CryptoDeposit;
  onOpen: () => void;
}) {
  const t = useT();
  const shown = deposit.quoted_amount_minor ?? deposit.amount_minor;
  return (
    <li className="row-in flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">
          {deposit.asset ?? t("bank.crypto.depositFallback")}
          {deposit.network ? (
            <span className="font-normal text-slate"> · {deposit.network}</span>
          ) : null}
        </span>
        <span className="tnum block text-sm text-slate">
          {deposit.created_at
            ? `${formatDate(deposit.created_at)} · ${formatTime(deposit.created_at)}`
            : deposit.id}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="tnum font-medium">
          {shown != null
            ? minor(shown, deposit.currency ?? "EUR")
            : "—"}
        </span>
        <StatusPill
          tone={cryptoTone[deposit.status] ?? "neutral"}
          waiting={
            deposit.status === "awaiting_payment" ||
            deposit.status === "submitted" ||
            deposit.status === "under_review"
          }
        >
          {t(cryptoStatusLabel[deposit.status] ?? deposit.status)}
        </StatusPill>
      </span>
      <Action size="sm" tone="quiet" onClick={onOpen} className="shrink-0">
        {t("bank.crypto.details")}
      </Action>
    </li>
  );
}

/* ---- Create ------------------------------------------------------------- */

const CURRENCIES = ["EUR", "USD"];

function CreateSheet({
  open,
  methods,
  onClose,
  onCreated,
}: {
  open: boolean;
  methods: CryptoMethod[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const [methodId, setMethodId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(CURRENCIES[0]);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});

  const cents = parseAmount(amount);
  const method = methods.find((m) => m.id === methodId) ?? methods[0];
  const ready = Boolean(method) && cents != null && cents > 0;

  async function create() {
    if (!method || cents == null) return;
    setBusy(true);
    setFields({});
    try {
      await api.post(
        "/crypto-deposits",
        { method_id: method.id, amount_minor: cents, currency },
        { idempotencyKey: newIdempotencyKey() },
      );
      toast.success(
        t("bank.crypto.depositStarted"),
        t("bank.crypto.depositStartedBody"),
      );
      onCreated();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length)
        setFields(e.fields);
      else toast.error(t("bank.crypto.startError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("bank.crypto.startTitle")}
      dismissible={!busy}
      footer={
        <>
          <Action tone="quiet" onClick={onClose} disabled={busy}>
            {t("bank.crypto.cancel")}
          </Action>
          <Action busy={busy} disabled={!ready} onClick={create}>
            {t("bank.crypto.startIt")}
          </Action>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <Field label={t("bank.crypto.method")} htmlFor="method">
          <Select
            id="method"
            value={method?.id ?? ""}
            onChange={(e) => setMethodId(e.target.value)}
          >
            {methods.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name ?? m.asset}
                {m.network ? ` · ${m.network}` : ""}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label={t("bank.crypto.amount")}
          htmlFor="amount"
          error={fields.amount_minor}
          hint={t("bank.crypto.amountHint")}
        >
          <MoneyInput
            id="amount"
            value={amount}
            onChange={setAmount}
            invalid={Boolean(fields.amount_minor)}
          />
        </Field>

        <Field label={t("bank.crypto.currency")} htmlFor="currency">
          <Select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Sheet>
  );
}

/* ---- One deposit -------------------------------------------------------- */

const PROOF_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

function DepositSheet({
  deposit,
  onClose,
  onChanged,
}: {
  deposit: CryptoDeposit | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const [hash, setHash] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  if (!deposit) return null;

  const awaiting = deposit.status === "awaiting_payment" || deposit.status === "pending";

  async function send(kind: "submit" | "proof" | "cancel") {
    if (!deposit) return;
    setBusy(kind);
    try {
      if (kind === "submit") {
        await api.post(`/crypto-deposits/${deposit.id}/submit`, {
          transaction_hash: hash.trim(),
        });
        toast.success(
          t("bank.crypto.thanks"),
          t("bank.crypto.thanksBody"),
        );
      } else if (kind === "proof") {
        if (!file) return;
        const form = new FormData();
        form.set("proof", file);
        await api.upload(`/crypto-deposits/${deposit.id}/proof`, form);
        toast.success(t("bank.crypto.screenshotAttached"));
        setFile(null);
        if (input.current) input.current.value = "";
      } else {
        await api.post(`/crypto-deposits/${deposit.id}/cancel`, {});
        toast.success(t("bank.crypto.cancelled"));
        onClose();
      }
      onChanged();
    } catch (e) {
      toast.error(t("bank.crypto.failed"), errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function cancel() {
    const answer = await confirm({
      title: t("bank.crypto.cancelTitle"),
      body: t("bank.crypto.cancelBody"),
      confirmLabel: t("bank.crypto.cancelConfirm"),
      tone: "danger",
    });
    if (answer.confirmed) void send("cancel");
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={`${deposit.asset ?? t("bank.crypto.depositFallback")}${deposit.network ? ` · ${deposit.network}` : ""}`}
      dismissible={busy === null}
      footer={
        awaiting ? (
          <>
            <Action tone="danger" onClick={cancel} disabled={busy !== null}>
              {t("bank.crypto.cancelRequest")}
            </Action>
            <Action
              busy={busy === "submit"}
              disabled={hash.trim().length < 8 || busy !== null}
              onClick={() => void send("submit")}
            >
              {t("bank.crypto.submitTransaction")}
            </Action>
          </>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-6">
        <Facts
          items={[
            {
              label: t("label.status"),
              value: (
                <StatusPill tone={cryptoTone[deposit.status] ?? "neutral"}>
                  {t(cryptoStatusLabel[deposit.status] ?? deposit.status)}
                </StatusPill>
              ),
            },
            {
              label: t("bank.crypto.weQuote"),
              value:
                deposit.quoted_amount_minor != null
                  ? minor(
                      deposit.quoted_amount_minor,
                      deposit.currency ?? "EUR",
                    )
                  : t("bank.crypto.whenChecked"),
            },
            {
              label: t("bank.crypto.youSaidSent"),
              value:
                deposit.amount_minor != null
                  ? minor(deposit.amount_minor, deposit.currency ?? "EUR")
                  : "—",
            },
          ]}
        />

        {deposit.address ? (
          <div>
            <p className="text-sm font-medium">{t("bank.crypto.sendTo")}</p>
            <div className="mt-2 flex items-center gap-2 rounded-btn bg-canvas/70 px-4 py-3">
              <span className="tnum min-w-0 flex-1 break-all text-sm">
                {deposit.address}
              </span>
              <CopyButton
                value={deposit.address}
                label={t("bank.crypto.copyAddress")}
                className="shrink-0"
              />
            </div>
          </div>
        ) : null}

        {awaiting ? (
          <>
            <Field
              label={t("bank.crypto.txHash")}
              htmlFor="tx"
              hint={t("bank.crypto.txHashHint")}
            >
              <TextInput
                id="tx"
                value={hash}
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => setHash(e.target.value)}
              />
            </Field>

            <Field
              label={t("bank.crypto.screenshot")}
              htmlFor="proof"
              optional
              hint={t("bank.crypto.screenshotHint")}
            >
              <label
                htmlFor="proof"
                className="flex cursor-pointer items-center gap-3 rounded-btn border border-dashed border-ink/25 px-4 py-5 text-sm transition-colors duration-200 hover:border-ink/45"
              >
                <FileUp
                  aria-hidden="true"
                  className="size-5 shrink-0 text-ink-soft"
                  strokeWidth={1.75}
                />
                <span className={file ? "font-medium" : "text-slate"}>
                  {file ? file.name : t("bank.crypto.chooseScreenshot")}
                </span>
                <input
                  ref={input}
                  id="proof"
                  type="file"
                  accept={PROOF_TYPES.join(",")}
                  className="sr-only"
                  onChange={(e) => {
                    const chosen = e.target.files?.[0] ?? null;
                    if (chosen && !PROOF_TYPES.includes(chosen.type)) {
                      toast.error(t("bank.crypto.badFileType"));
                      return;
                    }
                    if (chosen && chosen.size > MAX_BYTES) {
                      toast.error(t("bank.crypto.fileTooLarge"));
                      return;
                    }
                    setFile(chosen);
                  }}
                />
              </label>
              {file ? (
                <Action
                  size="sm"
                  tone="outline"
                  busy={busy === "proof"}
                  disabled={busy !== null}
                  onClick={() => void send("proof")}
                  className="mt-3 self-start"
                >
                  {t("bank.crypto.attach")}
                </Action>
              ) : null}
            </Field>
          </>
        ) : deposit.transaction_hash ? (
          <p className="flex items-start gap-3 text-sm text-slate">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-credit"
              strokeWidth={1.75}
            />
            <span className="min-w-0">
              {t("bank.crypto.haveTransactionBefore")}{" "}
              <span className="tnum break-all">{deposit.transaction_hash}</span>{" "}
              {t("bank.crypto.haveTransactionAfter")}
            </span>
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}

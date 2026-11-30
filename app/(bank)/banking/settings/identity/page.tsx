"use client";

import { useRef, useState } from "react";
import { BadgeCheck, Clock, FileUp, ShieldCheck, TriangleAlert } from "lucide-react";
import {
  Action,
  ErrorState,
  Facts,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  Skeleton,
  StatusPill,
  TextInput,
} from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { formatDate } from "@/lib/bank/format";
import { useKyc, useMe } from "@/lib/bank/hooks";
import { kycLabel, kycTone } from "@/lib/bank/trust";
import { useT } from "@/lib/i18n";

/**
 * Proving who you are.
 *
 * The backend keeps the decision, so this screen is three states and one
 * form: nothing sent yet, a check in progress, and a decision — with the
 * reason when it went the wrong way, because "rejected" without a reason
 * is a dead end. A customer who has already been approved is shown that
 * and nothing else, so the screen is never re-opened by accident.
 *
 * The document is the only multipart request the customer app makes, and
 * it is not persisted anywhere in the browser: it goes straight from the
 * file input to the service.
 */
export default function IdentityPage() {
  const t = useT();
  const { data: kyc, error, mutate } = useKyc();

  const header = (
    <ScreenHeader
      label={t("bank.identity.label")}
      back={{ href: "/banking/settings", label: t("settings.title") }}
    />
  );

  if (error) {
    return (
      <>
        {header}
        <ErrorState
          message={t("bank.identity.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!kyc) {
    return (
      <>
        {header}
        <Panel>
          <Skeleton className="h-5 w-36" />
          <div className="mt-6 flex flex-col gap-4">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-56" />
            ))}
          </div>
        </Panel>
      </>
    );
  }

  const approved = kyc.status === "approved";
  const waiting = kyc.status === "pending" || kyc.status === "in_review";
  const needsMore =
    kyc.status === "rejected" || kyc.status === "info_requested";

  return (
    <>
      {header}

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          {approved ? (
            <Panel>
              <PanelHead title={t("bank.identity.approvedTitle")} />
              <p className="measure-tight flex items-start gap-3 text-sm text-slate">
                <BadgeCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-credit"
                  strokeWidth={1.75}
                />
                <span>{t("bank.identity.approvedBody")}</span>
              </p>
            </Panel>
          ) : waiting ? (
            <Panel>
              <PanelHead title={t("bank.identity.waitingTitle")} />
              <p className="measure-tight flex items-start gap-3 text-sm text-slate">
                <Clock
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-link"
                  strokeWidth={1.75}
                />
                <span>{t("bank.identity.waitingBody")}</span>
              </p>
            </Panel>
          ) : (
            <Submit
              rejected={needsMore}
              reason={kyc.reason}
              onSent={() => mutate()}
            />
          )}
        </div>

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("bank.identity.statusTitle")} />
            <Facts
              items={[
                {
                  label: t("bank.identity.statusLabel"),
                  value: (
                    <StatusPill tone={kycTone[kyc.status] ?? "neutral"}>
                      {t(kycLabel[kyc.status] ?? kyc.status)}
                    </StatusPill>
                  ),
                },
                {
                  label: t("bank.identity.sentLabel"),
                  value: kyc.submitted_at
                    ? formatDate(kyc.submitted_at)
                    : t("bank.identity.notYet"),
                },
                {
                  label: t("bank.identity.decidedLabel"),
                  value: kyc.reviewed_at
                    ? formatDate(kyc.reviewed_at)
                    : t("bank.identity.notYet"),
                },
              ]}
            />
          </Panel>

          <Panel>
            <PanelHead title={t("bank.identity.whyTitle")} />
            <ul className="measure-tight flex flex-col gap-3 text-sm text-slate">
              <li className="flex gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>{t("bank.identity.whyBody1")}</span>
              </li>
              <li className="flex gap-3">
                <TriangleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-slate"
                  strokeWidth={1.75}
                />
                <span>{t("bank.identity.whyBody2")}</span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ---- The form ----------------------------------------------------------- */

/**
 * shortcut: the handoff requires "personal information and an identity
 * document" without naming the fields, so these are the obvious names
 * (`full_name`, `date_of_birth`, `document_type`, `document`) and the
 * accepted types and 5 MB limit it does state. Confirm the field names
 * with the backend owner before this is relied on.
 */
const DOCUMENTS = [
  { value: "passport", labelKey: "bank.identity.documentPassport" },
  { value: "id_card", labelKey: "bank.identity.documentIdCard" },
  { value: "driving_licence", labelKey: "bank.identity.documentLicence" },
] as const;

const ACCEPTED = ["image/jpeg", "image/png", "application/pdf"];
const MAX_BYTES = 5 * 1024 * 1024;

function Submit({
  rejected,
  reason,
  onSent,
}: {
  rejected: boolean;
  reason?: string | null;
  onSent: () => void;
}) {
  const t = useT();
  const { data: me } = useMe();
  const [name, setName] = useState(
    me ? `${me.firstName ?? ""} ${me.lastName ?? ""}`.trim() : "",
  );
  const [dob, setDob] = useState("");
  const [kind, setKind] = useState<string>(DOCUMENTS[0].value);
  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const ready = name.trim().length >= 2 && dob.length === 10 && Boolean(file);

  async function submit() {
    if (!file) return;
    setBusy(true);
    setFields({});
    const form = new FormData();
    form.set("full_name", name.trim());
    form.set("date_of_birth", dob);
    form.set("document_type", kind);
    form.set("document", file);
    try {
      await api.upload("/kyc", form);
      setSent(true);
      setFile(null);
      if (input.current) input.current.value = "";
      onSent();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length)
        setFields(e.fields);
      else setFields({ document: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Panel>
        <PanelHead title={t("bank.identity.thanksTitle")} />
        <p className="measure-tight text-sm text-slate">
          {t("bank.identity.thanksBody")}
        </p>
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHead
        title={
          rejected
            ? t("bank.identity.sendAgain")
            : t("bank.identity.confirmTitle")
        }
      />
      <p className="-mt-2 mb-6 text-sm text-slate">
        {rejected
          ? t("bank.identity.rejectedBody")
          : t("bank.identity.formBody")}
      </p>

      {rejected && reason ? (
        <p
          role="status"
          className="mb-6 rounded-btn bg-butter/70 px-4 py-3 text-sm text-caution"
        >
          {reason}
        </p>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !busy) submit();
        }}
        className="flex flex-col gap-6"
      >
        <Field
          label={t("bank.identity.fullName")}
          htmlFor="full_name"
          error={fields.full_name}
          hint={t("bank.identity.fullNameHint")}
        >
          <TextInput
            id="full_name"
            autoComplete="name"
            value={name}
            invalid={Boolean(fields.full_name)}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        <Field
          label={t("bank.identity.dob")}
          htmlFor="date_of_birth"
          error={fields.date_of_birth}
          hint={t("bank.identity.dobHint")}
        >
          <TextInput
            id="date_of_birth"
            inputMode="numeric"
            placeholder="1991-03-18"
            maxLength={10}
            value={dob}
            invalid={Boolean(fields.date_of_birth)}
            onChange={(e) => setDob(e.target.value.replace(/[^\d-]/g, ""))}
          />
        </Field>

        <Field label={t("bank.identity.documentType")} htmlFor="document_type">
          <Select
            id="document_type"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            {DOCUMENTS.map((doc) => (
              <option key={doc.value} value={doc.value}>
                {t(doc.labelKey)}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label={t("bank.identity.document")}
          htmlFor="document"
          error={fields.document}
          hint={t("bank.identity.documentHint")}
        >
          <label
            htmlFor="document"
            className={`flex cursor-pointer items-center gap-3 rounded-btn border border-dashed px-4 py-5 text-sm transition-colors duration-200 ${
              fields.document
                ? "border-alert"
                : "border-ink/25 hover:border-ink/45"
            }`}
          >
            <FileUp
              aria-hidden="true"
              className="size-5 shrink-0 text-ink-soft"
              strokeWidth={1.75}
            />
            <span className={file ? "font-medium" : "text-slate"}>
              {file
                ? file.name
                : t("bank.identity.chooseFile")}
            </span>
            <input
              ref={input}
              id="document"
              type="file"
              accept={ACCEPTED.join(",")}
              className="sr-only"
              onChange={(e) => {
                const chosen = e.target.files?.[0] ?? null;
                if (chosen && !ACCEPTED.includes(chosen.type)) {
                  setFields((f) => ({
                    ...f,
                    document: t("bank.identity.badType"),
                  }));
                  setFile(null);
                  return;
                }
                if (chosen && chosen.size > MAX_BYTES) {
                  setFields((f) => ({
                    ...f,
                    document: t("bank.identity.tooLarge"),
                  }));
                  setFile(null);
                  return;
                }
                setFields((f) => ({ ...f, document: "" }));
                setFile(chosen);
              }}
            />
          </label>
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <p className="measure-tight flex items-start gap-3 text-sm text-slate">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
            />
            <span>{t("bank.identity.privacy")}</span>
          </p>
          <Action
            type="submit"
            busy={busy}
            disabled={!ready}
            className="shrink-0"
          >
            {t("bank.identity.send")}
          </Action>
        </div>
      </form>
    </Panel>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, KeyRound } from "lucide-react";
import { AuthHeading, FormError } from "@/components/app/auth-bits";
import { CodeCells } from "@/components/app/authorise";
import { Action, ActionLink, Field, TextInput } from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { useT } from "@/lib/i18n";

/**
 * Resetting a password.
 *
 * Three steps, and the first one lies a little on purpose: the answer to
 * "is this address one of yours?" is the same whether or not it is. A
 * reset form that says "no account with that email" is a free way to find
 * out who banks here, so it never says it.
 *
 * The code goes to the email address, not the phone. Someone resetting a
 * password has usually lost the password, not the phone.
 */
export default function ForgotPasswordPage() {
  const t = useT();
  const [step, setStep] = useState<"email" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [wrong, setWrong] = useState(false);
  const [error, setError] = useState<string>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const tooShort = password.length > 0 && password.length < 10;
  const mismatch = again.length > 0 && again !== password;

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.post(
        "/v1/auth/password/forgot",
        { email },
        { anonymous: true },
      );
      setStep("reset");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    setWrong(false);
    setFields({});
    setError(undefined);
    try {
      await api.post(
        "/v1/auth/password/reset",
        { email, code, new_password: password },
        { anonymous: true },
      );
      setStep("done");
    } catch (e) {
      // The service names the field `new_password`; this form's input is
      // called `password`. Normalising here keeps the message under the
      // right box without renaming the screen's own state.
      if (e instanceof ApiError) {
        const next = { ...e.fields };
        if (next.new_password) next.password = next.new_password;
        const hasField = Object.values(next).some(Boolean);
        if (hasField) setFields(next);
        if (e.code === "invalid_or_expired_otp") {
          setWrong(true);
          setCode("");
          setError(e.message);
        } else if (!hasField) {
          setError(errorMessage(e));
        }
      } else {
        setError(errorMessage(e));
      }
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setError(undefined);
    try {
      await api.post(
        "/v1/auth/password/forgot",
        { email },
        { anonymous: true },
      );
      setCode("");
      setWrong(false);
      setError(t("auth.reset.newCodeSent"));
    } catch (e) {
      // A failed resend has to say so: without this branch the rejection
      // left the button spinning and the screen unchanged.
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (step === "done") {
    return (
      <div className="flex flex-col gap-8">
        <AuthHeading
          title={t("auth.reset.doneTitle")}
          lead={t("auth.reset.doneLead")}
        />
        <div className="flex items-start gap-3 rounded-[24px] bg-mint px-5 py-4">
          <CircleCheck
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-credit"
            strokeWidth={1.75}
          />
          <p className="text-sm">
            <span className="block font-medium">
              {t("auth.reset.nothingChanged")}
            </span>
            <span className="text-slate">
              {t("auth.reset.nothingChangedBody")}
            </span>
          </p>
        </div>
        <ActionLink href="/login" className="w-full">
          {t("auth.reset.signInNew")}
        </ActionLink>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <div className="flex flex-col gap-8">
        <AuthHeading
          title={t("auth.reset.chooseTitle")}
          lead={t("auth.reset.codeLead", { email })}
        />

        <CodeCells
          value={code}
          wrong={wrong}
          disabled={busy}
          label={t("auth.reset.codeLabel")}
          onChange={(value) => {
            setCode(value);
            setWrong(false);
            setFields((f) => ({ ...f, code: "" }));
          }}
        />
        {fields.code ? (
          <p className="text-sm text-alert">{fields.code}</p>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              code.length === 6 &&
              password.length >= 10 &&
              again === password &&
              !busy
            )
              reset();
          }}
          className="flex flex-col gap-5"
        >
          <Field
            label={t("auth.reset.newPassword")}
            htmlFor="new"
            error={
              fields.password ??
              (tooShort ? t("auth.tooShort") : undefined)
            }
            hint={t("auth.passwordHint")}
          >
            <TextInput
              id="new"
              type="password"
              autoComplete="new-password"
              value={password}
              invalid={Boolean(fields.password) || tooShort}
              onChange={(e) => {
                setPassword(e.target.value);
                setFields((f) => ({ ...f, password: "" }));
              }}
            />
          </Field>

          <Field
            label={t("auth.again")}
            htmlFor="again"
            error={mismatch ? t("auth.mismatch") : undefined}
          >
            <TextInput
              id="again"
              type="password"
              autoComplete="new-password"
              value={again}
              invalid={mismatch}
              onChange={(e) => setAgain(e.target.value)}
            />
          </Field>

          <FormError>{error}</FormError>

          <Action
            type="submit"
            busy={busy}
            disabled={
              code.length !== 6 || password.length < 10 || again !== password
            }
            className="w-full"
          >
            {t("auth.reset.submit")}
          </Action>
        </form>

        <div className="flex flex-col gap-3 text-center text-sm">
          <button
            type="button"
            disabled={busy}
            onClick={resend}
            className="font-medium underline underline-offset-4 transition-colors hover:text-accent-deep disabled:text-slate disabled:no-underline"
          >
            {t("auth.sendNewCode")}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setCode("");
              setWrong(false);
              setError(undefined);
            }}
            className="text-slate transition-colors hover:text-ink"
          >
            {t("auth.reset.differentEmail")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeading
        title={t("auth.reset.title")}
        lead={t("auth.reset.lead")}
      />

      <form onSubmit={ask} className="flex flex-col gap-5">
        <Field
          label={t("auth.email")}
          htmlFor="email"
          hint={t("auth.reset.emailHint")}
        >
          <TextInput
            id="email"
            type="email"
            autoComplete="username"
            placeholder="amelia.whitlock@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <FormError>{error}</FormError>
        <Action
          type="submit"
          busy={busy}
          className="w-full"
          disabled={!email.trim()}
        >
          {t("auth.reset.sendCode")}
        </Action>
      </form>

      <div className="flex items-start gap-3 rounded-[24px] bg-canvas px-5 py-4">
        <KeyRound
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-slate"
          strokeWidth={1.75}
        />
        <p className="text-sm text-slate">
          {t("auth.reset.privacyNote")}
        </p>
      </div>

      <p className="text-center text-slate">
        {t("auth.reset.remembered")}{" "}
        <Link
          href="/login"
          className="font-medium text-ink underline underline-offset-4 transition-colors hover:text-accent-deep"
        >
          {t("auth.signIn")}
        </Link>
      </p>
    </div>
  );
}

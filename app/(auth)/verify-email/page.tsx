"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck, Mail } from "lucide-react";
import { AuthHeading, FormError } from "@/components/app/auth-bits";
import { CodeCells } from "@/components/app/authorise";
import { Action, ActionLink, Field, TextInput } from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";
import { useT } from "@/lib/i18n";

/** Seconds before another code may be requested. */
const RESEND_COOLDOWN_SECONDS = 30;

/**
 * Confirming an email address.
 *
 * This sits on the way in rather than inside the app, because until it is
 * done there is no session to be inside of: the reset code, the statement
 * by email and the "we could not reach you" call all depend on the
 * address being one the customer can actually read. So it is a door, not
 * a nag.
 *
 * The service's OTP verify confirms the address; it does not sign the
 * customer in and returns no token. The page says so and sends them to
 * the sign-in form, rather than routing into the shell with no session.
 */
export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}

function VerifyEmail() {
  const t = useT();
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [entered, setEntered] = useState(Boolean(params.get("email")));
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [done, setDone] = useState(false);

  // A code the backend has just issued replaces the previous one, so the
  // button waits before asking again rather than firing a second request
  // into a rate limit the customer cannot see.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function verify(value: string) {
    setBusy(true);
    setWrong(false);
    setError(undefined);
    try {
      const res = await api.post<{ email_verified?: boolean }>(
        "/v1/auth/verify-email",
        { email, code: value },
        { anonymous: true },
      );
      // A 2xx that does not say the address was verified is not a
      // confirmation, so it is not drawn as one.
      if (!res?.email_verified) {
        setWrong(true);
        setCode("");
        setError(t("error.generic"));
        return;
      }
      setDone(true);
    } catch (e) {
      setWrong(true);
      setCode("");
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Ask the service for a code.
   *
   * Creating an account does not send anything by itself, so this is both
   * the call the sign-up flow makes before it hands the customer over
   * here and the one the "send a new code" button makes afterwards.
   */
  async function sendCode() {
    const address = email.trim();
    if (!address) return;
    setBusy(true);
    setError(undefined);
    try {
      await api.post(
        "/v1/auth/verify-email/resend",
        { email: address },
        { anonymous: true },
      );
      setEmail(address);
      setEntered(true);
      setCode("");
      setWrong(false);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col gap-8">
        <AuthHeading
          title={t("auth.verify.doneTitle")}
          lead={t("auth.verify.doneBody")}
        />
        <div className="flex items-start gap-3 rounded-[24px] bg-mint px-5 py-4">
          <CircleCheck
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-credit"
            strokeWidth={1.75}
          />
          <p className="break-all text-sm">{email}</p>
        </div>
        <ActionLink href="/login?next=/banking" className="w-full">
          {t("auth.signIn")}
        </ActionLink>
      </div>
    );
  }

  if (!entered) {
    return (
      <div className="flex flex-col gap-8">
        <AuthHeading
          title={t("auth.verify.title")}
          lead={t("auth.verify.lead")}
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void sendCode();
          }}
          className="flex flex-col gap-5"
        >
          <Field label={t("auth.email")} htmlFor="email">
            <TextInput
              id="email"
              type="email"
              autoComplete="email"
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
            disabled={!email.trim() || busy}
          >
            {t("auth.reset.sendCode")}
          </Action>
        </form>
        <p className="text-center text-slate">
          {t("auth.verify.already")}{" "}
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

  return (
    <div className="flex flex-col gap-8">
      <AuthHeading
        title={t("auth.verify.checkTitle")}
        lead={t("auth.verify.codeLead", { email })}
      />

      <div className="flex items-start gap-3 rounded-[24px] bg-canvas px-5 py-4">
        <Mail
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-slate"
          strokeWidth={1.75}
        />
        <p className="text-sm text-slate">
          {t("auth.verify.spamNote")}
        </p>
      </div>

      <CodeCells
        value={code}
        wrong={wrong}
        disabled={busy}
        label={t("auth.verify.codeLabel")}
        onChange={(value) => {
          setCode(value);
          setWrong(false);
          setError(undefined);
          if (value.length === 6) verify(value);
        }}
      />

      <FormError>{error}</FormError>

      <div className="flex flex-col gap-3">
        <Action
          busy={busy}
          disabled={code.length !== 6}
          onClick={() => verify(code)}
          className="w-full"
        >
          {t("auth.verify.confirm")}
        </Action>
        <button
          type="button"
          disabled={busy || cooldown > 0}
          onClick={() => void sendCode()}
          className="text-sm font-medium underline underline-offset-4 transition-colors hover:text-accent-deep disabled:text-slate disabled:no-underline"
        >
          {cooldown > 0 ? t("auth.verify.resent") : t("auth.sendNewCode")}
        </button>
      </div>

      <p className="text-center text-slate">
        {t("auth.verify.wrongAddress")}{" "}
        <button
          type="button"
          onClick={() => {
            setEntered(false);
            setCode("");
            setWrong(false);
            setError(undefined);
          }}
          className="font-medium text-ink underline underline-offset-4 transition-colors hover:text-accent-deep"
        >
          {t("auth.verify.useAnother")}
        </button>
      </p>
    </div>
  );
}

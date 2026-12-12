"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthHeading, FormError } from "@/components/app/auth-bits";
import { Action, Field, TextInput } from "@/components/app/ui";
import {
  api,
  errorMessage,
  isConfigured,
  setAccessToken,
} from "@/lib/bank/client";
import { enableDemo } from "@/lib/bank/demo";
import type { LoginDocument } from "@/lib/bank/trust";
import { useT } from "@/lib/i18n";

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

/**
 * One step: the email address and the password.
 *
 * The service answers a successful sign-in with a bearer token and the
 * customer it belongs to. There is no challenge step and no refresh
 * route, so the token is held in memory for the life of the tab and the
 * customer signs in again after it expires. It is never written to
 * storage and never logged.
 */
function Login() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError(t("auth.missing"));
      return;
    }
    setBusy(true);
    setError(undefined);

    // No service is configured in this build, so any address and password
    // open the demo account. Nothing is sent anywhere.
    if (!isConfigured) {
      enableDemo();
      setAccessToken("demo");
      router.replace(next);
      return;
    }

    try {
      const res = await api.post<LoginDocument>(
        "/v1/auth/login",
        { email, password },
        { anonymous: true },
      );
      // A 200 without a token is not a session; saying so is better than
      // routing into the shell with nothing to authenticate the reads.
      if (!res?.access_token) {
        setError(t("error.generic"));
        return;
      }
      setAccessToken(res.access_token);
      router.replace(next);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeading
        title={t("auth.signIn")}
        lead={
          params.get("signedOut")
            ? t("auth.signedOut")
            : t("auth.welcomeBack")
        }
      />

      {!isConfigured ? (
        <p className="rounded-[14px] border border-line bg-lifted px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
          <strong className="font-medium text-ink">Demo build.</strong> Enter
          any email address and any password to look around the dashboard.
        </p>
      ) : null}

      <form onSubmit={signIn} noValidate className="flex flex-col gap-5">
        <Field label={t("auth.email")} htmlFor={emailId}>
          <TextInput
            id={emailId}
            type="email"
            autoComplete="username"
            placeholder="amelia.whitlock@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label={t("auth.password")} htmlFor={passwordId}>
          <div className="relative">
            <TextInput
              id={passwordId}
              type={reveal ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pe-14"
            />
            <button
              type="button"
              onClick={() => setReveal((r) => !r)}
              aria-label={reveal ? t("auth.hidePassword") : t("auth.showPassword")}
              aria-pressed={reveal}
              className="absolute top-1/2 end-1.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-slate transition-colors hover:bg-ink/[0.06] hover:text-ink"
            >
              {reveal ? (
                <EyeOff
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={1.75}
                />
              ) : (
                <Eye aria-hidden="true" className="size-5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </Field>
        <div className="-mt-1 flex justify-end">
          <Link
            href="/forgot-password"
            className="underline-grow text-sm font-medium transition-colors hover:text-accent-deep"
          >
            {t("auth.forgot")}
          </Link>
        </div>
        <FormError>{error}</FormError>
        <Action type="submit" busy={busy} className="w-full">
          {t("auth.continue")}
        </Action>
      </form>

      <p className="text-center text-slate">
        {t("auth.newHere")}{" "}
        <Link
          href="/open-account"
          className="font-medium text-ink underline underline-offset-4 transition-colors hover:text-accent-deep"
        >
          {t("site.openAccount")}
        </Link>
      </p>
    </div>
  );
}

/** Only ever return somewhere inside online banking: never an open redirect. */
function safeNext(next: string | null) {
  return next && next.startsWith("/banking") && !next.startsWith("//")
    ? next
    : "/banking";
}

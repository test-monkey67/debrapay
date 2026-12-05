"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AuthHeading, FormError } from "@/components/app/auth-bits";
import { Action, Checkbox, Field, TextInput } from "@/components/app/ui";
import { api, ApiError, errorMessage } from "@/lib/bank/client";
import { useT } from "@/lib/i18n";

/**
 * Opening an account.
 *
 * This form asks for exactly what `POST /auth/register` accepts — a name, an
 * email and a password — and nothing else. That is not a design preference:
 * the service rejects any field it does not know (`extra="forbid"`), so a form
 * that collects a date of birth, a mobile number or an address cannot submit
 * at all. Those three are asked for later, during identity verification, which
 * is where the service expects them.
 *
 * The page is honest about what has happened: nothing is opened here, and it
 * says so, because a form that ends by implying an account exists is how
 * people come to believe they have one.
 */
export default function OpenAccountPage() {
  const t = useT();
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
  });
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFields((f) => ({ ...f, [key]: "" }));
    setError(undefined);
  };

  const tooShort = form.password.length > 0 && form.password.length < 10;
  const mismatch = confirm.length > 0 && confirm !== form.password;

  const ready =
    form.fullName.trim() &&
    form.email.trim() &&
    form.password.length >= 10 &&
    confirm === form.password &&
    terms;

  async function open() {
    setBusy(true);
    setFields({});
    setError(undefined);
    try {
      // The field names are the service's, not ours: `full_name`, not
      // `firstName`/`lastName`. Anything else is refused as an extra input.
      const res = await api.post<{ status?: string; email?: string }>(
        "/v1/auth/register",
        {
          full_name: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
        },
        { anonymous: true },
      );
      const email = res?.email ?? form.email.trim();
      // Registration and email verification are separate service flows:
      // creating the account sends nothing by itself. Ask for the code
      // before handing over; a failed send is not a failed registration,
      // so the code screen is still where the customer goes and its own
      // "send a new code" button can try again.
      await api
        .post("/v1/auth/verify-email/resend", { email }, { anonymous: true })
        .catch(() => undefined);
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length)
        setFields(e.fields);
      else setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <AuthHeading
        title={t("site.openAccount")}
        lead={t("auth.open.lead")}
      />

      <ol className="flex flex-col gap-3 text-sm text-slate">
        <Step n={1} label={t("auth.open.step1")} active />
        <Step n={2} label={t("auth.open.step2")} />
        <Step n={3} label={t("auth.open.step3")} />
        <Step n={4} label={t("auth.open.step4")} />
      </ol>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !busy) open();
        }}
        noValidate
        className="flex flex-col gap-6"
      >
        <fieldset className="flex flex-col gap-5">
          <legend className="mb-1 font-medium">{t("auth.open.nameLegend")}</legend>
          <Field
            label={t("auth.open.fullName")}
            htmlFor="name"
            error={fields.full_name}
            hint={t("auth.open.fullNameHint")}
          >
            <TextInput
              id="name"
              value={form.fullName}
              autoComplete="name"
              placeholder="Amelia Whitlock"
              invalid={Boolean(fields.full_name)}
              onChange={(e) => set("fullName")(e.target.value)}
            />
          </Field>
        </fieldset>

        <fieldset className="flex flex-col gap-5 border-t border-line pt-6">
          <legend className="mb-1 font-medium">{t("auth.open.contactLegend")}</legend>
          <Field
            label={t("auth.email")}
            htmlFor="email"
            error={fields.email}
            hint={t("auth.open.emailHint")}
          >
            <TextInput
              id="email"
              type="email"
              value={form.email}
              autoComplete="email"
              placeholder="amelia.whitlock@example.com"
              invalid={Boolean(fields.email)}
              onChange={(e) => set("email")(e.target.value)}
            />
          </Field>
        </fieldset>

        <fieldset className="flex flex-col gap-5 border-t border-line pt-6">
          <legend className="mb-1 font-medium">{t("auth.open.passwordLegend")}</legend>
          <Field
            label={t("auth.password")}
            htmlFor="password"
            error={
              fields.password ??
              (tooShort ? t("auth.tooShort") : undefined)
            }
            hint={t("auth.passwordHint")}
          >
            <TextInput
              id="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              invalid={Boolean(fields.password) || tooShort}
              onChange={(e) => set("password")(e.target.value)}
            />
          </Field>
          <Field
            label={t("auth.again")}
            htmlFor="confirm"
            error={mismatch ? t("auth.mismatch") : undefined}
          >
            <TextInput
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              invalid={mismatch}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
        </fieldset>

        <div className="flex items-start gap-3 border-t border-line pt-6">
          <Checkbox id="terms" checked={terms} onChange={setTerms}>
            {t("auth.open.terms")}
          </Checkbox>
        </div>

        <FormError>{error}</FormError>

        <Action type="submit" busy={busy} disabled={!ready} className="w-full">
          {t("auth.continue")}
        </Action>
      </form>

      <div className="flex items-start gap-3 rounded-[24px] bg-canvas px-5 py-4">
        <ShieldCheck
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-credit"
          strokeWidth={1.75}
        />
        <p className="text-sm text-slate">
          {t("auth.open.note")}
        </p>
      </div>

      <p className="text-center text-slate">
        {t("auth.open.already")}{" "}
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

/* ---- Bits -------------------------------------------------------------- */

function Step({
  n,
  label,
  active = false,
}: {
  n: number;
  label: string;
  active?: boolean;
}) {
  return (
    <li className={`flex items-center gap-3 ${active ? "text-ink" : ""}`}>
      <span
        aria-hidden="true"
        className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-medium ${
          active ? "bg-ink text-canvas" : "bg-canvas text-slate"
        }`}
      >
        {n}
      </span>
      <span>{label}</span>
    </li>
  );
}

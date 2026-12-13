"use client";

import { useId, useState } from "react";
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
import { useKyc, refreshAll } from "@/lib/api/hooks";
import { submitKyc } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/client";
import { formatDate } from "@/lib/bank/format";

/**
 * Identity verification, from `POST /kyc/submissions` and
 * `GET /kyc/status`. The document upload is multipart and the API accepts
 * JPEG, PNG and PDF up to 5 MB.
 */
export default function IdentityPage() {
  const kyc = useKyc();
  const ids = {
    name: useId(),
    dob: useId(),
    phone: useId(),
    nationality: useId(),
    line1: useId(),
    line2: useId(),
    city: useId(),
    region: useId(),
    postcode: useId(),
    country: useId(),
    type: useId(),
    document: useId(),
  };
  const [form, setForm] = useState({
    legal_full_name: "",
    date_of_birth: "",
    phone_number: "",
    nationality: "",
    address_line1: "",
    address_line2: "",
    city: "",
    region: "",
    postal_code: "",
    country: "",
  });
  const [type, setType] = useState<"passport" | "national_id">("passport");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    setNotice(undefined);
    if (!file) return setProblem("Choose a photo or PDF of your document.");
    if (file.size > 5 * 1024 * 1024) return setProblem("The document must be 5 MB or smaller.");
    setBusy(true);
    try {
      const data = new FormData();
      for (const [key, value] of Object.entries(form)) {
        if (value.trim()) data.append(key, value.trim());
      }
      data.append("document_type", type);
      data.append("document", file);
      await submitKyc({ form: data });
      setNotice("Your document is with the review team.");
      setFile(null);
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const status = kyc.data?.status ?? "not_submitted";

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Identity" back={{ href: "/banking/settings", label: "Settings" }} />

      <Panel>
        <PanelHead
          title="Verification status"
          action={
            <StatusPill
              tone={
                status === "approved"
                  ? "credit"
                  : status === "rejected"
                    ? "alert"
                    : status === "pending_review"
                      ? "info"
                      : "neutral"
              }
            >
              {label(status)}
            </StatusPill>
          }
        />
        {kyc.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : kyc.error ? (
          <ErrorState message={errorMessage(kyc.error)} onRetry={() => void refreshAll()} />
        ) : (
          <Facts
            items={[
              { label: "Status", value: label(status) },
              {
                label: "Submitted",
                value: kyc.data?.latest_submission
                  ? formatDate(kyc.data.latest_submission.created_at)
                  : "Not submitted",
              },
              {
                label: "Reviewed",
                value: kyc.data?.reviewed_at ? formatDate(kyc.data.reviewed_at) : "Not reviewed",
              },
              {
                label: "Reviewer's note",
                value: kyc.data?.review_reason ?? "None",
              },
            ]}
          />
        )}
      </Panel>

      {status === "approved" ? null : (
        <Panel>
          <PanelHead title="Submit your identity document" />
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Legal full name" htmlFor={ids.name}>
                <TextInput id={ids.name} value={form.legal_full_name} onChange={set("legal_full_name")} />
              </Field>
              <Field label="Date of birth" htmlFor={ids.dob}>
                <TextInput id={ids.dob} type="date" value={form.date_of_birth} onChange={set("date_of_birth")} />
              </Field>
              <Field label="Phone number" htmlFor={ids.phone}>
                <TextInput id={ids.phone} value={form.phone_number} onChange={set("phone_number")} autoComplete="tel" />
              </Field>
              <Field label="Nationality" htmlFor={ids.nationality}>
                <TextInput id={ids.nationality} value={form.nationality} onChange={set("nationality")} />
              </Field>
              <Field label="Address" htmlFor={ids.line1}>
                <TextInput id={ids.line1} value={form.address_line1} onChange={set("address_line1")} autoComplete="address-line1" />
              </Field>
              <Field label="Address line 2" htmlFor={ids.line2} optional>
                <TextInput id={ids.line2} value={form.address_line2} onChange={set("address_line2")} autoComplete="address-line2" />
              </Field>
              <Field label="City" htmlFor={ids.city}>
                <TextInput id={ids.city} value={form.city} onChange={set("city")} autoComplete="address-level2" />
              </Field>
              <Field label="Region" htmlFor={ids.region} optional>
                <TextInput id={ids.region} value={form.region} onChange={set("region")} autoComplete="address-level1" />
              </Field>
              <Field label="Postal code" htmlFor={ids.postcode} optional>
                <TextInput id={ids.postcode} value={form.postal_code} onChange={set("postal_code")} autoComplete="postal-code" />
              </Field>
              <Field label="Country" htmlFor={ids.country}>
                <TextInput id={ids.country} value={form.country} onChange={set("country")} autoComplete="country-name" />
              </Field>
              <Field label="Document type" htmlFor={ids.type}>
                <Select id={ids.type} value={type} onChange={(e) => setType(e.target.value as "passport" | "national_id")}>
                  <option value="passport">Passport</option>
                  <option value="national_id">National identity card</option>
                </Select>
              </Field>
              <Field label="Document" htmlFor={ids.document} hint="JPEG, PNG or PDF, up to 5 MB.">
                <input
                  id={ids.document}
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="w-full text-sm text-slate file:mr-3 file:rounded-pill file:border-0 file:bg-ink file:px-4 file:py-2 file:text-canvas"
                />
              </Field>
            </div>
            {problem ? <ErrorState message={problem} /> : null}
            {notice ? (
              <p role="status" className="rounded-btn bg-mint px-4 py-3 text-sm text-credit">
                {notice}
              </p>
            ) : null}
            <Action type="submit" busy={busy} className="self-start">
              Send for review
            </Action>
          </form>
        </Panel>
      )}
    </main>
  );
}

function label(status: string) {
  switch (status) {
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    case "pending_review":
      return "In review";
    default:
      return "Not submitted";
  }
}

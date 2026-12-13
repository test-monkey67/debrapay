"use client";

import { useEffect, useId, useState } from "react";
import {
  Action,
  ErrorState,
  Facts,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  StatusPill,
  TextInput,
} from "@/components/app/ui";
import { useProfile, refreshAll } from "@/lib/api/hooks";
import { patchProfile } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/client";
import { formatDate } from "@/lib/bank/format";

/**
 * Profile, from `GET /profile` and `PATCH /profile`.
 *
 * The service accepts one change here: the full name. The email address
 * is the sign-in identity and changes through verification, not this form.
 */
export default function ProfileSettingsPage() {
  const { data, error, isLoading } = useProfile();
  const id = useId();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    if (data?.full_name) setName(data.full_name);
  }, [data?.full_name]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    setNotice(undefined);
    if (name.trim().length < 2) return setProblem("Enter your full name.");
    setBusy(true);
    try {
      await patchProfile({ body: { full_name: name.trim() } });
      setNotice("Your name is saved.");
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Profile" back={{ href: "/banking/settings", label: "Settings" }} />

      <Panel>
        <PanelHead title="Your details" />
        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refreshAll()} />
        ) : data ? (
          <Facts
            items={[
              { label: "Name", value: data.full_name },
              {
                label: "Email",
                value: (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {data.email}
                    <StatusPill tone={data.email_verified ? "credit" : "caution"}>
                      {data.email_verified ? "Verified" : "Not verified"}
                    </StatusPill>
                  </span>
                ),
              },
              { label: "Account number", value: data.account_number },
              { label: "Customer since", value: formatDate(data.created_at) },
              { label: "Role", value: data.role },
            ]}
          />
        ) : null}
      </Panel>

      <Panel>
        <PanelHead title="Change your name" />
        <form onSubmit={save} noValidate className="flex flex-col gap-4">
          <Field label="Full name" htmlFor={id}>
            <TextInput id={id} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          {problem ? <ErrorState message={problem} /> : null}
          {notice ? (
            <p role="status" className="rounded-btn bg-mint px-4 py-3 text-sm text-credit">
              {notice}
            </p>
          ) : null}
          <Action type="submit" busy={busy} className="self-start">
            Save name
          </Action>
        </form>
      </Panel>

      <Panel>
        <PanelHead title="Email address" />
        <p className="text-sm text-slate">
          The email address is fixed for now. Verify it, or ask support to change
          it, from Security settings.
        </p>
      </Panel>
    </main>
  );
}

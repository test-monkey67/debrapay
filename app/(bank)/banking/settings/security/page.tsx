"use client";

import { useId, useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  Action,
  DigitsInput,
  ErrorState,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  StatusPill,
  TextInput,
} from "@/components/app/ui";
import {
  usePinStatus,
  useProfile,
  useSessions,
  refreshAll,
} from "@/lib/api/hooks";
import {
  changeOwnPassword,
  changePin,
  revokeSession,
  revokeSessionsExceptCurrent,
  setPin,
  statusMfa,
} from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/client";
import { formatDate, formatTime } from "@/lib/bank/format";

/**
 * Security: password, transaction PIN, active sessions and email
 * verification. Every control here calls a documented route.
 *
 * MFA exists in the API but is refused to a customer account (403), so
 * the panel says that instead of offering a switch that cannot work.
 */
export default function SecuritySettingsPage() {
  const sessions = useSessions();
  const pin = usePinStatus();
  const profile = useProfile();
  const ids = {
    current: useId(),
    next: useId(),
    pinCurrent: useId(),
    pinNext: useId(),
    pinPassword: useId(),
  };
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [pinCurrent, setPinCurrent] = useState("");
  const [pinNext, setPinNext] = useState("");
  const [pinPassword, setPinPassword] = useState("");
  const [busy, setBusy] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [mfaNote, setMfaNote] = useState<string>();

  async function run(what: string, action: () => Promise<string>) {
    setBusy(what);
    setProblem(undefined);
    setNotice(undefined);
    try {
      setNotice(await action());
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Security" back={{ href: "/banking/settings", label: "Settings" }} />

      {problem ? <ErrorState message={problem} /> : null}
      {notice ? (
        <p role="status" className="rounded-btn bg-mint px-4 py-3 text-sm text-credit">
          {notice}
        </p>
      ) : null}

      <Panel>
        <PanelHead title="Password" />
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void run("password", async () => {
              const result = await changeOwnPassword({
                body: { current_password: current, new_password: next },
              });
              setCurrent("");
              setNext("");
              return `${result.message} ${result.revoked_other_sessions} other session(s) were signed out.`;
            });
          }}
        >
          <Field label="Current password" htmlFor={ids.current}>
            <TextInput
              id={ids.current}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </Field>
          <Field label="New password" htmlFor={ids.next} hint="At least 12 characters.">
            <TextInput
              id={ids.next}
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </Field>
          <Action type="submit" busy={busy === "password"} className="self-start">
            Change password
          </Action>
        </form>
      </Panel>

      <Panel>
        <PanelHead title="Transaction PIN" />
        {pin.isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : (
          <>
            <p className="mb-4 flex items-center gap-2 text-sm text-slate">
              <ShieldCheck aria-hidden="true" className="size-4" />
              {pin.data?.configured
                ? "A four-digit PIN is set. It authorises transfers and savings movements."
                : "No PIN yet. Set one to send money or move money into savings."}
            </p>
            <form
              noValidate
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void run("pin", async () => {
                  if (!/^\d{4}$/.test(pinNext)) throw new Error("The new PIN must be four digits.");
                  if (pin.data?.configured) {
                    await changePin({
                      body: {
                        current_pin: pinCurrent || null,
                        current_password: pinPassword || null,
                        new_pin: pinNext,
                      },
                    });
                  } else {
                    await setPin({ body: { pin: pinNext, current_password: pinPassword } });
                  }
                  setPinCurrent("");
                  setPinNext("");
                  setPinPassword("");
                  return "Your PIN is saved.";
                });
              }}
            >
              {pin.data?.configured ? (
                <Field label="Current PIN" htmlFor={ids.pinCurrent}>
                  <DigitsInput id={ids.pinCurrent} value={pinCurrent} onChange={setPinCurrent} length={4} />
                </Field>
              ) : null}
              <Field label="New PIN" htmlFor={ids.pinNext} hint="Four digits.">
                <DigitsInput id={ids.pinNext} value={pinNext} onChange={setPinNext} length={4} />
              </Field>
              <Field
                label="Your password"
                htmlFor={ids.pinPassword}
                hint={pin.data?.configured ? "Optional when the current PIN is given." : "Required to set a PIN."}
              >
                <TextInput
                  id={ids.pinPassword}
                  type="password"
                  autoComplete="current-password"
                  value={pinPassword}
                  onChange={(e) => setPinPassword(e.target.value)}
                />
              </Field>
              <Action type="submit" busy={busy === "pin"} className="self-start">
                {pin.data?.configured ? "Change PIN" : "Set PIN"}
              </Action>
            </form>
          </>
        )}
      </Panel>

      <Panel>
        <PanelHead
          title="Where you are signed in"
          action={
            <Action
              size="sm"
              tone="outline"
              busy={busy === "others"}
              onClick={() =>
                void run("others", async () => {
                  const result = await revokeSessionsExceptCurrent();
                  return `${result.revoked_count} other session(s) signed out.`;
                })
              }
            >
              Sign out others
            </Action>
          }
        />
        {sessions.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <ul className="divide-y divide-line">
            {(sessions.data?.sessions ?? []).map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <span>
                  <span className="flex items-center gap-2 font-medium">
                    Signed in {formatDate(session.created_at)} at {formatTime(session.created_at)}
                    {session.is_current ? <StatusPill tone="credit">This device</StatusPill> : null}
                  </span>
                  <span className="block text-sm text-slate">
                    Expires {formatDate(session.expires_at)} at {formatTime(session.expires_at)}
                  </span>
                </span>
                {session.is_current ? null : (
                  <Action
                    size="sm"
                    tone="quiet"
                    busy={busy === session.id}
                    onClick={() =>
                      void run(session.id, async () => {
                        await revokeSession({ session_id: session.id });
                        return "That session is signed out.";
                      })
                    }
                  >
                    Sign out
                  </Action>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHead title="Two-factor authentication" />
        <p className="text-sm text-slate">
          {mfaNote ??
            "Two-factor authentication is enforced for administrator accounts. It is not offered to customer accounts in this release."}
        </p>
        <div className="mt-3">
          <Action
            size="sm"
            tone="outline"
            busy={busy === "mfa"}
            onClick={() =>
              void run("mfa", async () => {
                try {
                  const state = await statusMfa();
                  const note = state.enabled
                    ? "Two-factor authentication is on for this account."
                    : "Two-factor authentication is not on for this account.";
                  setMfaNote(note);
                  return note;
                } catch (cause) {
                  const note =
                    (cause as { status?: number })?.status === 403
                      ? "Your account role cannot use two-factor authentication."
                      : errorMessage(cause);
                  setMfaNote(note);
                  throw cause;
                }
              })
            }
          >
            Check status
          </Action>
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Email address" />
        <p className="text-sm text-slate">
          {profile.data?.email}
          {profile.data?.email_verified ? " is verified." : " is not verified yet."}
        </p>
      </Panel>
    </main>
  );
}

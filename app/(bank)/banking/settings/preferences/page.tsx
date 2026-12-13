"use client";

import { useEffect, useId, useState } from "react";
import {
  Action,
  ErrorState,
  Field,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  Skeleton,
  Switch,
} from "@/components/app/ui";
import {
  useNotificationPreferences,
  usePrimaryCurrency,
  refreshAll,
} from "@/lib/api/hooks";
import { patchNotificationPreferences, patchPrimaryCurrency } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/client";

/**
 * Preferences, from the two routes that hold them:
 * `/settings/notifications` (two email switches) and
 * `/settings/primary-currency` (which balance the app shows first).
 */
export default function PreferencesPage() {
  const prefs = useNotificationPreferences();
  const primary = usePrimaryCurrency();
  const id = useId();
  const [alerts, setAlerts] = useState({ transactions: true, security: true });
  const [currency, setCurrency] = useState("EUR");
  const [busy, setBusy] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    if (prefs.data) {
      setAlerts({
        transactions: prefs.data.email_transaction_alerts,
        security: prefs.data.email_security_alerts,
      });
    }
  }, [prefs.data]);

  useEffect(() => {
    if (primary.data) setCurrency(primary.data.primary_currency);
  }, [primary.data]);

  async function saveAlerts(which: "transactions" | "security", value: boolean) {
    setBusy(which);
    setProblem(undefined);
    setNotice(undefined);
    try {
      await patchNotificationPreferences({
        body:
          which === "transactions"
            ? { email_transaction_alerts: value }
            : { email_security_alerts: value },
      });
      setAlerts((current) => ({ ...current, [which]: value }));
      setNotice("Saved.");
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  async function saveCurrency() {
    setBusy("currency");
    setProblem(undefined);
    setNotice(undefined);
    try {
      await patchPrimaryCurrency({ body: { currency } });
      setNotice("Saved.");
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Preferences" back={{ href: "/banking/settings", label: "Settings" }} />

      {problem ? <ErrorState message={problem} /> : null}
      {notice ? (
        <p role="status" className="rounded-btn bg-mint px-4 py-3 text-sm text-credit">
          {notice}
        </p>
      ) : null}

      <Panel>
        <PanelHead title="Email alerts" />
        {prefs.isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : (
          <ul className="divide-y divide-line">
            <li className="flex items-center justify-between gap-4 py-3 first:pt-0">
              <span>
                <span className="block font-medium">Transaction alerts</span>
                <span className="block text-sm text-slate">
                  An email when money moves in or out.
                </span>
              </span>
              <Switch
                label="Transaction alerts"
                checked={alerts.transactions}
                busy={busy === "transactions"}
                onChange={(value) => void saveAlerts("transactions", value)}
              />
            </li>
            <li className="flex items-center justify-between gap-4 py-3 last:pb-0">
              <span>
                <span className="block font-medium">Security alerts</span>
                <span className="block text-sm text-slate">
                  An email for sign-ins and password changes.
                </span>
              </span>
              <Switch
                label="Security alerts"
                checked={alerts.security}
                busy={busy === "security"}
                onChange={(value) => void saveAlerts("security", value)}
              />
            </li>
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHead title="Primary currency" />
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Show balances in" htmlFor={id}>
            <Select id={id} value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="EUR">Euro (EUR)</option>
              <option value="USD">US dollar (USD)</option>
            </Select>
          </Field>
          <Action busy={busy === "currency"} onClick={() => void saveCurrency()}>
            Save currency
          </Action>
        </div>
      </Panel>
    </main>
  );
}

"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { Action, ErrorState, Field, Panel, PanelHead, ScreenHeader, Skeleton, StatusPill, TextInput } from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";

type Customer = { id: string; full_name?: string; email?: string; role?: string; status?: string };
type AdminData = { customers?: Customer[]; reconciliation?: unknown; reversals?: unknown[] };

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    setError(undefined);
    try {
      const [customers, reconciliation, reversals] = await Promise.all([
        api.get<unknown>("/admin/customers"),
        api.get<unknown>("/admin/ledger-reconciliation"),
        api.get<unknown>("/admin/reversal-requests"),
      ]);
      setData({
        customers: Array.isArray(customers) ? customers as Customer[] : ((customers as { data?: Customer[] })?.data ?? []),
        reconciliation,
        reversals: Array.isArray(reversals) ? reversals : ((reversals as { data?: unknown[] })?.data ?? []),
      });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const customers = (data?.customers ?? []).filter((customer) =>
    `${customer.full_name ?? ""} ${customer.email ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Admin dashboard" />
      <Panel>
        <PanelHead
          title="Operator workspace"
          action={<StatusPill tone="info"><ShieldCheck aria-hidden="true" data-icon="inline-start" /> Backend authorization required</StatusPill>}
        />
        <p className="measure-tight text-sm text-slate">This surface only reads the verified admin routes supplied in the handoff. Mutating actions stay disabled until their request and MFA contracts are confirmed.</p>
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <Field label="Customer search" htmlFor="admin-search">
            <TextInput id="admin-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or email" />
          </Field>
          <Action onClick={() => void load()} busy={busy} icon={<RefreshCw aria-hidden="true" data-icon="inline-start" />}>Load verified data</Action>
        </div>
      </Panel>

      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!data && !error ? <Panel><Skeleton className="h-24 w-full" /></Panel> : null}
      {data ? (
        <div className="grid gap-6 xl:grid-cols-3">
          <Panel>
            <PanelHead title="Customers" />
            {customers.length ? <ul className="flex flex-col divide-y divide-line">{customers.map((customer) => <li key={customer.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><span className="min-w-0"><span className="block truncate font-medium">{customer.full_name ?? customer.id}</span><span className="block truncate text-sm text-slate">{customer.email ?? "No email returned"}</span></span><StatusPill tone={customer.status === "active" ? "credit" : "neutral"}>{customer.status ?? customer.role ?? "—"}</StatusPill></li>)}</ul> : <p className="text-sm text-slate">No customers matched.</p>}
          </Panel>
          <Panel>
            <PanelHead title="Ledger reconciliation" />
            <pre className="overflow-auto rounded-btn bg-canvas p-4 text-xs text-slate">{JSON.stringify(data.reconciliation, null, 2)}</pre>
          </Panel>
          <Panel>
            <PanelHead title="Reversal requests" />
            {data.reversals?.length ? <p className="flex items-start gap-3 text-sm text-caution"><AlertTriangle aria-hidden="true" className="size-5 shrink-0" />{data.reversals.length} request(s) require review.</p> : <p className="flex items-start gap-3 text-sm text-credit"><CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />No reversal requests returned.</p>}
          </Panel>
        </div>
      ) : null}
    </main>
  );
}

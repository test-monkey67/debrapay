"use client";

import { useState } from "react";
import { CheckCheck } from "lucide-react";
import {
  Action,
  EmptyState,
  ErrorState,
  Panel,
  PanelHead,
  ScreenHeader,
  Segmented,
  Skeleton,
  StatusPill,
} from "@/components/app/ui";
import { useNotifications, refreshAll } from "@/lib/api/hooks";
import {
  markAllCustomerNotificationsRead,
  markCustomerNotificationRead,
} from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/client";
import { relativeTime } from "@/lib/bank/format";

/**
 * Notifications, from `GET /v1/notifications`, with the three read routes
 * the API documents: one, a chosen set, and all.
 */
export default function NotificationsPage() {
  const [view, setView] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const { data, error, isLoading } = useNotifications(view === "unread");

  const rows = data?.data ?? [];
  const unread = data?.unreadCount ?? 0;

  async function readOne(id: string) {
    setBusy(id);
    setProblem(undefined);
    try {
      await markCustomerNotificationRead({ notification_id: id });
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  async function readAll() {
    setBusy("all");
    setProblem(undefined);
    try {
      await markAllCustomerNotificationsRead();
      await refreshAll();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Notifications" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Segmented
          label="Which notifications"
          value={view}
          onChange={setView}
          items={[
            { value: "all", label: "All" },
            { value: "unread", label: "Unread", count: unread },
          ]}
        />
        <Action
          size="sm"
          tone="outline"
          busy={busy === "all"}
          onClick={() => void readAll()}
          icon={<CheckCheck aria-hidden="true" className="size-4" data-icon="inline-start" />}
        >
          Mark all read
        </Action>
      </div>

      {problem ? <ErrorState message={problem} /> : null}

      <Panel>
        <PanelHead title={view === "unread" ? "Unread" : "All notifications"} />
        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refreshAll()} />
        ) : rows.length === 0 ? (
          <EmptyState
            word="Quiet"
            title="Nothing new"
            body="Payments in and out, deposits and security events arrive here."
          />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {row.title}
                    {row.readAt ? null : <StatusPill tone="info">New</StatusPill>}
                  </p>
                  <p className="mt-1 text-sm text-slate">{row.message}</p>
                  <p className="mt-1 text-sm text-slate">
                    {relativeTime(row.createdAt)} · {label(row.eventType)}
                  </p>
                </div>
                {row.readAt ? null : (
                  <Action
                    size="sm"
                    tone="quiet"
                    busy={busy === row.id}
                    onClick={() => void readOne(row.id)}
                  >
                    Mark read
                  </Action>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </main>
  );
}

function label(event: string) {
  return event.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

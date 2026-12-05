"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Bell,
  Check,
  Clock,
  CreditCard,
  FileText,
  PiggyBank,
  RotateCcw,
  Send,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/app/toast";
import {
  Action,
  EmptyState,
  ErrorState,
  Panel,
  ScreenHeader,
  Segmented,
  Skeleton,
  TextLink,
} from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";
import { dayHeading, lisbonDay, relativeTime } from "@/lib/bank/format";
import {
  fetchNotificationPage,
  refreshAll,
  useNotifications,
  useUnreadCount,
} from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import type { AppNotification, NotificationKind } from "@/lib/bank/types";

/**
 * Notifications.
 *
 * Two views of one list: everything, or only what has not been read,
 * which is the view people actually want when the dot on the bell has
 * just sent them here. Nothing arrives here that is not also visible
 * somewhere else in the app, so a notification is a pointer, not a
 * record: reading one takes you to the thing it is about.
 */
export default function NotificationsPage() {
  const toast = useToast();
  const t = useT();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { data, error, mutate } = useNotifications(unreadOnly);
  const { data: counts } = useUnreadCount();

  const [older, setOlder] = useState<AppNotification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string>();
  const [busyAll, setBusyAll] = useState(false);

  useEffect(() => {
    setOlder([]);
    setCursor(data?.nextCursor ?? null);
    setMoreError(undefined);
  }, [data]);

  const rows = [...(data?.data ?? []), ...older];
  const unread = counts?.count ?? 0;

  async function loadMore() {
    if (!cursor) return;
    setLoadingMore(true);
    setMoreError(undefined);
    try {
      const page = await fetchNotificationPage(cursor, unreadOnly);
      setOlder((prev) => [...prev, ...page.data]);
      setCursor(page.nextCursor);
    } catch (e) {
      setMoreError(errorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }

  async function markAll() {
    setBusyAll(true);
    try {
      await api.post("/v1/notifications/read", { all: true });
      await refreshAll();
      toast.success(
        t("bank.notifs.allCaughtUp"),
        t("bank.notifs.allCaughtUpBody"),
      );
    } catch (e) {
      toast.error(t("bank.notifs.markAllError"), errorMessage(e));
    } finally {
      setBusyAll(false);
    }
  }

  const days = groupByDay(rows);

  return (
    <>
      <ScreenHeader
        label={t("nav.notifications")}
        actions={
          unread ? (
            <Action
              tone="outline"
              busy={busyAll}
              onClick={markAll}
              icon={
                <Check
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={1.75}
                />
              }
            >
              {t("bank.notifs.markAll")}
            </Action>
          ) : undefined
        }
      />

      <Segmented
        label={t("bank.notifs.which")}
        value={unreadOnly ? "unread" : "all"}
        items={[
          { value: "all", label: t("bank.notifs.everything") },
          { value: "unread", label: t("bank.notifs.unread"), count: unread || undefined },
        ]}
        onChange={(value) => setUnreadOnly(value === "unread")}
      />

      {error ? (
        <ErrorState
          message={t("bank.notifs.loadError")}
          onRetry={() => mutate()}
        />
      ) : null}

      {!data ? (
        error ? null : (
          <Panel>
            <NotificationsSkeleton />
          </Panel>
        )
      ) : rows.length ? (
        <>
          {days.map(([day, list]) => (
            <Panel key={day}>
              <p className="mb-5 text-sm font-medium text-slate">
                {dayHeading(day)}
              </p>
              <ul className="flex flex-col divide-y divide-line">
                {list.map((notification) => (
                  <Row key={notification.id} notification={notification} />
                ))}
              </ul>
            </Panel>
          ))}

          {moreError ? (
            <ErrorState message={moreError} onRetry={loadMore} />
          ) : null}
          {cursor ? (
            <div className="flex justify-center">
              <Action tone="outline" busy={loadingMore} onClick={loadMore}>
                {t("bank.txns.showOlder")}
              </Action>
            </div>
          ) : null}
        </>
      ) : (
        <Panel>
          <EmptyState
            word={unreadOnly ? t("bank.notifs.wordRead") : t("bank.notifs.wordQuiet")}
            title={unreadOnly ? t("bank.notifs.nothingUnread") : t("bank.notifs.nothingYet")}
            body={
              unreadOnly
                ? t("bank.notifs.nothingUnreadBody")
                : t("bank.notifs.nothingYetBody")
            }
            action={
              unreadOnly ? (
                <Action tone="outline" onClick={() => setUnreadOnly(false)}>
                  {t("bank.notifs.seeEverything")}
                </Action>
              ) : (
                <TextLink href="/banking">{t("bank.notifs.backToAccounts")}</TextLink>
              )
            }
          />
        </Panel>
      )}

      <p className="flex items-start gap-3 px-1 text-sm text-slate">
        <Bell
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0"
          strokeWidth={1.75}
        />
        <span className="measure-tight">
          {t("bank.notifs.deliveryIntro")}
          <TextLink href="/banking/settings/preferences">
            {t("bank.notifs.settingsLink")}
          </TextLink>
          {t("bank.notifs.deliveryOutro")}
        </span>
      </p>
    </>
  );
}

/* ---- A row ------------------------------------------------------------- */

/**
 * Reading a notification is not a separate action: it is what opening it
 * means. So the row marks itself read on the way out, whether or not it
 * has somewhere to go, and the count on the bell follows.
 */
function Row({ notification }: { notification: AppNotification }) {
  const t = useT();
  const { icon: Icon, tint } = look(notification.kind);
  const unread = !notification.readAt;

  async function seen() {
    if (!unread) return;
    try {
      await api.post("/v1/notifications/read", { ids: [notification.id] });
      await refreshAll();
    } catch {
      // Reading it failed; the notification stays unread and will be
      // offered again. Nothing to say about it.
    }
  }

  const body = (
    <>
      <span
        aria-hidden="true"
        className={`grid size-11 shrink-0 place-items-center rounded-full ${tint}`}
      >
        <Icon className="size-5 text-ink-soft" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block ${unread ? "font-medium" : "font-normal"}`}>
          {notification.title}
        </span>
        <span className="block text-sm text-slate">{notification.body}</span>
        <span className="mt-1 block text-sm text-slate">
          {relativeTime(notification.createdAt)}
        </span>
      </span>
      {unread ? (
        <span
          className="size-2.5 shrink-0 rounded-full bg-accent"
          aria-hidden="true"
        />
      ) : null}
    </>
  );

  return (
    <li>
      {notification.href ? (
        <Link
          href={notification.href}
          onClick={seen}
          className="flex items-center gap-4 rounded-btn py-4 transition-colors hover:bg-canvas"
        >
          {body}
          <span className="sr-only">
            {unread ? `${t("bank.notifs.srUnread")} ` : ""}
            {t("bank.notifs.srOpens")}
          </span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={seen}
          className="flex w-full items-center gap-4 rounded-btn py-4 text-left transition-colors hover:bg-canvas"
        >
          {body}
          {unread ? <span className="sr-only">{t("bank.notifs.unread")}</span> : null}
        </button>
      )}
    </li>
  );
}

/* ---- Shared ------------------------------------------------------------ */

const looks: Record<NotificationKind, { icon: LucideIcon; tint: string }> = {
  payment_in: { icon: ArrowDownLeft, tint: "bg-mint" },
  payment_out: { icon: ArrowUpRight, tint: "bg-sky" },
  payment_held: { icon: Clock, tint: "bg-butter" },
  payment_released: { icon: Send, tint: "bg-sky" },
  payment_returned: { icon: RotateCcw, tint: "bg-blush" },
  card: { icon: CreditCard, tint: "bg-lilac" },
  security: { icon: ShieldCheck, tint: "bg-blush" },
  savings: { icon: PiggyBank, tint: "bg-mint" },
  statement: { icon: FileText, tint: "bg-canvas" },
  cheque: { icon: Banknote, tint: "bg-butter" },
};

function look(kind: NotificationKind) {
  return looks[kind] ?? looks.statement;
}

/** Newest first, gathered under the day they happened. */
function groupByDay(rows: AppNotification[]): [string, AppNotification[]][] {
  const days = new Map<string, AppNotification[]>();
  for (const notification of rows) {
    const day = lisbonDay(notification.createdAt);
    const list = days.get(day) ?? [];
    list.push(notification);
    days.set(day, list);
  }
  return [...days.entries()];
}

function NotificationsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3 w-72 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

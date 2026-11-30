"use client";

import useSWR, { mutate, type SWRConfiguration } from "swr";
import { fetcher } from "./client";
import type { Page } from "./types";
import type {
  Account,
  AppNotification,
  Card,
  Cheque,
  Customer,
  DirectDebit,
  FixedSaving,
  Payee,
  Payment,
  Pot,
  Preferences,
  SavingsProduct,
  SpendingInsight,
  StandingOrder,
  Statement,
  StatementDetail,
  Transaction,
  Withdrawal,
} from "./types";
import type {
  Conversion,
  CryptoDeposit,
  CryptoMethod,
  CurrencyBalancesDocument,
  KycDocument,
  KycState,
  PrimaryCurrency,
  PrimaryCurrencyDocument,
  ProfileDocument,
  SessionList,
  AuthMeDocument,
} from "./trust";
import {
  DASHBOARD_ROUTES,
  ShapeError,
  asList,
  toAccounts,
  toCustomer,
  toKyc,
  toPots,
  toNotificationPage,
  toPrimaryCurrency,
  toSpending,
  toTransactionPage,
  toUnreadCount,
} from "./trust";

/**
 * One hook per resource, keyed by its path. Money screens are read far
 * more than they are written, so each write revalidates everything
 * rather than trying to guess which lists it touched: a payment moves a
 * balance, adds a transaction and a notification, and possibly a hold.
 */

type List<T> = { data: T[] };

const config: SWRConfiguration = {
  revalidateOnFocus: true,
  // Balances are live money; a tab left open overnight should not show
  // yesterday's figure when it is brought back.
  focusThrottleInterval: 15_000,
  shouldRetryOnError: false,
};

function use<T>(path: string | null, extra?: SWRConfiguration<T>) {
  return useSWR<T>(path, fetcher, { ...config, ...extra });
}

/**
 * A read whose document is not the shape the screen reads. The mapper is
 * the only place the service's field names meet the screen's; every other
 * caller sees the UI type.
 */
function useMapped<T, R>(
  path: string,
  map: (doc: T) => R,
  extra?: SWRConfiguration<R>,
) {
  return useSWR<R>(path, async (key: string) => map(await fetcher<T>(key)), {
    ...config,
    ...extra,
  });
}

/**
 * Wraps an adapter so a document it cannot read is reported before it
 * becomes the screen's error state. The message names a route and a field,
 * never a value, so it is safe in a console.
 */
function guarded<T, R>(map: (doc: T) => R) {
  return (doc: T): R => {
    try {
      return map(doc);
    } catch (error) {
      if (error instanceof ShapeError) console.warn(`[trust] ${error.message}`);
      throw error;
    }
  };
}

export const refreshAll = () => mutate(() => true);

/** Forget everything without asking again, for signing out. */
export const clearCache = () =>
  mutate(() => true, undefined, { revalidate: false });

export const useMe = () =>
  useMapped<AuthMeDocument, Customer>("/v1/me", toCustomer);
/**
 * The customer as the profile screen needs them: `/profile` is the only
 * document carrying `email_verified` and `created_at`.
 */
export const useProfile = () =>
  useMapped<ProfileDocument, Customer>("/profile", toCustomer);
export const usePreferences = () => use<Preferences>("/v1/me/preferences");
export const useDevices = () => use<SessionList>("/v1/me/devices");

/**
 * The customer's accounts, from `GET /v1/accounts`. The service returns a
 * `data` list whose rows carry an account number and a balance; it has no
 * IBAN, so `toAccounts` leaves those fields empty.
 */
export const useAccounts = () =>
  useMapped<unknown, List<Account>>(
    DASHBOARD_ROUTES.account,
    guarded(toAccounts),
  );
export const useAccount = (id: string) => use<Account>(`/v1/accounts/${id}`);

/**
 * The dashboard ledger, from `GET /v1/transactions`. It takes a page size
 * and a cursor; a direction is applied here because the route does not
 * filter on one. Anything else — a search, a category, a date range — is a
 * filter the service has not been shown to support, and answering it with
 * an unfiltered list would be a screen that says "Groceries" over rows
 * that are not. Those calls still go out and are reported if unanswered.
 */
const LEDGER_PARAMS = new Set(["limit", "direction", "cursor"]);

export function useTransactions(
  params: Record<string, string | undefined> = {},
) {
  const given = Object.entries(params).filter((entry): entry is [string, string] =>
    Boolean(entry[1]),
  );
  const supported = given.every(([key]) => LEDGER_PARAMS.has(key));
  const direction =
    params.direction === "in" || params.direction === "out"
      ? params.direction
      : undefined;
  const limit = Number(params.limit) > 0 ? Number(params.limit) : undefined;

  const query = new URLSearchParams(given).toString();
  const service = new URLSearchParams();
  if (limit) service.set("limit", String(limit));
  if (params.cursor) service.set("cursor", params.cursor);
  const serviceQuery = service.toString();

  const path = supported
    ? `${DASHBOARD_ROUTES.ledger}${serviceQuery ? `?${serviceQuery}` : ""}`
    : `/v1/transactions${query ? `?${query}` : ""}`;

  return useSWR<Page<Transaction>>(
    path,
    async (key: string) =>
      supported
        ? guarded((doc: unknown) =>
            toTransactionPage(doc, { limit, direction }),
          )(await fetcher<unknown>(key))
        : fetcher<Page<Transaction>>(key),
    config,
  );
}
export const useTransaction = (id: string) =>
  use<Transaction>(`/v1/transactions/${id}`);
export const useSpending = (month: string, accountId?: string) =>
  useMapped<unknown, SpendingInsight>(
    `/v1/insights/spending?month=${month}${accountId ? `&accountId=${accountId}` : ""}`,
    guarded(toSpending),
  );

/**
 * People already paid. Nothing writes to this list directly any more:
 * the Send screen types the details on the form, and the server keeps a
 * payee from them, so this is only ever read, for "send again".
 */
export const usePayees = () => use<List<Payee>>("/v1/payees");
/**
 * One-off payments. The list is only ever asked for by state now — a
 * payment that is still being checked, or one waiting for a date — since
 * a completed payment is a row in the account rather than a screen of its
 * own.
 */
export const usePayments = (status?: string) =>
  use<Page<Payment>>(`/v1/payments${status ? `?status=${status}` : ""}`);
export const useStandingOrders = () =>
  use<List<StandingOrder>>("/v1/standing-orders");
export const useDirectDebits = () =>
  use<List<DirectDebit>>("/v1/direct-debits");

export const useCards = () => use<List<Card>>("/v1/cards");

export const usePots = () =>
  useMapped<unknown, List<Pot>>(DASHBOARD_ROUTES.pots, guarded(toPots));
export const usePot = (id: string) => use<Pot>(`/v1/pots/${id}`);
export const useProducts = () =>
  use<List<SavingsProduct>>("/v1/savings/products");
export const useFixedSavings = () =>
  use<List<FixedSaving>>("/v1/savings/fixed");
export const useFixedSaving = (id: string) =>
  use<FixedSaving>(`/v1/savings/fixed/${id}`);
export const useWithdrawals = () => use<List<Withdrawal>>("/v1/withdrawals");
export const useWithdrawal = (id: string) =>
  use<Withdrawal>(`/v1/withdrawals/${id}`);
export const useCheques = () =>
  use<List<Cheque>>("/v1/cheques", {
    refreshInterval: (data?: List<Cheque>) =>
      data?.data.some((c) => c.status === "submitted") ? 15_000 : 0,
  });

export const useStatements = (accountId?: string) =>
  use<List<Statement>>(
    `/v1/statements${accountId ? `?accountId=${accountId}` : ""}`,
  );
export const useStatement = (id: string) =>
  use<StatementDetail>(`/v1/statements/${id}`);

/**
 * The notification list, read from the service's `/notifications`.
 *
 * The key is an array, not the path: the unread badge below reads the very
 * same route and reduces it to a count, and two hooks that share a string
 * key share one cache entry, so each would be handed the other's shape.
 */
export const useNotifications = (unread = false) =>
  useSWR<Page<AppNotification>>(
    ["notifications:list", unread],
    async () =>
      guarded((doc: unknown) =>
        toNotificationPage(doc, { unreadOnly: unread }),
      )(await fetcher<unknown>(DASHBOARD_ROUTES.notifications)),
    config,
  );

/** The next page of the list, for "show older". `cursor` is a page number. */
export async function fetchNotificationPage(
  cursor: string,
  unread = false,
): Promise<Page<AppNotification>> {
  const doc = await fetcher<unknown>(
    `${DASHBOARD_ROUTES.notifications}?page=${encodeURIComponent(cursor)}`,
  );
  return guarded((d: unknown) =>
    toNotificationPage(d, { unreadOnly: unread }),
  )(doc);
}
/**
 * The one number the chrome polls, from the service's unread-count route.
 * The three places that show it share one request between them.
 */
export const useUnreadCount = () =>
  useMapped<unknown, { count: number }>(
    DASHBOARD_ROUTES.unreadCount,
    guarded(toUnreadCount),
    { refreshInterval: 30_000 },
  );

/* ---- Trust service routes ----------------------------------------------
   The routes the backend handoff names but the app had no screen for. They
   are asked for under their flat Trust names, because there is no existing
   screen whose versioned name has to keep working. See lib/bank/trust.ts
   for the shapes and the caveat that goes with each.
   ------------------------------------------------------------------------ */

/**
 * A read whose list envelope the handoff does not pin down. `items` is the
 * list whichever of the plausible shapes arrived, so a screen never has to
 * branch on the wrapper.
 */
function useList<T>(path: string) {
  const result = useSWR<unknown>(path, fetcher, config);
  return { ...result, items: asList<T>(result.data) };
}

export const useKyc = () =>
  useMapped<KycDocument, KycState>("/kyc/status", toKyc);

export const useCryptoMethods = () =>
  useList<CryptoMethod>("/crypto-deposits/methods");
export const useCryptoDeposits = () =>
  useList<CryptoDeposit>("/crypto-deposits");

export const useCurrencyBalances = () => {
  const result = use<CurrencyBalancesDocument>("/currency/balances");
  return { ...result, items: result.data?.balances ?? [] };
};
export const useConversions = () => useList<Conversion>("/currency/conversions");
export const usePrimaryCurrency = () =>
  useMapped<PrimaryCurrencyDocument, PrimaryCurrency>(
    "/settings/primary-currency",
    toPrimaryCurrency,
  );

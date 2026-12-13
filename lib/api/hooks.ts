"use client";

import useSWR, { mutate, type SWRConfiguration } from "swr";
import * as API from "./endpoints";
import type * as S from "./schema";

/**
 * Read hooks, one per screen question. Every hook calls a generated
 * function, so a field the screen reads is a field the API documents.
 *
 * Reads are keyed by what they ask for, not by the route: two screens that
 * ask the same question share one request and one cache entry.
 */

const config: SWRConfiguration = {
  revalidateOnFocus: true,
  focusThrottleInterval: 15_000,
  shouldRetryOnError: false,
};

function use<T>(key: string | null, load: () => Promise<T>, extra?: SWRConfiguration<T>) {
  return useSWR<T>(key, load, { ...config, ...extra });
}

/** Revalidate everything after a write: a payment moves several documents. */
export const refreshAll = () => mutate(() => true);

/** Forget everything without asking again, for signing out. */
export const clearCache = () => mutate(() => true, undefined, { revalidate: false });

/* ---- Identity ---------------------------------------------------------- */

export const useMe = () => use("me", () => API.me());
export const useProfile = () => use("profile", () => API.getProfile());
export const useSessions = () => use("sessions", () => API.getSessions());
export const useNotificationPreferences = () =>
  use("notification-preferences", () => API.getNotificationPreferences());
export const usePinStatus = () => use("pin-status", () => API.getPinStatus());
export const useKyc = () => use("kyc", () => API.getKycStatus());

/* ---- Money ------------------------------------------------------------- */

export const useAccounts = () => use("accounts", () => API.getV1Accounts());
export const useAccount = () => use("account", () => API.getAccount());
export const useTransactions = (limit = 25, cursor?: string) =>
  use(`transactions:${limit}:${cursor ?? ""}`, () =>
    API.getV1Transactions({ limit, cursor }),
  );
export const useSpending = (month?: string) =>
  use(`spending:${month ?? "current"}`, () => API.getV1InsightsSpending({ month }));
export const usePayments = () => use("payments", () => API.getV1Payments({}));
export const useTransfers = (page = 1) =>
  use(`transfers:${page}`, () => API.transferHistory({ page, page_size: 20 }));
export const useCurrencyBalances = () =>
  use("currency-balances", () => API.currencyBalances());
export const usePrimaryCurrency = () =>
  use("primary-currency", () => API.getPrimaryCurrency());
export const useConversions = (page = 1) =>
  use(`conversions:${page}`, () => API.currencyConversionHistory({ page, page_size: 20 }));
export const useFxRate = () => use("fx-rate", () => API.adminGetFxRate());

/* ---- Savings ----------------------------------------------------------- */

export const useSavingsGoals = () => use("savings-goals", () => API.getV1Savings());
export const useSavingsGoal = (id: string) =>
  use(id ? `savings-goal:${id}` : null, () => API.getV1SavingsGoalId({ goal_id: id }));
export const useSavingsMovements = (id: string) =>
  use(id ? `savings-movements:${id}` : null, () =>
    API.getV1SavingsGoalIdTransactions({ goal_id: id, limit: 50 }),
  );

/* ---- Notifications ----------------------------------------------------- */

export const useNotifications = (unreadOnly = false) =>
  use(`notifications:${unreadOnly}`, () =>
    API.getV1Notifications({ limit: 50, unread_only: unreadOnly }),
  );
export const useUnreadCount = () =>
  use("unread-count", () => API.getV1NotificationsUnreadCount(), {
    refreshInterval: 30_000,
  });

/* ---- Statements -------------------------------------------------------- */

export const useStatementPeriods = () =>
  use("statement-periods", () => API.getV1Statements({}));
export const useAccountStatement = (from?: string, to?: string, page = 1) =>
  use(`statement:${from ?? ""}:${to ?? ""}:${page}`, () =>
    API.getV1AccountStatement({ from_date: from, to_date: to, page, page_size: 25 }),
  );

/* ---- Crypto ------------------------------------------------------------ */

export const useCryptoMethods = () =>
  use("crypto-methods", () => API.listEnabledCryptoDepositMethods());
export const useCryptoDeposits = () =>
  use("crypto-deposits", () => API.listYourCryptoDeposits({ page: 1, page_size: 50 }));

/* ---- Features the API says are not built yet --------------------------- */

export type FeatureDocument = {
  data?: unknown[];
  featureEnabled?: boolean;
  status?: string;
  message?: string;
};

const feature = (key: string, load: () => Promise<FeatureDocument>) =>
  use(key, load);

export const useCardsFeature = () => feature("feature:cards", () => API.getV1Cards() as Promise<FeatureDocument>);
export const usePotsFeature = () => feature("feature:pots", () => API.getV1Pots() as Promise<FeatureDocument>);
export const useStandingOrdersFeature = () =>
  feature("feature:standing-orders", () => API.getV1StandingOrders() as Promise<FeatureDocument>);
export const useDirectDebitsFeature = () =>
  feature("feature:direct-debits", () => API.getV1DirectDebits() as Promise<FeatureDocument>);

/* ---- Admin ------------------------------------------------------------- */

export const useAdminDashboard = () =>
  use("admin:dashboard", () => API.getAdminDashboard());
export const useAdminCustomers = (page = 1, pageSize = 25) =>
  use(`admin:customers:${page}:${pageSize}`, () =>
    API.listCustomers({ page, page_size: pageSize }),
  );
export const useAdminCustomer = (id: string) =>
  use(id ? `admin:customer:${id}` : null, () => API.getCustomer({ user_id: id }));
export const useAdminAdmins = (page = 1) =>
  use(`admin:admins:${page}`, () =>
    API.listAdministratorAccountsSuperadminOnly({ page, page_size: 25 }),
  );
export const useAdminAuditLogs = (page = 1) =>
  use(`admin:audit:${page}`, () => API.listAuditLogs({ page, page_size: 25 }));
export const useAdminTransactions = (page = 1, accountNumber?: string) =>
  use(`admin:transactions:${page}:${accountNumber ?? ""}`, () =>
    API.listAdminTransactions({
      page,
      page_size: 25,
      account_number: accountNumber || undefined,
    }),
  );
export const useAdminReversals = (page = 1) =>
  use(`admin:reversals:${page}`, () =>
    API.getReversalRequests({ page, page_size: 25 }),
  );
export const useAdminReconciliation = () =>
  use("admin:reconciliation", () => API.runAReadOnlyLedgerIntegrityCheck());
export const useAdminAdjustments = (page = 1) =>
  use(`admin:adjustments:${page}`, () =>
    API.listAdminBalanceAdjustments({ page, page_size: 25 }),
  );
export const useAdminNotifications = (unreadOnly = false) =>
  use(`admin:notifications:${unreadOnly}`, () =>
    API.listDashboardNotificationsForTheSignedInAdmin({ unread_only: unreadOnly }),
  );
export const useAdminKyc = (status?: string, page = 1) =>
  use(`admin:kyc:${status ?? ""}:${page}`, () =>
    API.adminListKycSubmissions({
      status: status as "pending_review" | "approved" | "rejected" | undefined,
      page,
      page_size: 25,
    }),
  );
export const useAdminCryptoDeposits = (status?: string, page = 1) =>
  use(`admin:crypto-deposits:${status ?? ""}:${page}`, () =>
    API.viewCryptoDepositsAwaitingManualVerification({
      status: status as
        | "awaiting_payment"
        | "pending_review"
        | "approved"
        | "rejected"
        | "cancelled"
        | undefined,
      page,
      page_size: 25,
    }),
  );
export const useAdminCryptoMethods = () =>
  use("admin:crypto-methods", () => API.listCryptoDepositMethodsIncludingDisabledMethods());
export const useMailerTemplates = () =>
  use("admin:templates", () => API.listTemplates({}));
export const useMailerCampaigns = (page = 1) =>
  use(`admin:campaigns:${page}`, () => API.listCampaigns({ page, page_size: 25 }));
export const useMailerRecipients = (q: string) =>
  use(`admin:recipients:${q}`, () => API.searchRecipients({ q, page_size: 25 }));

export type { S };

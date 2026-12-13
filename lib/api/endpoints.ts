/**
 * Every operation the live DebraPay API documents, one function each.
 *
 * 136 operations. Generated from scripts/openapi.json; do not edit by
 * hand. Run `node scripts/generate-api.mjs` after the API changes.
 */
import type { CallOptions } from "./client";
import { call } from "./client";
import type * as S from "./schema";

export const OPERATION_COUNT = 136;

/* ---- Authentication ------------------------------------------------ */

/** POST /auth/register — Register */
export function register(params: {
  body: S.RegisterRequest;
}, options?: CallOptions) {
  return call<S.RegisterResponse>(
    "POST",
    `/auth/register`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/login — Login */
export function login(params: {
  body: S.LoginRequest;
}, options?: CallOptions) {
  return call<S.LoginResponse>(
    "POST",
    `/auth/login`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/logout — Logout */
export function logout(options?: CallOptions) {
  return call<void>(
    "POST",
    `/auth/logout`,
    {
      ...options,
    },
  );
}

/** GET /auth/me — Me */
export function me(options?: CallOptions) {
  return call<S.MeResponse>(
    "GET",
    `/auth/me`,
    {
      ...options,
    },
  );
}

/** POST /auth/change-password — Change Own Password */
export function changeOwnPassword(params: {
  body: S.ChangePasswordRequest;
}, options?: CallOptions) {
  return call<S.ChangePasswordResponse>(
    "POST",
    `/auth/change-password`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Email verification and recovery ------------------------------------------------ */

/** POST /auth/otp/send — Send Email Verification Otp */
export function sendEmailVerificationOtp(params: {
  body: S.OTPEmailRequest;
}, options?: CallOptions) {
  return call<S.OTPMessageResponse>(
    "POST",
    `/auth/otp/send`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/otp/verify — Verify Email Address */
export function verifyEmailAddress(params: {
  body: S.OTPVerifyRequest;
}, options?: CallOptions) {
  return call<S.OTPVerifyResponse>(
    "POST",
    `/auth/otp/verify`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/password-reset/request — Request Password Reset */
export function requestPasswordReset(params: {
  body: S.OTPEmailRequest;
}, options?: CallOptions) {
  return call<S.OTPMessageResponse>(
    "POST",
    `/auth/password-reset/request`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/password-reset/confirm — Confirm Password Reset Route */
export function confirmPasswordResetRoute(params: {
  body: S.PasswordResetConfirmRequest;
}, options?: CallOptions) {
  return call<S.PasswordResetConfirmResponse>(
    "POST",
    `/auth/password-reset/confirm`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Profile and Settings ------------------------------------------------ */

/** GET /profile — Get Profile */
export function getProfile(options?: CallOptions) {
  return call<S.ProfileResponse>(
    "GET",
    `/profile`,
    {
      ...options,
    },
  );
}

/** PATCH /profile — Patch Profile */
export function patchProfile(params: {
  body: S.ProfileUpdateRequest;
}, options?: CallOptions) {
  return call<S.ProfileResponse>(
    "PATCH",
    `/profile`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /settings/notifications — Get Notification Preferences */
export function getNotificationPreferences(options?: CallOptions) {
  return call<S.NotificationPreferencesResponse>(
    "GET",
    `/settings/notifications`,
    {
      ...options,
    },
  );
}

/** PATCH /settings/notifications — Patch Notification Preferences */
export function patchNotificationPreferences(params: {
  body: S.NotificationPreferencesUpdateRequest;
}, options?: CallOptions) {
  return call<S.NotificationPreferencesResponse>(
    "PATCH",
    `/settings/notifications`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Transaction PIN ------------------------------------------------ */

/** GET /me/pin — Get Pin Status */
export function getPinStatus(options?: CallOptions) {
  return call<S.TransactionPINStatusResponse>(
    "GET",
    `/me/pin`,
    {
      ...options,
    },
  );
}

/** POST /me/pin — Set Pin */
export function setPin(params: {
  body: S.TransactionPINSetRequest;
}, options?: CallOptions) {
  return call<S.TransactionPINStatusResponse>(
    "POST",
    `/me/pin`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** PUT /me/pin — Change Pin */
export function changePin(params: {
  body: S.TransactionPINChangeRequest;
}, options?: CallOptions) {
  return call<S.TransactionPINStatusResponse>(
    "PUT",
    `/me/pin`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Privileged MFA ------------------------------------------------ */

/** GET /auth/mfa/status — Status Mfa */
export function statusMfa(options?: CallOptions) {
  return call<S.MFAStatusResponse>(
    "GET",
    `/auth/mfa/status`,
    {
      ...options,
    },
  );
}

/** POST /auth/mfa/enroll — Enroll Mfa */
export function enrollMfa(options?: CallOptions) {
  return call<S.MFAEnrollmentResponse>(
    "POST",
    `/auth/mfa/enroll`,
    {
      ...options,
    },
  );
}

/** POST /auth/mfa/confirm — Confirm Mfa */
export function confirmMfa(params: {
  body: S.MFACodeRequest;
}, options?: CallOptions) {
  return call<S.MFAConfirmationResponse>(
    "POST",
    `/auth/mfa/confirm`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/mfa/verify — Verify Mfa */
export function verifyMfa(params: {
  body: S.MFACodeRequest;
}, options?: CallOptions) {
  return call<Record<string, unknown>>(
    "POST",
    `/auth/mfa/verify`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/mfa/recovery-codes/regenerate — Regenerate Codes */
export function regenerateCodes(params: {
  body: S.MFACodeRequest;
}, options?: CallOptions) {
  return call<S.MFARecoveryCodesResponse>(
    "POST",
    `/auth/mfa/recovery-codes/regenerate`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /auth/mfa/reset — Reset Factor */
export function resetFactor(params: {
  body: S.MFAResetRequest;
}, options?: CallOptions) {
  return call<S.MFAResetResponse>(
    "POST",
    `/auth/mfa/reset`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Authentication Sessions ------------------------------------------------ */

/** GET /auth/sessions — Get Sessions */
export function getSessions(options?: CallOptions) {
  return call<S.SessionListResponse>(
    "GET",
    `/auth/sessions`,
    {
      ...options,
    },
  );
}

/** POST /auth/sessions/revoke-others — Revoke Sessions Except Current */
export function revokeSessionsExceptCurrent(options?: CallOptions) {
  return call<S.RevokeOthersResponse>(
    "POST",
    `/auth/sessions/revoke-others`,
    {
      ...options,
    },
  );
}

/** DELETE /auth/sessions/{session_id} — Revoke Session */
export function revokeSession(params: {
  session_id: string;
}, options?: CallOptions) {
  return call<void>(
    "DELETE",
    `/auth/sessions/${params.session_id}`,
    {
      ...options,
    },
  );
}

/* ---- Account ------------------------------------------------ */

/** GET /account — Get Account */
export function getAccount(options?: CallOptions) {
  return call<S.AccountResponse>(
    "GET",
    `/account`,
    {
      ...options,
    },
  );
}

/** GET /account/balance — Get Balance */
export function getBalance(options?: CallOptions) {
  return call<S.BalanceResponse>(
    "GET",
    `/account/balance`,
    {
      ...options,
    },
  );
}

/* ---- Dashboard ------------------------------------------------ */

/** GET /accounts — List Dashboard Accounts */
export function listDashboardAccounts(options?: CallOptions) {
  return call<S.DashboardAccountsResponse>(
    "GET",
    `/accounts`,
    {
      ...options,
    },
  );
}

/** GET /transactions — List Dashboard Transactions */
export function listDashboardTransactions(params: {
  cursor?: string;
  limit?: number;
}, options?: CallOptions) {
  return call<S.DashboardTransactionsResponse>(
    "GET",
    `/transactions`,
    {
      query: {
    cursor: params.cursor,
    limit: params.limit,
      },
      ...options,
    },
  );
}

/** GET /v1/accounts — List Dashboard Accounts */
export function getV1Accounts(options?: CallOptions) {
  return call<S.DashboardAccountsResponse>(
    "GET",
    `/v1/accounts`,
    {
      ...options,
    },
  );
}

/** GET /v1/transactions — List Dashboard Transactions */
export function getV1Transactions(params: {
  cursor?: string;
  limit?: number;
}, options?: CallOptions) {
  return call<S.DashboardTransactionsResponse>(
    "GET",
    `/v1/transactions`,
    {
      query: {
    cursor: params.cursor,
    limit: params.limit,
      },
      ...options,
    },
  );
}

/* ---- Dashboard resources ------------------------------------------------ */

/** GET /insights/spending — Spending Insights */
export function spendingInsights(params: {
  month?: string;
  accountId?: string;
}, options?: CallOptions) {
  return call<S.DashboardSpendingResponse>(
    "GET",
    `/insights/spending`,
    {
      query: {
    month: params.month,
    accountId: params.accountId,
      },
      ...options,
    },
  );
}

/** GET /payments — List Payments */
export function listPayments(params: {
  cursor?: string;
  limit?: number;
}, options?: CallOptions) {
  return call<S.DashboardPaymentsResponse>(
    "GET",
    `/payments`,
    {
      query: {
    cursor: params.cursor,
    limit: params.limit,
      },
      ...options,
    },
  );
}

/** GET /pots — List Pots */
export function listPots(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/pots`,
    {
      ...options,
    },
  );
}

/** GET /standing-orders — List Standing Orders */
export function listStandingOrders(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/standing-orders`,
    {
      ...options,
    },
  );
}

/** GET /direct-debits — List Direct Debits */
export function listDirectDebits(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/direct-debits`,
    {
      ...options,
    },
  );
}

/** GET /cards — List Cards */
export function listCards(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/cards`,
    {
      ...options,
    },
  );
}

/** GET /v1/insights/spending — Spending Insights */
export function getV1InsightsSpending(params: {
  month?: string;
  accountId?: string;
}, options?: CallOptions) {
  return call<S.DashboardSpendingResponse>(
    "GET",
    `/v1/insights/spending`,
    {
      query: {
    month: params.month,
    accountId: params.accountId,
      },
      ...options,
    },
  );
}

/** GET /v1/payments — List Payments */
export function getV1Payments(params: {
  cursor?: string;
  limit?: number;
}, options?: CallOptions) {
  return call<S.DashboardPaymentsResponse>(
    "GET",
    `/v1/payments`,
    {
      query: {
    cursor: params.cursor,
    limit: params.limit,
      },
      ...options,
    },
  );
}

/** GET /v1/pots — List Pots */
export function getV1Pots(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/v1/pots`,
    {
      ...options,
    },
  );
}

/** GET /v1/standing-orders — List Standing Orders */
export function getV1StandingOrders(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/v1/standing-orders`,
    {
      ...options,
    },
  );
}

/** GET /v1/direct-debits — List Direct Debits */
export function getV1DirectDebits(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/v1/direct-debits`,
    {
      ...options,
    },
  );
}

/** GET /v1/cards — List Cards */
export function getV1Cards(options?: CallOptions) {
  return call<S.FeatureUnavailableResponse>(
    "GET",
    `/v1/cards`,
    {
      ...options,
    },
  );
}

/* ---- Savings and customer notifications ------------------------------------------------ */

/** GET /savings — List Savings Goals */
export function listSavingsGoals(options?: CallOptions) {
  return call<S.SavingsGoalsResponse>(
    "GET",
    `/savings`,
    {
      ...options,
    },
  );
}

/** POST /savings — Create Savings Goal */
export function createSavingsGoal(params: {
  body: S.SavingsGoalCreateRequest;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "POST",
    `/savings`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /savings/pots — List Savings Pots Compatibility */
export function listSavingsPotsCompatibility(options?: CallOptions) {
  return call<S.SavingsPotsResponse>(
    "GET",
    `/savings/pots`,
    {
      ...options,
    },
  );
}

/** GET /savings/{goal_id} — Get Savings Goal */
export function getSavingsGoal(params: {
  goal_id: string;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "GET",
    `/savings/${params.goal_id}`,
    {
      ...options,
    },
  );
}

/** PATCH /savings/{goal_id} — Update Savings Goal */
export function updateSavingsGoal(params: {
  goal_id: string;
  body: S.SavingsGoalUpdateRequest;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "PATCH",
    `/savings/${params.goal_id}`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /savings/{goal_id}/archive — Archive Savings Goal */
export function archiveSavingsGoal(params: {
  goal_id: string;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "POST",
    `/savings/${params.goal_id}/archive`,
    {
      ...options,
    },
  );
}

/** POST /savings/{goal_id}/contributions — Contribute To Savings Goal */
export function contributeToSavingsGoal(params: {
  goal_id: string;
  idempotencyKey: string;
  body: S.SavingsMovementRequest;
}, options?: CallOptions) {
  return call<S.SavingsMovementResponse>(
    "POST",
    `/savings/${params.goal_id}/contributions`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      body: params.body,
      ...options,
    },
  );
}

/** POST /savings/{goal_id}/withdrawals — Withdraw From Savings Goal */
export function withdrawFromSavingsGoal(params: {
  goal_id: string;
  idempotencyKey: string;
  body: S.SavingsMovementRequest;
}, options?: CallOptions) {
  return call<S.SavingsMovementResponse>(
    "POST",
    `/savings/${params.goal_id}/withdrawals`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      body: params.body,
      ...options,
    },
  );
}

/** GET /savings/{goal_id}/transactions — List Savings Goal Transactions */
export function listSavingsGoalTransactions(params: {
  goal_id: string;
  limit?: number;
  offset?: number;
}, options?: CallOptions) {
  return call<S.SavingsMovementsResponse>(
    "GET",
    `/savings/${params.goal_id}/transactions`,
    {
      query: {
    limit: params.limit,
    offset: params.offset,
      },
      ...options,
    },
  );
}

/** GET /notifications — List Customer Notifications */
export function listCustomerNotifications(params: {
  limit?: number;
  offset?: number;
  unread_only?: boolean;
}, options?: CallOptions) {
  return call<S.CustomerNotificationsResponse>(
    "GET",
    `/notifications`,
    {
      query: {
    limit: params.limit,
    offset: params.offset,
    unread_only: params.unread_only,
      },
      ...options,
    },
  );
}

/** GET /notifications/unread-count — Customer Notification Unread Count */
export function customerNotificationUnreadCount(options?: CallOptions) {
  return call<Record<string, number>>(
    "GET",
    `/notifications/unread-count`,
    {
      ...options,
    },
  );
}

/** PATCH /notifications/{notification_id}/read — Mark Customer Notification Read */
export function markCustomerNotificationRead(params: {
  notification_id: string;
}, options?: CallOptions) {
  return call<S.CustomerNotificationResponse>(
    "PATCH",
    `/notifications/${params.notification_id}/read`,
    {
      ...options,
    },
  );
}

/** POST /notifications/read — Mark Customer Notifications Read */
export function markCustomerNotificationsRead(params: {
  body: S.MarkNotificationsReadRequest;
}, options?: CallOptions) {
  return call<void>(
    "POST",
    `/notifications/read`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /notifications/read-all — Mark All Customer Notifications Read */
export function markAllCustomerNotificationsRead(options?: CallOptions) {
  return call<S.MarkAllNotificationsReadResponse>(
    "POST",
    `/notifications/read-all`,
    {
      ...options,
    },
  );
}

/** GET /v1/savings — List Savings Goals */
export function getV1Savings(options?: CallOptions) {
  return call<S.SavingsGoalsResponse>(
    "GET",
    `/v1/savings`,
    {
      ...options,
    },
  );
}

/** POST /v1/savings — Create Savings Goal */
export function postV1Savings(params: {
  body: S.SavingsGoalCreateRequest;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "POST",
    `/v1/savings`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /v1/savings/pots — List Savings Pots Compatibility */
export function getV1SavingsPots(options?: CallOptions) {
  return call<S.SavingsPotsResponse>(
    "GET",
    `/v1/savings/pots`,
    {
      ...options,
    },
  );
}

/** GET /v1/savings/{goal_id} — Get Savings Goal */
export function getV1SavingsGoalId(params: {
  goal_id: string;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "GET",
    `/v1/savings/${params.goal_id}`,
    {
      ...options,
    },
  );
}

/** PATCH /v1/savings/{goal_id} — Update Savings Goal */
export function patchV1SavingsGoalId(params: {
  goal_id: string;
  body: S.SavingsGoalUpdateRequest;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "PATCH",
    `/v1/savings/${params.goal_id}`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /v1/savings/{goal_id}/archive — Archive Savings Goal */
export function postV1SavingsGoalIdArchive(params: {
  goal_id: string;
}, options?: CallOptions) {
  return call<S.SavingsGoalResponse>(
    "POST",
    `/v1/savings/${params.goal_id}/archive`,
    {
      ...options,
    },
  );
}

/** POST /v1/savings/{goal_id}/contributions — Contribute To Savings Goal */
export function postV1SavingsGoalIdContributions(params: {
  goal_id: string;
  idempotencyKey: string;
  body: S.SavingsMovementRequest;
}, options?: CallOptions) {
  return call<S.SavingsMovementResponse>(
    "POST",
    `/v1/savings/${params.goal_id}/contributions`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      body: params.body,
      ...options,
    },
  );
}

/** POST /v1/savings/{goal_id}/withdrawals — Withdraw From Savings Goal */
export function postV1SavingsGoalIdWithdrawals(params: {
  goal_id: string;
  idempotencyKey: string;
  body: S.SavingsMovementRequest;
}, options?: CallOptions) {
  return call<S.SavingsMovementResponse>(
    "POST",
    `/v1/savings/${params.goal_id}/withdrawals`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      body: params.body,
      ...options,
    },
  );
}

/** GET /v1/savings/{goal_id}/transactions — List Savings Goal Transactions */
export function getV1SavingsGoalIdTransactions(params: {
  goal_id: string;
  limit?: number;
  offset?: number;
}, options?: CallOptions) {
  return call<S.SavingsMovementsResponse>(
    "GET",
    `/v1/savings/${params.goal_id}/transactions`,
    {
      query: {
    limit: params.limit,
    offset: params.offset,
      },
      ...options,
    },
  );
}

/** GET /v1/notifications — List Customer Notifications */
export function getV1Notifications(params: {
  limit?: number;
  offset?: number;
  unread_only?: boolean;
}, options?: CallOptions) {
  return call<S.CustomerNotificationsResponse>(
    "GET",
    `/v1/notifications`,
    {
      query: {
    limit: params.limit,
    offset: params.offset,
    unread_only: params.unread_only,
      },
      ...options,
    },
  );
}

/** GET /v1/notifications/unread-count — Customer Notification Unread Count */
export function getV1NotificationsUnreadCount(options?: CallOptions) {
  return call<Record<string, number>>(
    "GET",
    `/v1/notifications/unread-count`,
    {
      ...options,
    },
  );
}

/** PATCH /v1/notifications/{notification_id}/read — Mark Customer Notification Read */
export function patchV1NotificationsNotificationIdRead(params: {
  notification_id: string;
}, options?: CallOptions) {
  return call<S.CustomerNotificationResponse>(
    "PATCH",
    `/v1/notifications/${params.notification_id}/read`,
    {
      ...options,
    },
  );
}

/** POST /v1/notifications/read — Mark Customer Notifications Read */
export function postV1NotificationsRead(params: {
  body: S.MarkNotificationsReadRequest;
}, options?: CallOptions) {
  return call<void>(
    "POST",
    `/v1/notifications/read`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /v1/notifications/read-all — Mark All Customer Notifications Read */
export function postV1NotificationsReadAll(options?: CallOptions) {
  return call<S.MarkAllNotificationsReadResponse>(
    "POST",
    `/v1/notifications/read-all`,
    {
      ...options,
    },
  );
}

/* ---- Administration ------------------------------------------------ */

/** GET /admin/dashboard — Get Admin Dashboard */
export function getAdminDashboard(options?: CallOptions) {
  return call<S.AdminDashboardResponse>(
    "GET",
    `/admin/dashboard`,
    {
      ...options,
    },
  );
}

/** GET /admin/customers — List Customers */
export function listCustomers(params: {
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.AdminCustomerListResponse>(
    "GET",
    `/admin/customers`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** GET /admin/customers/{user_id} — Get Customer */
export function getCustomer(params: {
  user_id: string;
}, options?: CallOptions) {
  return call<S.AdminCustomerResponse>(
    "GET",
    `/admin/customers/${params.user_id}`,
    {
      ...options,
    },
  );
}

/** DELETE /admin/customers/{user_id} — Deactivate a customer and revoke their active sessions */
export function deactivateACustomerAndRevokeTheirActiveSessions(params: {
  user_id: string;
}, options?: CallOptions) {
  return call<void>(
    "DELETE",
    `/admin/customers/${params.user_id}`,
    {
      ...options,
    },
  );
}

/** GET /admin/admins — List administrator accounts (superadmin only) */
export function listAdministratorAccountsSuperadminOnly(params: {
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.AdminManagedListResponse>(
    "GET",
    `/admin/admins`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** POST /admin/admins — Create an administrator (superadmin only) */
export function createAnAdministratorSuperadminOnly(params: {
  body: S.AdminCreateRequest;
}, options?: CallOptions) {
  return call<S.AdminManagedResponse>(
    "POST",
    `/admin/admins`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** DELETE /admin/admins/{admin_id} — Deactivate an administrator (superadmin only) */
export function deactivateAnAdministratorSuperadminOnly(params: {
  admin_id: string;
}, options?: CallOptions) {
  return call<void>(
    "DELETE",
    `/admin/admins/${params.admin_id}`,
    {
      ...options,
    },
  );
}

/** POST /admin/admins/{admin_id}/activate — Reactivate a previously deactivated administrator (superadmin only) */
export function reactivateAPreviouslyDeactivatedAdministratorSuperadminOnly(params: {
  admin_id: string;
}, options?: CallOptions) {
  return call<S.AdminManagedResponse>(
    "POST",
    `/admin/admins/${params.admin_id}/activate`,
    {
      ...options,
    },
  );
}

/** GET /admin/audit-logs — List Audit Logs */
export function listAuditLogs(params: {
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.AdminAuditLogListResponse>(
    "GET",
    `/admin/audit-logs`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** GET /admin/transactions — List Admin Transactions */
export function listAdminTransactions(params: {
  customer_id?: string;
  account_number?: string;
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.AdminTransactionListResponse>(
    "GET",
    `/admin/transactions`,
    {
      query: {
    customer_id: params.customer_id,
    account_number: params.account_number,
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/* ---- Admin Mailer ------------------------------------------------ */

/** GET /admin/mailer/recipients — Search Recipients */
export function searchRecipients(params: {
  q?: string;
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.MailerRecipientListResponse>(
    "GET",
    `/admin/mailer/recipients`,
    {
      query: {
    q: params.q,
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** GET /admin/mailer/templates — List Templates */
export function listTemplates(params: {
  active_only?: boolean;
}, options?: CallOptions) {
  return call<S.MailerTemplateListResponse>(
    "GET",
    `/admin/mailer/templates`,
    {
      query: {
    active_only: params.active_only,
      },
      ...options,
    },
  );
}

/** POST /admin/mailer/templates — Create Template */
export function createTemplate(params: {
  body: S.MailerTemplateCreateRequest;
}, options?: CallOptions) {
  return call<S.MailerTemplateResponse>(
    "POST",
    `/admin/mailer/templates`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** PATCH /admin/mailer/templates/{template_id} — Update Template */
export function updateTemplate(params: {
  template_id: string;
  body: S.MailerTemplateUpdateRequest;
}, options?: CallOptions) {
  return call<S.MailerTemplateResponse>(
    "PATCH",
    `/admin/mailer/templates/${params.template_id}`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** DELETE /admin/mailer/templates/{template_id} — Deactivate Template */
export function deactivateTemplate(params: {
  template_id: string;
}, options?: CallOptions) {
  return call<void>(
    "DELETE",
    `/admin/mailer/templates/${params.template_id}`,
    {
      ...options,
    },
  );
}

/** GET /admin/mailer/campaigns — List Campaigns */
export function listCampaigns(params: {
  page?: number;
  page_size?: number;
  status?: string;
}, options?: CallOptions) {
  return call<S.MailerCampaignListResponse>(
    "GET",
    `/admin/mailer/campaigns`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
    status: params.status,
      },
      ...options,
    },
  );
}

/** POST /admin/mailer/campaigns — Create Campaign */
export function createCampaign(params: {
  body: S.MailerCampaignCreateRequest;
}, options?: CallOptions) {
  return call<S.MailerCampaignDetailResponse>(
    "POST",
    `/admin/mailer/campaigns`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /admin/mailer/campaigns/{campaign_id} — Get Campaign */
export function getCampaign(params: {
  campaign_id: string;
}, options?: CallOptions) {
  return call<S.MailerCampaignDetailResponse>(
    "GET",
    `/admin/mailer/campaigns/${params.campaign_id}`,
    {
      ...options,
    },
  );
}

/** POST /admin/mailer/campaigns/{campaign_id}/send — Queue Campaign */
export function queueCampaign(params: {
  campaign_id: string;
  body: S.MailerCampaignSendRequest;
}, options?: CallOptions) {
  return call<S.MailerCampaignSummaryResponse>(
    "POST",
    `/admin/mailer/campaigns/${params.campaign_id}/send`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /admin/mailer/campaigns/{campaign_id}/recipients — List Campaign Recipients */
export function listCampaignRecipients(params: {
  campaign_id: string;
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.MailerCampaignRecipientListResponse>(
    "GET",
    `/admin/mailer/campaigns/${params.campaign_id}/recipients`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/* ---- Admin balance adjustments ------------------------------------------------ */

/** POST /admin/accounts/{account_number}/balance-adjustments — Credit or deduct a customer balance */
export function creditOrDeductACustomerBalance(params: {
  account_number: string;
  idempotencyKey: string;
  body: S.BalanceAdjustmentCreateRequest;
}, options?: CallOptions) {
  return call<S.BalanceAdjustmentResponse>(
    "POST",
    `/admin/accounts/${params.account_number}/balance-adjustments`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      body: params.body,
      ...options,
    },
  );
}

/** GET /admin/balance-adjustments — List admin balance adjustments */
export function listAdminBalanceAdjustments(params: {
  page?: number;
  page_size?: number;
  account_number?: string;
}, options?: CallOptions) {
  return call<S.BalanceAdjustmentListResponse>(
    "GET",
    `/admin/balance-adjustments`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
    account_number: params.account_number,
      },
      ...options,
    },
  );
}

/* ---- Crypto deposits — customer ------------------------------------------------ */

/** GET /crypto-deposits/methods — List enabled crypto deposit methods */
export function listEnabledCryptoDepositMethods(options?: CallOptions) {
  return call<S.CryptoDepositMethodListResponse>(
    "GET",
    `/crypto-deposits/methods`,
    {
      ...options,
    },
  );
}

/** GET /crypto-deposits — List your crypto deposits */
export function listYourCryptoDeposits(params: {
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.CryptoDepositCustomerListResponse>(
    "GET",
    `/crypto-deposits`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** POST /crypto-deposits — Create a crypto deposit request */
export function createACryptoDepositRequest(params: {
  idempotencyKey: string;
  body: S.CryptoDepositCreateRequest;
}, options?: CallOptions) {
  return call<S.CryptoDepositResponse>(
    "POST",
    `/crypto-deposits`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      body: params.body,
      ...options,
    },
  );
}

/** POST /crypto-deposits/{deposit_id}/submit — Submit a transaction hash for manual review */
export function submitATransactionHashForManualReview(params: {
  deposit_id: string;
  body: S.CryptoDepositSubmitRequest;
}, options?: CallOptions) {
  return call<S.CryptoDepositResponse>(
    "POST",
    `/crypto-deposits/${params.deposit_id}/submit`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /crypto-deposits/{deposit_id}/proof — Optionally upload a payment screenshot */
export function optionallyUploadAPaymentScreenshot(params: {
  deposit_id: string;
  form: FormData;
}, options?: CallOptions) {
  return call<Record<string, unknown>>(
    "POST",
    `/crypto-deposits/${params.deposit_id}/proof`,
    {
      form: params.form,
      ...options,
    },
  );
}

/** POST /crypto-deposits/{deposit_id}/cancel — Cancel a deposit before submitting the transaction */
export function cancelADepositBeforeSubmittingTheTransaction(params: {
  deposit_id: string;
}, options?: CallOptions) {
  return call<S.CryptoDepositResponse>(
    "POST",
    `/crypto-deposits/${params.deposit_id}/cancel`,
    {
      ...options,
    },
  );
}

/* ---- Crypto deposits — admin ------------------------------------------------ */

/** GET /admin/crypto-deposit-methods — List crypto deposit methods, including disabled methods */
export function listCryptoDepositMethodsIncludingDisabledMethods(options?: CallOptions) {
  return call<S.CryptoDepositMethodListResponse>(
    "GET",
    `/admin/crypto-deposit-methods`,
    {
      ...options,
    },
  );
}

/** POST /admin/crypto-deposit-methods — Configure a crypto deposit address and quote rate */
export function configureACryptoDepositAddressAndQuoteRate(params: {
  body: S.CryptoDepositMethodCreateRequest;
}, options?: CallOptions) {
  return call<S.CryptoDepositMethodResponse>(
    "POST",
    `/admin/crypto-deposit-methods`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** PATCH /admin/crypto-deposit-methods/{method_id} — Enable or disable a crypto deposit method */
export function enableOrDisableACryptoDepositMethod(params: {
  method_id: string;
  body: S.CryptoDepositMethodToggleRequest;
}, options?: CallOptions) {
  return call<S.CryptoDepositMethodResponse>(
    "PATCH",
    `/admin/crypto-deposit-methods/${params.method_id}`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /admin/crypto-deposits — View crypto deposits awaiting manual verification */
export function viewCryptoDepositsAwaitingManualVerification(params: {
  status?: "awaiting_payment" | "pending_review" | "approved" | "rejected" | "cancelled";
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.CryptoDepositAdminListResponse>(
    "GET",
    `/admin/crypto-deposits`,
    {
      query: {
    status: params.status,
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** GET /admin/crypto-deposits/{deposit_id}/proof — View a customer's private screenshot before deciding the deposit */
export function viewACustomerSPrivateScreenshotBeforeDecidingTheDeposit(params: {
  deposit_id: string;
}, options?: CallOptions) {
  return call<unknown>(
    "GET",
    `/admin/crypto-deposits/${params.deposit_id}/proof`,
    {
      ...options,
    },
  );
}

/** POST /admin/crypto-deposits/{deposit_id}/decision — Manually approve or reject a crypto deposit */
export function manuallyApproveOrRejectACryptoDeposit(params: {
  deposit_id: string;
  body: S.CryptoDepositDecisionRequest;
}, options?: CallOptions) {
  return call<S.CryptoDepositDecisionResponse>(
    "POST",
    `/admin/crypto-deposits/${params.deposit_id}/decision`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /admin/notifications — List dashboard notifications for the signed-in admin */
export function listDashboardNotificationsForTheSignedInAdmin(params: {
  page?: number;
  page_size?: number;
  unread_only?: boolean;
}, options?: CallOptions) {
  return call<S.AdminDashboardNotificationListResponse>(
    "GET",
    `/admin/notifications`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
    unread_only: params.unread_only,
      },
      ...options,
    },
  );
}

/** POST /admin/notifications/{notification_id}/read — Mark one dashboard notification as read */
export function markOneDashboardNotificationAsRead(params: {
  notification_id: string;
}, options?: CallOptions) {
  return call<S.AdminDashboardNotificationResponse>(
    "POST",
    `/admin/notifications/${params.notification_id}/read`,
    {
      ...options,
    },
  );
}

/* ---- Currency and FX ------------------------------------------------ */

/** GET /currency/balances — Currency Balances */
export function currencyBalances(options?: CallOptions) {
  return call<S.CurrencyBalancesResponse>(
    "GET",
    `/currency/balances`,
    {
      ...options,
    },
  );
}

/** GET /settings/primary-currency — Get Primary Currency */
export function getPrimaryCurrency(options?: CallOptions) {
  return call<S.PrimaryCurrencyResponse>(
    "GET",
    `/settings/primary-currency`,
    {
      ...options,
    },
  );
}

/** PATCH /settings/primary-currency — Patch Primary Currency */
export function patchPrimaryCurrency(params: {
  body: S.PrimaryCurrencyUpdateRequest;
}, options?: CallOptions) {
  return call<S.PrimaryCurrencyResponse>(
    "PATCH",
    `/settings/primary-currency`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /currency/quotes — Quote Currency Conversion */
export function quoteCurrencyConversion(params: {
  body: S.FXQuoteCreateRequest;
}, options?: CallOptions) {
  return call<S.FXQuoteResponse>(
    "POST",
    `/currency/quotes`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /currency/quotes/{quote_id}/confirm — Confirm Currency Conversion */
export function confirmCurrencyConversion(params: {
  quote_id: string;
  idempotencyKey: string;
}, options?: CallOptions) {
  return call<S.CurrencyConversionResponse>(
    "POST",
    `/currency/quotes/${params.quote_id}/confirm`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      ...options,
    },
  );
}

/** GET /currency/conversions — Currency Conversion History */
export function currencyConversionHistory(params: {
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.CurrencyConversionListResponse>(
    "GET",
    `/currency/conversions`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/* ---- Currency administration ------------------------------------------------ */

/** GET /admin/currency/rates — Admin Get Fx Rate */
export function adminGetFxRate(options?: CallOptions) {
  return call<S.FXRateAdminResponse>(
    "GET",
    `/admin/currency/rates`,
    {
      ...options,
    },
  );
}

/** PUT /admin/currency/rates — Admin Update Fx Rate */
export function adminUpdateFxRate(params: {
  body: S.FXRateUpdateRequest;
}, options?: CallOptions) {
  return call<S.FXRateAdminResponse>(
    "PUT",
    `/admin/currency/rates`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Identity verification ------------------------------------------------ */

/** POST /kyc/submissions — Submit Kyc */
export function submitKyc(params: {
  form: FormData;
}, options?: CallOptions) {
  return call<S.KycCustomerSubmissionResponse>(
    "POST",
    `/kyc/submissions`,
    {
      form: params.form,
      ...options,
    },
  );
}

/** GET /kyc/status — Get Kyc Status */
export function getKycStatus(options?: CallOptions) {
  return call<S.KycStatusResponse>(
    "GET",
    `/kyc/status`,
    {
      ...options,
    },
  );
}

/* ---- Identity verification review ------------------------------------------------ */

/** GET /admin/kyc-submissions — Admin List Kyc Submissions */
export function adminListKycSubmissions(params: {
  status?: "pending_review" | "approved" | "rejected";
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.KycAdminSubmissionListResponse>(
    "GET",
    `/admin/kyc-submissions`,
    {
      query: {
    status: params.status,
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** GET /admin/kyc-submissions/{submission_id} — Admin Get Kyc Submission */
export function adminGetKycSubmission(params: {
  submission_id: string;
}, options?: CallOptions) {
  return call<S.KycAdminSubmissionDetail>(
    "GET",
    `/admin/kyc-submissions/${params.submission_id}`,
    {
      ...options,
    },
  );
}

/** GET /admin/kyc-submissions/{submission_id}/document — Admin Download Kyc Document */
export function adminDownloadKycDocument(params: {
  submission_id: string;
}, options?: CallOptions) {
  return call<unknown>(
    "GET",
    `/admin/kyc-submissions/${params.submission_id}/document`,
    {
      ...options,
    },
  );
}

/** POST /admin/kyc-submissions/{submission_id}/decision — Admin Decide Kyc Submission */
export function adminDecideKycSubmission(params: {
  submission_id: string;
  body: S.KycDecisionRequest;
}, options?: CallOptions) {
  return call<S.KycDecisionResponse>(
    "POST",
    `/admin/kyc-submissions/${params.submission_id}/decision`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Transfers ------------------------------------------------ */

/** GET /transfers — Transfer History */
export function transferHistory(params: {
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.TransferListResponse>(
    "GET",
    `/transfers`,
    {
      query: {
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** POST /transfers — Transfer Money */
export function transferMoney(params: {
  idempotencyKey: string;
  body: S.TransferCreateRequest;
}, options?: CallOptions) {
  return call<S.TransferResponse>(
    "POST",
    `/transfers`,
    {
      headers: {
    "Idempotency-Key": params.idempotencyKey,
      } as Record<string, string>,
      body: params.body,
      ...options,
    },
  );
}

/* ---- Transfer reversals ------------------------------------------------ */

/** POST /admin/transfers/{transfer_id}/reversal-requests — Request Transfer Reversal */
export function requestTransferReversal(params: {
  transfer_id: string;
  body: S.TransferReversalRequestCreate;
}, options?: CallOptions) {
  return call<S.TransferReversalRequestResponse>(
    "POST",
    `/admin/transfers/${params.transfer_id}/reversal-requests`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** GET /admin/reversal-requests — Get Reversal Requests */
export function getReversalRequests(params: {
  status?: "pending" | "approved" | "rejected";
  page?: number;
  page_size?: number;
}, options?: CallOptions) {
  return call<S.TransferReversalRequestListResponse>(
    "GET",
    `/admin/reversal-requests`,
    {
      query: {
    status: params.status,
    page: params.page,
    page_size: params.page_size,
      },
      ...options,
    },
  );
}

/** POST /admin/reversal-requests/{request_id}/decision — Decide Transfer Reversal */
export function decideTransferReversal(params: {
  request_id: string;
  body: S.TransferReversalDecisionRequest;
}, options?: CallOptions) {
  return call<S.TransferReversalRequestResponse>(
    "POST",
    `/admin/reversal-requests/${params.request_id}/decision`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Ledger reconciliation ------------------------------------------------ */

/** GET /admin/ledger-reconciliation — Run a read-only ledger integrity check */
export function runAReadOnlyLedgerIntegrityCheck(options?: CallOptions) {
  return call<S.LedgerReconciliationResponse>(
    "GET",
    `/admin/ledger-reconciliation`,
    {
      ...options,
    },
  );
}

/* ---- Account statements ------------------------------------------------ */

/** GET /account/statement — Account Statement */
export function accountStatement(params: {
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
  currency?: string;
}, options?: CallOptions) {
  return call<S.AccountStatementResponse>(
    "GET",
    `/account/statement`,
    {
      query: {
    from_date: params.from_date,
    to_date: params.to_date,
    page: params.page,
    page_size: params.page_size,
    currency: params.currency,
      },
      ...options,
    },
  );
}

/** GET /v1/account/statement — Account Statement */
export function getV1AccountStatement(params: {
  from_date?: string;
  to_date?: string;
  page?: number;
  page_size?: number;
  currency?: string;
}, options?: CallOptions) {
  return call<S.AccountStatementResponse>(
    "GET",
    `/v1/account/statement`,
    {
      query: {
    from_date: params.from_date,
    to_date: params.to_date,
    page: params.page,
    page_size: params.page_size,
    currency: params.currency,
      },
      ...options,
    },
  );
}

/* ---- Monthly statements ------------------------------------------------ */

/** GET /statements — List Monthly Statements */
export function listMonthlyStatements(params: {
  accountId?: string;
}, options?: CallOptions) {
  return call<S.MonthlyStatementListResponse>(
    "GET",
    `/statements`,
    {
      query: {
    accountId: params.accountId,
      },
      ...options,
    },
  );
}

/** GET /statements/{statement_id} — Get Monthly Statement */
export function getMonthlyStatement(params: {
  statement_id: string;
}, options?: CallOptions) {
  return call<S.MonthlyStatementDetailResponse>(
    "GET",
    `/statements/${params.statement_id}`,
    {
      ...options,
    },
  );
}

/** GET /v1/statements — List Monthly Statements */
export function getV1Statements(params: {
  accountId?: string;
}, options?: CallOptions) {
  return call<S.MonthlyStatementListResponse>(
    "GET",
    `/v1/statements`,
    {
      query: {
    accountId: params.accountId,
      },
      ...options,
    },
  );
}

/** GET /v1/statements/{statement_id} — Get Monthly Statement */
export function getV1StatementsStatementId(params: {
  statement_id: string;
}, options?: CallOptions) {
  return call<S.MonthlyStatementDetailResponse>(
    "GET",
    `/v1/statements/${params.statement_id}`,
    {
      ...options,
    },
  );
}

/* ---- Account controls ------------------------------------------------ */

/** POST /admin/accounts/{account_number}/freeze — Freeze Customer Account */
export function freezeCustomerAccount(params: {
  account_number: string;
  body: S.AccountControlReasonRequest;
}, options?: CallOptions) {
  return call<S.AccountControlResponse>(
    "POST",
    `/admin/accounts/${params.account_number}/freeze`,
    {
      body: params.body,
      ...options,
    },
  );
}

/** POST /admin/accounts/{account_number}/unfreeze — Unfreeze Customer Account */
export function unfreezeCustomerAccount(params: {
  account_number: string;
  body: S.AccountControlReasonRequest;
}, options?: CallOptions) {
  return call<S.AccountControlResponse>(
    "POST",
    `/admin/accounts/${params.account_number}/unfreeze`,
    {
      body: params.body,
      ...options,
    },
  );
}

/* ---- Miscellaneous ------------------------------------------------ */

/** GET /health — Health */
export function health(options?: CallOptions) {
  return call<Record<string, string>>(
    "GET",
    `/health`,
    {
      ...options,
    },
  );
}

/** Every operation, keyed by path and method, for coverage tests. */
export const ENDPOINTS: Record<
  string,
  Partial<Record<"get" | "post" | "put" | "patch" | "delete", unknown>>
> = {
  "/auth/register": { post: register },
  "/auth/login": { post: login },
  "/auth/logout": { post: logout },
  "/auth/me": { get: me },
  "/auth/change-password": { post: changeOwnPassword },
  "/auth/otp/send": { post: sendEmailVerificationOtp },
  "/auth/otp/verify": { post: verifyEmailAddress },
  "/auth/password-reset/request": { post: requestPasswordReset },
  "/auth/password-reset/confirm": { post: confirmPasswordResetRoute },
  "/profile": { get: getProfile, patch: patchProfile },
  "/settings/notifications": { get: getNotificationPreferences, patch: patchNotificationPreferences },
  "/me/pin": { get: getPinStatus, post: setPin, put: changePin },
  "/auth/mfa/status": { get: statusMfa },
  "/auth/mfa/enroll": { post: enrollMfa },
  "/auth/mfa/confirm": { post: confirmMfa },
  "/auth/mfa/verify": { post: verifyMfa },
  "/auth/mfa/recovery-codes/regenerate": { post: regenerateCodes },
  "/auth/mfa/reset": { post: resetFactor },
  "/auth/sessions": { get: getSessions },
  "/auth/sessions/revoke-others": { post: revokeSessionsExceptCurrent },
  "/auth/sessions/{session_id}": { delete: revokeSession },
  "/account": { get: getAccount },
  "/account/balance": { get: getBalance },
  "/accounts": { get: listDashboardAccounts },
  "/transactions": { get: listDashboardTransactions },
  "/v1/accounts": { get: getV1Accounts },
  "/v1/transactions": { get: getV1Transactions },
  "/insights/spending": { get: spendingInsights },
  "/payments": { get: listPayments },
  "/pots": { get: listPots },
  "/standing-orders": { get: listStandingOrders },
  "/direct-debits": { get: listDirectDebits },
  "/cards": { get: listCards },
  "/v1/insights/spending": { get: getV1InsightsSpending },
  "/v1/payments": { get: getV1Payments },
  "/v1/pots": { get: getV1Pots },
  "/v1/standing-orders": { get: getV1StandingOrders },
  "/v1/direct-debits": { get: getV1DirectDebits },
  "/v1/cards": { get: getV1Cards },
  "/savings": { get: listSavingsGoals, post: createSavingsGoal },
  "/savings/pots": { get: listSavingsPotsCompatibility },
  "/savings/{goal_id}": { get: getSavingsGoal, patch: updateSavingsGoal },
  "/savings/{goal_id}/archive": { post: archiveSavingsGoal },
  "/savings/{goal_id}/contributions": { post: contributeToSavingsGoal },
  "/savings/{goal_id}/withdrawals": { post: withdrawFromSavingsGoal },
  "/savings/{goal_id}/transactions": { get: listSavingsGoalTransactions },
  "/notifications": { get: listCustomerNotifications },
  "/notifications/unread-count": { get: customerNotificationUnreadCount },
  "/notifications/{notification_id}/read": { patch: markCustomerNotificationRead },
  "/notifications/read": { post: markCustomerNotificationsRead },
  "/notifications/read-all": { post: markAllCustomerNotificationsRead },
  "/v1/savings": { get: getV1Savings, post: postV1Savings },
  "/v1/savings/pots": { get: getV1SavingsPots },
  "/v1/savings/{goal_id}": { get: getV1SavingsGoalId, patch: patchV1SavingsGoalId },
  "/v1/savings/{goal_id}/archive": { post: postV1SavingsGoalIdArchive },
  "/v1/savings/{goal_id}/contributions": { post: postV1SavingsGoalIdContributions },
  "/v1/savings/{goal_id}/withdrawals": { post: postV1SavingsGoalIdWithdrawals },
  "/v1/savings/{goal_id}/transactions": { get: getV1SavingsGoalIdTransactions },
  "/v1/notifications": { get: getV1Notifications },
  "/v1/notifications/unread-count": { get: getV1NotificationsUnreadCount },
  "/v1/notifications/{notification_id}/read": { patch: patchV1NotificationsNotificationIdRead },
  "/v1/notifications/read": { post: postV1NotificationsRead },
  "/v1/notifications/read-all": { post: postV1NotificationsReadAll },
  "/admin/dashboard": { get: getAdminDashboard },
  "/admin/customers": { get: listCustomers },
  "/admin/customers/{user_id}": { get: getCustomer, delete: deactivateACustomerAndRevokeTheirActiveSessions },
  "/admin/admins": { get: listAdministratorAccountsSuperadminOnly, post: createAnAdministratorSuperadminOnly },
  "/admin/admins/{admin_id}": { delete: deactivateAnAdministratorSuperadminOnly },
  "/admin/admins/{admin_id}/activate": { post: reactivateAPreviouslyDeactivatedAdministratorSuperadminOnly },
  "/admin/audit-logs": { get: listAuditLogs },
  "/admin/transactions": { get: listAdminTransactions },
  "/admin/mailer/recipients": { get: searchRecipients },
  "/admin/mailer/templates": { get: listTemplates, post: createTemplate },
  "/admin/mailer/templates/{template_id}": { patch: updateTemplate, delete: deactivateTemplate },
  "/admin/mailer/campaigns": { get: listCampaigns, post: createCampaign },
  "/admin/mailer/campaigns/{campaign_id}": { get: getCampaign },
  "/admin/mailer/campaigns/{campaign_id}/send": { post: queueCampaign },
  "/admin/mailer/campaigns/{campaign_id}/recipients": { get: listCampaignRecipients },
  "/admin/accounts/{account_number}/balance-adjustments": { post: creditOrDeductACustomerBalance },
  "/admin/balance-adjustments": { get: listAdminBalanceAdjustments },
  "/crypto-deposits/methods": { get: listEnabledCryptoDepositMethods },
  "/crypto-deposits": { get: listYourCryptoDeposits, post: createACryptoDepositRequest },
  "/crypto-deposits/{deposit_id}/submit": { post: submitATransactionHashForManualReview },
  "/crypto-deposits/{deposit_id}/proof": { post: optionallyUploadAPaymentScreenshot },
  "/crypto-deposits/{deposit_id}/cancel": { post: cancelADepositBeforeSubmittingTheTransaction },
  "/admin/crypto-deposit-methods": { get: listCryptoDepositMethodsIncludingDisabledMethods, post: configureACryptoDepositAddressAndQuoteRate },
  "/admin/crypto-deposit-methods/{method_id}": { patch: enableOrDisableACryptoDepositMethod },
  "/admin/crypto-deposits": { get: viewCryptoDepositsAwaitingManualVerification },
  "/admin/crypto-deposits/{deposit_id}/proof": { get: viewACustomerSPrivateScreenshotBeforeDecidingTheDeposit },
  "/admin/crypto-deposits/{deposit_id}/decision": { post: manuallyApproveOrRejectACryptoDeposit },
  "/admin/notifications": { get: listDashboardNotificationsForTheSignedInAdmin },
  "/admin/notifications/{notification_id}/read": { post: markOneDashboardNotificationAsRead },
  "/currency/balances": { get: currencyBalances },
  "/settings/primary-currency": { get: getPrimaryCurrency, patch: patchPrimaryCurrency },
  "/currency/quotes": { post: quoteCurrencyConversion },
  "/currency/quotes/{quote_id}/confirm": { post: confirmCurrencyConversion },
  "/currency/conversions": { get: currencyConversionHistory },
  "/admin/currency/rates": { get: adminGetFxRate, put: adminUpdateFxRate },
  "/kyc/submissions": { post: submitKyc },
  "/kyc/status": { get: getKycStatus },
  "/admin/kyc-submissions": { get: adminListKycSubmissions },
  "/admin/kyc-submissions/{submission_id}": { get: adminGetKycSubmission },
  "/admin/kyc-submissions/{submission_id}/document": { get: adminDownloadKycDocument },
  "/admin/kyc-submissions/{submission_id}/decision": { post: adminDecideKycSubmission },
  "/transfers": { get: transferHistory, post: transferMoney },
  "/admin/transfers/{transfer_id}/reversal-requests": { post: requestTransferReversal },
  "/admin/reversal-requests": { get: getReversalRequests },
  "/admin/reversal-requests/{request_id}/decision": { post: decideTransferReversal },
  "/admin/ledger-reconciliation": { get: runAReadOnlyLedgerIntegrityCheck },
  "/account/statement": { get: accountStatement },
  "/v1/account/statement": { get: getV1AccountStatement },
  "/statements": { get: listMonthlyStatements },
  "/statements/{statement_id}": { get: getMonthlyStatement },
  "/v1/statements": { get: getV1Statements },
  "/v1/statements/{statement_id}": { get: getV1StatementsStatementId },
  "/admin/accounts/{account_number}/freeze": { post: freezeCustomerAccount },
  "/admin/accounts/{account_number}/unfreeze": { post: unfreezeCustomerAccount },
  "/health": { get: health },
};
/**
 * The API's own documents, generated from the live OpenAPI specification
 * (DebraPay API 0.21.0, 118 paths).
 *
 * Do not edit by hand: run `node scripts/generate-api.mjs` instead.
 */

export type AccountControlReasonRequest = {
  reason: string;
};

export type AccountControlResponse = {
  account_number: string;
  status: "active" | "frozen";
  is_frozen: boolean;
  frozen_at: string | null;
  frozen_reason: string | null;
};

export type AccountResponse = {
  id: string;
  account_number: string;
  currency: string;
  balance_minor: number;
  created_at: string;
};

export type AccountStatementEntry = {
  entry_id: string;
  transfer_id: string | null;
  balance_adjustment_id: string | null;
  crypto_deposit_id?: string | null;
  currency_conversion_id?: string | null;
  created_at: string;
  direction: "debit" | "credit";
  amount_minor: number;
  currency: string;
  counterparty_account_number: string | null;
  transaction_type: "transfer" | "transfer_reversal" | "admin_balance_adjustment" | "crypto_deposit" | "currency_conversion";
  reverses_transfer_id: string | null;
  ledger_running_balance_minor: number;
};

export type AccountStatementResponse = {
  account_number: string;
  currency: string;
  account_balance_minor: number;
  ledger_balance_minor: number;
  balance_difference_minor: number;
  from_date: string | null;
  to_date: string | null;
  page: number;
  page_size: number;
  total: number;
  entries: AccountStatementEntry[];
};

export type AdminAuditLogListResponse = {
  items: AdminAuditLogResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type AdminAuditLogResponse = {
  id: string;
  actor_user_id: string;
  action: string;
  target_user_id: string | null;
  event_metadata: Record<string, unknown>;
  created_at: string;
};

export type AdminCreateRequest = {
  full_name: string;
  email: string;
  initial_password: string;
};

export type AdminCustomerListResponse = {
  items: AdminCustomerResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type AdminCustomerResponse = {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  account_number: string;
  currency: string;
  balance_minor: number;
};

export type AdminDashboardNotificationListResponse = {
  items: AdminDashboardNotificationResponse[];
  unread_count: number;
  page: number;
  page_size: number;
  total: number;
};

export type AdminDashboardNotificationResponse = {
  id: string;
  crypto_deposit_id: string;
  event_type: "crypto_deposit_pending_review" | "crypto_deposit_approved" | "crypto_deposit_rejected";
  title: string;
  message: string;
  created_at: string;
  read_at: string | null;
};

export type AdminDashboardResponse = {
  total_customers: number;
  active_customers: number;
  inactive_customers: number;
  total_accounts: number;
};

export type AdminManagedListResponse = {
  items: AdminManagedResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type AdminManagedResponse = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  account_number: string;
};

export type AdminTransactionItem = {
  id: string;
  transfer_id: string | null;
  customer_id: string;
  customer_full_name: string;
  customer_email: string;
  account_id: string;
  account_number: string;
  amount_minor: number;
  currency: string;
  created_at: string;
  direction: string;
  counterparty_account_number: string | null;
  transaction_type: string;
  reverses_transfer_id: string | null;
};

export type AdminTransactionListResponse = {
  items: AdminTransactionItem[];
  page: number;
  page_size: number;
  total: number;
};

export type AuthUserResponse = {
  id: string;
  full_name: string;
  email: string;
  role: string;
};

export type BalanceAdjustmentCreateRequest = {
  direction: "credit" | "debit";
  amount_minor: number;
  reason: string;
  notify_user_by_email?: boolean;
};

export type BalanceAdjustmentListResponse = {
  items: BalanceAdjustmentResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type BalanceAdjustmentResponse = {
  id: string;
  account_number: string;
  target_user_id: string;
  created_by_user_id: string;
  direction: "credit" | "debit";
  amount_minor: number;
  currency: string;
  balance_before_minor: number;
  balance_after_minor: number;
  reason: string;
  notify_user_by_email: boolean;
  email_notification_status: "not_requested" | "suppressed_by_preference" | "queued";
  created_at: string;
};

export type BalanceResponse = {
  account_number: string;
  currency: string;
  balance_minor: number;
};

export type Body_post_crypto_deposit_proof_crypto_deposits__deposit_id__proof_post = {
  file: string;
};

export type Body_submit_kyc_kyc_submissions_post = {
  legal_full_name: string;
  date_of_birth: string;
  phone_number: string;
  nationality: string;
  address_line1: string;
  city: string;
  country: string;
  document_type: "passport" | "national_id";
  document: string;
  address_line2?: string | null;
  region?: string | null;
  postal_code?: string | null;
};

export type ChangePasswordRequest = {
  current_password: string;
  new_password: string;
};

export type ChangePasswordResponse = {
  message: string;
  revoked_other_sessions: number;
};

export type CryptoDepositAdminItemResponse = {
  id: string;
  status: "awaiting_payment" | "pending_review" | "approved" | "rejected" | "cancelled";
  method_id: string;
  method_name: string;
  asset_symbol: string;
  network: string;
  deposit_address: string;
  asset_decimals: number;
  rate_numerator: number;
  rate_denominator: number;
  requested_amount_minor: number;
  expected_asset_units: number;
  expected_asset_amount: string;
  currency: string;
  submitted_transaction_hash: string | null;
  verified_transaction_hash: string | null;
  verified_asset_units: number | null;
  verified_asset_amount?: string | null;
  verification_note: string | null;
  created_at: string;
  submitted_at: string | null;
  decided_by_user_id: string | null;
  decided_at: string | null;
  decision_reason: string | null;
  balance_before_minor: number | null;
  balance_after_minor: number | null;
  proof_uploaded: boolean;
  proof_deleted_at: string | null;
  account_number: string;
  customer_user_id: string;
  customer_full_name: string;
  customer_email: string;
};

export type CryptoDepositAdminListResponse = {
  items: CryptoDepositAdminItemResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type CryptoDepositCreateRequest = {
  method_id: string;
  amount_minor: number;
};

export type CryptoDepositCustomerListResponse = {
  items: CryptoDepositResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type CryptoDepositDecisionRequest = {
  decision: "approve" | "reject";
  reason: string;
  verified_transaction_hash?: string | null;
  verified_asset_units?: number | null;
  verification_note?: string | null;
};

export type CryptoDepositDecisionResponse = {
  id: string;
  status: "awaiting_payment" | "pending_review" | "approved" | "rejected" | "cancelled";
  method_id: string;
  method_name: string;
  asset_symbol: string;
  network: string;
  deposit_address: string;
  asset_decimals: number;
  rate_numerator: number;
  rate_denominator: number;
  requested_amount_minor: number;
  expected_asset_units: number;
  expected_asset_amount: string;
  currency: string;
  submitted_transaction_hash: string | null;
  verified_transaction_hash: string | null;
  verified_asset_units: number | null;
  verified_asset_amount?: string | null;
  verification_note: string | null;
  created_at: string;
  submitted_at: string | null;
  decided_by_user_id: string | null;
  decided_at: string | null;
  decision_reason: string | null;
  balance_before_minor: number | null;
  balance_after_minor: number | null;
  proof_uploaded: boolean;
  proof_deleted_at: string | null;
  decided_by_role: "admin" | "superadmin";
};

export type CryptoDepositMethodCreateRequest = {
  name: string;
  asset_symbol: string;
  network: string;
  deposit_address: string;
  asset_decimals: number;
  rate_numerator: number;
  rate_denominator: number;
  is_enabled?: boolean;
};

export type CryptoDepositMethodListResponse = {
  items: CryptoDepositMethodResponse[];
};

export type CryptoDepositMethodResponse = {
  id: string;
  name: string;
  asset_symbol: string;
  network: string;
  deposit_address: string;
  asset_decimals: number;
  rate_numerator: number;
  rate_denominator: number;
  is_enabled: boolean;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
};

export type CryptoDepositMethodToggleRequest = {
  is_enabled: boolean;
};

export type CryptoDepositResponse = {
  id: string;
  status: "awaiting_payment" | "pending_review" | "approved" | "rejected" | "cancelled";
  method_id: string;
  method_name: string;
  asset_symbol: string;
  network: string;
  deposit_address: string;
  asset_decimals: number;
  rate_numerator: number;
  rate_denominator: number;
  requested_amount_minor: number;
  expected_asset_units: number;
  expected_asset_amount: string;
  currency: string;
  submitted_transaction_hash: string | null;
  verified_transaction_hash: string | null;
  verified_asset_units: number | null;
  verified_asset_amount?: string | null;
  verification_note: string | null;
  created_at: string;
  submitted_at: string | null;
  decided_by_user_id: string | null;
  decided_at: string | null;
  decision_reason: string | null;
  balance_before_minor: number | null;
  balance_after_minor: number | null;
  proof_uploaded: boolean;
  proof_deleted_at: string | null;
};

export type CryptoDepositSubmitRequest = {
  transaction_hash: string;
};

export type CurrencyBalanceItem = {
  currency: string;
  balance_minor: number;
  is_primary: boolean;
};

export type CurrencyBalancesResponse = {
  primary_currency: string;
  balances: CurrencyBalanceItem[];
};

export type CurrencyConversionListResponse = {
  items: CurrencyConversionResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type CurrencyConversionResponse = {
  id: string;
  quote_id: string;
  source_currency: string;
  destination_currency: string;
  source_amount_minor: number;
  destination_amount_minor: number;
  rate_numerator: number;
  rate_denominator: number;
  idempotency_key: string;
  created_at: string;
};

export type CustomerNotificationResponse = {
  id: string;
  eventType: string;
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
};

export type CustomerNotificationsResponse = {
  data: CustomerNotificationResponse[];
  total: number;
  unreadCount: number;
  limit: number;
  offset: number;
  unreadOnly: boolean;
};

export type DashboardAccountItem = {
  id: string;
  account_number: string;
  currency: string;
  balance_minor: number;
  created_at: string;
};

export type DashboardAccountsResponse = {
  data: DashboardAccountItem[];
};

export type DashboardPayment = {
  id: string;
  amount_minor: number;
  currency: string;
  direction: "debit" | "credit";
  counterparty_account_number: string;
  created_at: string;
  payment_type: "internal_transfer";
  reverses_transfer_id: string | null;
};

export type DashboardPaymentsResponse = {
  data: DashboardPayment[];
  nextCursor: string | null;
};

export type DashboardSpendingResponse = {
  month: string;
  data?: SpendingRecord[];
  moneyIn: number;
  moneyOut: number;
  previousMonthOut: number;
  byCategory?: SpendingCategory[];
  categoryBreakdown?: SpendingCategory[];
  categorizationAvailable?: boolean;
};

export type DashboardTransaction = {
  id: string;
  transfer_id: string | null;
  amount_minor: number;
  currency: string;
  created_at: string;
  direction: "debit" | "credit";
  counterparty_account_number: string | null;
  transaction_type: "transfer" | "transfer_reversal" | "admin_balance_adjustment" | "crypto_deposit" | "currency_conversion";
  balanceAfter: number;
  reverses_transfer_id: string | null;
};

export type DashboardTransactionsResponse = {
  data: DashboardTransaction[];
  nextCursor: string | null;
};

export type FXQuoteCreateRequest = {
  source_amount_minor: number;
};

export type FXQuoteResponse = {
  id: string;
  source_currency: string;
  destination_currency: string;
  source_amount_minor: number;
  destination_amount_minor: number;
  rate_numerator: number;
  rate_denominator: number;
  expires_at: string;
  rate_source?: string;
};

export type FXRateAdminResponse = {
  source_currency: string;
  destination_currency: string;
  rate_numerator: number;
  rate_denominator: number;
  is_enabled: boolean;
  updated_at: string;
  rate_source?: string;
  updated_by_user_id: string;
};

export type FXRateUpdateRequest = {
  rate_numerator: number;
  rate_denominator: number;
  is_enabled?: boolean;
};

export type FeatureUnavailableResponse = {
  data?: Record<string, unknown>[];
  featureEnabled: boolean;
  status: "not_enabled";
  message: string;
};

export type HTTPValidationError = {
  detail?: ValidationError[];
};

export type KycAdminSubmissionDetail = {
  id: string;
  user_id: string;
  user_full_name: string;
  user_email: string;
  legal_full_name: string;
  date_of_birth: string;
  phone_number: string;
  nationality: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  region: string | null;
  postal_code: string | null;
  country: string;
  document_type: "passport" | "national_id";
  document_content_type: "image/jpeg" | "image/png" | "application/pdf";
  document_extension: "jpg" | "png" | "pdf";
  document_available?: boolean;
  status: "pending_review" | "approved" | "rejected";
  review_reason: string | null;
  reviewed_by_user_id: string | null;
  created_at: string;
  reviewed_at: string | null;
};

export type KycAdminSubmissionListItem = {
  id: string;
  user_id: string;
  user_full_name: string;
  user_email: string;
  country: string;
  document_type: "passport" | "national_id";
  document_content_type: "image/jpeg" | "image/png" | "application/pdf";
  status: "pending_review" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
};

export type KycAdminSubmissionListResponse = {
  items: KycAdminSubmissionListItem[];
  page: number;
  page_size: number;
  total: number;
};

export type KycCustomerSubmissionResponse = {
  id: string;
  status: "pending_review" | "approved" | "rejected";
  document_type: "passport" | "national_id";
  created_at: string;
};

export type KycDecisionRequest = {
  decision: "approve" | "reject";
  reason: string;
};

export type KycDecisionResponse = {
  id: string;
  user_id: string;
  status: "approved" | "rejected";
  review_reason: string;
  reviewed_by_user_id: string;
  reviewed_at: string;
};

export type KycStatusResponse = {
  status: "not_submitted" | "pending_review" | "approved" | "rejected";
  latest_submission?: KycCustomerSubmissionResponse | null;
  review_reason?: string | null;
  reviewed_at?: string | null;
};

export type LedgerReconciliationResponse = {
  status: "healthy" | "issues_found";
  read_only?: true;
  generated_at: string;
  totals: ReconciliationTotals;
  issue_count: number;
  issues: ReconciliationIssue[];
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type LoginResponse = {
  access_token: string;
  token_type: string;
  expires_at: string;
  user: AuthUserResponse;
  account_number: string;
};

export type MFACodeRequest = {
  code: string;
};

export type MFAConfirmationResponse = {
  enabled: boolean;
  recovery_codes: string[];
  recovery_codes_remaining: number;
};

export type MFAEnrollmentResponse = {
  secret: string;
  otpauth_uri: string;
  digits?: number;
  period_seconds?: number;
};

export type MFARecoveryCodesResponse = {
  recovery_codes: string[];
  recovery_codes_remaining: number;
};

export type MFAResetRequest = {
  code: string;
  reason: string;
};

export type MFAResetResponse = {
  status: string;
  message: string;
};

export type MFAStatusResponse = {
  role: string;
  enabled: boolean;
  enrollment_pending: boolean;
  current_session_verified: boolean;
  recovery_codes_remaining: number;
  reauthentication_window_minutes: number;
};

export type MailerCampaignCreateRequest = {
  name: string;
  recipient_mode: "broadcast" | "selected" | "single";
  recipient_user_ids?: string[];
  template_id?: string | null;
  subject?: string | null;
  body_text?: string | null;
  body_html?: string | null;
};

export type MailerCampaignDetailResponse = {
  id: string;
  name: string;
  recipient_mode: "broadcast" | "selected" | "single";
  status: string;
  subject: string;
  recipient_count: number;
  queued_count: number;
  sending_count: number;
  sent_count: number;
  failed_count: number;
  template_id: string | null;
  created_by_user_id: string;
  created_at: string;
  queued_at: string | null;
  body_text: string;
  body_html: string | null;
  recipient_user_ids: string[];
};

export type MailerCampaignListResponse = {
  items: MailerCampaignSummaryResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type MailerCampaignRecipientListResponse = {
  items: MailerCampaignRecipientResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type MailerCampaignRecipientResponse = {
  id: string;
  recipient_user_id: string | null;
  recipient_email: string;
  subject: string;
  status: "pending" | "sending" | "sent" | "failed";
  delivery_attempts: number;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
};

export type MailerCampaignSendRequest = {
  expected_recipient_count: number;
  confirm_broadcast?: boolean;
};

export type MailerCampaignSummaryResponse = {
  id: string;
  name: string;
  recipient_mode: "broadcast" | "selected" | "single";
  status: string;
  subject: string;
  recipient_count: number;
  queued_count: number;
  sending_count: number;
  sent_count: number;
  failed_count: number;
  template_id: string | null;
  created_by_user_id: string;
  created_at: string;
  queued_at: string | null;
};

export type MailerRecipientListResponse = {
  items: MailerRecipientResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type MailerRecipientResponse = {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
};

export type MailerTemplateCreateRequest = {
  name: string;
  subject: string;
  body_text: string;
  body_html?: string | null;
};

export type MailerTemplateListResponse = {
  items: MailerTemplateResponse[];
  total: number;
};

export type MailerTemplateResponse = {
  id: string;
  name: string;
  subject: string;
  body_text: string;
  body_html: string | null;
  is_active: boolean;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
};

export type MailerTemplateUpdateRequest = {
  name?: string | null;
  subject?: string | null;
  body_text?: string | null;
  body_html?: string | null;
  is_active?: boolean | null;
};

export type MarkAllNotificationsReadResponse = {
  updatedCount: number;
  unreadCount: number;
};

export type MarkNotificationsReadRequest = {
  all?: boolean | null;
  ids?: string[] | null;
};

export type MeResponse = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  account_number: string;
};

export type MonthlyStatementDetailResponse = {
  id: string;
  accountId: string;
  period: string;
  currency: string;
  openingBalanceMinor: number;
  moneyIn: number;
  moneyOut: number;
  closingBalanceMinor: number;
  account: StatementAccountDetails;
  transactions: MonthlyStatementTransaction[];
};

export type MonthlyStatementListResponse = {
  data: MonthlyStatementSummary[];
};

export type MonthlyStatementSummary = {
  id: string;
  accountId: string;
  period: string;
  currency: string;
  openingBalanceMinor: number;
  moneyIn: number;
  moneyOut: number;
  closingBalanceMinor: number;
};

export type MonthlyStatementTransaction = {
  id: string;
  accountId: string;
  amount: number;
  balanceAfter: number;
  status: string;
  type: string;
  category: string;
  description: string;
  counterparty: StatementCounterparty | null;
  createdAt: string;
  bookedAt: string | null;
  reference?: string | null;
  paymentId?: string | null;
  cardLast4?: string | null;
  notes?: string | null;
  disputable?: boolean;
  dispute?: Record<string, unknown> | null;
};

export type NotificationPreferencesResponse = {
  email_transaction_alerts: boolean;
  email_security_alerts: boolean;
};

export type NotificationPreferencesUpdateRequest = {
  email_transaction_alerts?: boolean | null;
  email_security_alerts?: boolean | null;
};

export type OTPEmailRequest = {
  email: string;
};

export type OTPMessageResponse = {
  message: string;
};

export type OTPVerifyRequest = {
  email: string;
  code: string;
};

export type OTPVerifyResponse = {
  email_verified: boolean;
};

export type PasswordResetConfirmRequest = {
  email: string;
  code: string;
  new_password: string;
};

export type PasswordResetConfirmResponse = {
  message: string;
};

export type PrimaryCurrencyResponse = {
  primary_currency: string;
};

export type PrimaryCurrencyUpdateRequest = {
  currency: string;
};

export type ProfileResponse = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  email_verified: boolean;
  account_number: string;
  created_at: string;
};

export type ProfileUpdateRequest = {
  full_name?: string | null;
};

export type ReconciliationIssue = {
  code: string;
  severity?: "error" | "warning";
  entity_type: "account" | "transfer" | "reversal_request" | "balance_adjustment" | "crypto_deposit" | "currency_balance" | "currency_conversion";
  entity_id: string;
  message: string;
  expected_minor?: number | null;
  actual_minor?: number | null;
  details?: Record<string, number | string | boolean>;
};

export type ReconciliationTotals = {
  accounts_checked: number;
  transfers_checked: number;
  ledger_entries_checked: number;
  reversal_requests_checked: number;
  balance_adjustments_checked: number;
  crypto_deposits_checked?: number;
  currency_balances_checked?: number;
  currency_conversions_checked?: number;
};

export type RegisterRequest = {
  full_name: string;
  email: string;
  password: string;
};

export type RegisterResponse = {
  id: string;
  full_name: string;
  email: string;
  account_number: string;
  created_at: string;
};

export type RevokeOthersResponse = {
  revoked_count: number;
};

export type SavingsGoalCreateRequest = {
  name: string;
  description?: string | null;
  target_amount_minor: number;
};

export type SavingsGoalResponse = {
  id: string;
  name: string;
  description: string | null;
  target_amount_minor: number;
  saved_amount_minor: number;
  currency: "EUR";
  status: "active" | "archived";
  progressBasisPoints: number;
  createdAt: string;
  updatedAt: string;
};

export type SavingsGoalUpdateRequest = {
  name?: string | null;
  description?: string | null;
  target_amount_minor?: number | null;
};

export type SavingsGoalsResponse = {
  data: SavingsGoalResponse[];
};

export type SavingsMovementRequest = {
  amount_minor: number;
  pin: string;
};

export type SavingsMovementResponse = {
  id: string;
  goalId: string;
  direction: "contribution" | "withdrawal";
  amount_minor: number;
  currency: "EUR";
  createdAt: string;
};

export type SavingsMovementsResponse = {
  data: SavingsMovementResponse[];
  limit: number;
  offset: number;
  total: number;
};

export type SavingsPotSummary = {
  id: string;
  name: string;
  balance_minor: number;
  target_minor: number;
};

export type SavingsPotsResponse = {
  data: SavingsPotSummary[];
};

export type SessionItem = {
  id: string;
  created_at: string;
  expires_at: string;
  is_current: boolean;
};

export type SessionListResponse = {
  sessions: SessionItem[];
  active_count: number;
};

export type SpendingCategory = {
  category: string;
  amount: number;
  count: number;
};

export type SpendingRecord = {
  id: string;
  amount_minor: number;
  currency: string;
  created_at: string;
  direction: "debit";
};

export type StatementAccountDetails = {
  id: string;
  accountNumber: string;
  iban: string | null;
  nib: string | null;
  bic: string | null;
  holderName: string;
  holderAddress: string | null;
  currency: string;
};

export type StatementCounterparty = {
  name: string | null;
  iban?: string | null;
  merchant?: string | null;
};

export type TransactionPINChangeRequest = {
  current_pin?: string | null;
  current_password?: string | null;
  new_pin: string;
};

export type TransactionPINSetRequest = {
  pin: string;
  current_password: string;
};

export type TransactionPINStatusResponse = {
  configured: boolean;
};

export type TransferCreateRequest = {
  destination_account_number: string;
  amount_minor: number;
  pin: string;
  currency?: "EUR" | "USD";
};

export type TransferListResponse = {
  items: TransferResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type TransferResponse = {
  id: string;
  sender_account_number: string;
  receiver_account_number: string;
  amount_minor: number;
  currency: string;
  created_at: string;
};

export type TransferReversalDecisionRequest = {
  decision: string;
  reason?: string | null;
};

export type TransferReversalRequestCreate = {
  reason: string;
};

export type TransferReversalRequestListResponse = {
  items: TransferReversalRequestResponse[];
  page: number;
  page_size: number;
  total: number;
};

export type TransferReversalRequestResponse = {
  id: string;
  transfer_id: string;
  requested_by_user_id: string;
  reason: string;
  status: string;
  decided_by_user_id: string | null;
  decision_reason: string | null;
  reversal_transfer_id: string | null;
  created_at: string;
  decided_at: string | null;
};

export type ValidationError = {
  loc: string | number[];
  msg: string;
  type: string;
  input?: unknown;
  ctx?: Record<string, unknown>;
};

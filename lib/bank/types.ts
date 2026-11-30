/**
 * The online banking domain, as the API returns it.
 *
 * Every shape here is a contract with the backend, documented field by
 * field in BACKEND_HANDOFF.md. Three conventions hold everywhere:
 *
 * - Money is an integer number of cents. Never a float, never a string.
 *   `amount` on a transaction is signed: negative leaves the account.
 * - Timestamps are ISO 8601 in UTC. Calendar dates with no time of day
 *   (a standing order's next date, a statement period) are `YYYY-MM-DD`
 *   or `YYYY-MM`, so a date never shifts by a day across a timezone.
 * - IDs are opaque strings with a type prefix (`acc_`, `txn_`, `pay_`),
 *   which makes a misplaced ID obvious in a log.
 *
 * The account model is Portuguese: an account is identified by its IBAN,
 * and the NIB inside it is the domestic form of the same number. There is
 * no sort code and no separate account number — neither exists here.
 */

export type Cents = number;
export type IsoDateTime = string;
export type IsoDate = string;

/* ---- Envelopes -------------------------------------------------------- */

export type Page<T> = {
  data: T[];
  /** Pass back as `cursor` for the next page; null when there is none. */
  nextCursor: string | null;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    /** Field name to message, for form validation failures. */
    fields?: Record<string, string>;
    /**
     * The same validation failures addressed the other way round, which is
     * the shape the service actually sends: `{ loc: ["body", "email"], msg }`.
     * Read as well as `fields`, so a form can put the message under the right
     * input whichever of the two arrives.
     */
    details?: { loc?: (string | number)[]; msg?: string }[];
  };
};

/**
 * Strong customer authentication. An action that needs it answers 202
 * with a challenge instead of completing; the action finishes when the
 * challenge is verified. The code itself never comes back to the client.
 */
export type Challenge = {
  id: string;
  method: "sms" | "app";
  /** Where the code went, masked: "•••• 4821". */
  destination: string;
  expiresAt: IsoDateTime;
  /** What is being authorised, in words, for the challenge dialog. */
  purpose: string;
};

export type ChallengeResponse<T> = {
  status: "requires_authorisation";
  challenge: Challenge;
  /** The pending resource, so the UI can show what is being approved. */
  pending: T;
};

/* ---- Customer ---------------------------------------------------------- */

export type Address = {
  line1: string;
  line2?: string;
  city: string;
  /** The Portuguese postal code, `1234-567`. */
  postcode: string;
  country: string;
};

export type KycStatus =
  "not_started" | "in_review" | "approved" | "rejected" | "info_requested";

export type Customer = {
  id: string;
  /**
   * Split from the service's single `full_name`. The service holds no
   * separate given and family names, so these are derived rather than
   * stored, and a one-word name leaves `lastName` empty.
   */
  firstName: string;
  lastName: string;
  /** What we call them on screen. Falls back to firstName. */
  preferredName?: string;
  email: string;
  /**
   * Only `/profile` carries this. `/auth/me` does not, so an absent value
   * means "not asked", not "not confirmed".
   */
  emailVerified?: boolean;
  /**
   * Held for identity checks and for two-factor authentication. It is
   * never shown as a way to reach us, and never displayed in full.
   *
   * The service does not expose a phone number yet, so this is absent
   * until it does; screens must render an honest gap rather than a blank.
   */
  phone?: string;
  dateOfBirth?: IsoDate;
  address?: Address;
  customerSince?: IsoDateTime;
  kycStatus?: KycStatus;
  /**
   * Not part of any shipped document yet. The session list is the only
   * source of sign-in history, so this stays absent until the service
   * exposes it.
   */
  security?: {
    twoFactorMethod: "sms" | "app";
    lastLoginAt: IsoDateTime | null;
    passwordChangedAt: IsoDateTime | null;
  };
  /** From `/auth/me` and `/profile`: the one account number this customer holds. */
  accountNumber?: string;
  /** The service's role code, shown only if a screen has a reason to. */
  role?: string;
};

export type Preferences = {
  hideBalances: boolean;
  notifications: Record<
    NotificationChannelKey,
    { email: boolean; push: boolean; sms: boolean }
  >;
  marketing: { email: boolean; post: boolean };
};

export type NotificationChannelKey =
  | "payments_in"
  | "payments_out"
  | "card"
  | "security"
  | "savings"
  | "statements";

export type Device = {
  id: string;
  name: string;
  kind: "desktop" | "mobile" | "tablet";
  location: string;
  lastActiveAt: IsoDateTime;
  current: boolean;
  trusted: boolean;
};

/* ---- Accounts ---------------------------------------------------------- */

export type AccountType = "current" | "joint" | "easy_access";

export type Account = {
  id: string;
  type: AccountType;
  name: string;
  /**
   * The account's identifier, in the form anyone asking for it will use.
   * `PT50` followed by the 21-digit NIB. This is the only account number
   * the product has: there is no sort code and no 8-digit number.
   */
  iban: string;
  /**
   * The NIB — the 21 digits inside the IBAN. It is the domestic form of
   * the same number and always the middle of `iban`; it is sent beside it
   * because it is what a Portuguese customer is asked to quote, and it is
   * never held anywhere the two could drift apart.
   */
  nib: string;
  bic: string;
  currency: "EUR";
  balance: {
    /** Booked balance, pending card payments excluded. */
    current: Cents;
    /** What can be spent now: current, less pending, plus unused overdraft. */
    available: Cents;
  };
  overdraft: { limit: Cents; ear: number } | null;
  /** AER as a percentage, e.g. 4.3. Null where the account pays none. */
  interestAer: number | null;
  status: "active" | "restricted" | "frozen" | "closed";
  openedAt: IsoDateTime;
  /** Named holders, for joint accounts. */
  holders: string[];
  /**
   * The service's own identifier for the account. The service does not
   * return an IBAN, NIB or BIC, so those three are empty strings when the
   * account came from `/account`, and a screen that would print one prints
   * this instead.
   */
  accountNumber?: string;
};

/* ---- Transactions ------------------------------------------------------ */

export type TransactionType =
  | "card"
  | "sepa_transfer"
  | "standing_order"
  | "direct_debit"
  | "transfer"
  | "interest"
  | "cheque"
  | "atm"
  | "fee"
  | "refund"
  | "adjustment";

export type SpendingCategory =
  | "groceries"
  | "eating_out"
  | "transport"
  | "bills"
  | "shopping"
  | "entertainment"
  | "health"
  | "travel"
  | "housing"
  | "income"
  | "savings"
  | "transfers"
  | "cash"
  | "general";

export type TransactionStatus = "pending" | "booked" | "declined" | "reversed";

export type Transaction = {
  id: string;
  accountId: string;
  /** Signed cents. Negative is money out. */
  amount: Cents;
  /** Running balance once booked; null while pending. */
  balanceAfter: Cents | null;
  status: TransactionStatus;
  type: TransactionType;
  category: SpendingCategory;
  /** The line as it prints on a statement. */
  description: string;
  counterparty: {
    name: string;
    /** Masked where present: "••••4821". */
    iban?: string;
    merchant?: {
      category: string;
      location?: string;
    };
  };
  reference?: string;
  createdAt: IsoDateTime;
  bookedAt: IsoDateTime | null;
  paymentId?: string;
  cardLast4?: string;
  notes?: string;
  /** Whether a dispute can still be raised against it. */
  disputable: boolean;
  dispute?: {
    id: string;
    status: "open" | "resolved_refund" | "resolved_declined";
    openedAt: IsoDateTime;
  };
};

export type SpendingInsight = {
  month: string;
  moneyIn: Cents;
  moneyOut: Cents;
  previousMonthOut: Cents;
  byCategory: { category: SpendingCategory; amount: Cents; count: number }[];
};

/* ---- Payees and payments ----------------------------------------------- */

/**
 * Verification of Payee. The four outcomes are the scheme's own, and each
 * has its own prescribed treatment on screen; see the Send screen. It is
 * the EU scheme, not the UK's Confirmation of Payee: a close match is
 * never a match, and a check that could not be made is not a result.
 */
export type VopResult = {
  id: string;
  outcome: "match" | "close_match" | "no_match" | "unavailable";
  /** Only on a close match: the name the other bank holds. */
  suggestedName?: string;
  /** Set when the name matched but the account type did not. */
  accountTypeMismatch?: boolean;
  checkedAt: IsoDateTime;
};

export type Payee = {
  id: string;
  name: string;
  /** The recipient's IBAN. The only identifier a payment collects. */
  iban: string;
  accountType: "personal" | "business";
  bankName: string;
  vop: VopResult["outcome"];
  createdAt: IsoDateTime;
  lastPaidAt: IsoDateTime | null;
  defaultReference?: string;
};

export type PaymentStatus =
  | "requires_authorisation"
  | "scheduled"
  | "processing"
  | "held"
  | "completed"
  | "cancelled"
  | "returned"
  | "failed";

export type PaymentPurpose =
  | "friends_family"
  | "bill"
  | "goods_services"
  | "property"
  | "investment"
  | "safe_account"
  | "other";

export type Payment = {
  id: string;
  status: PaymentStatus;
  fromAccountId: string;
  payee: Pick<Payee, "id" | "name" | "iban" | "bankName">;
  amount: Cents;
  reference: string;
  purpose: PaymentPurpose | null;
  scheme: "sepa" | "internal";
  createdAt: IsoDateTime;
  /** A future date for a scheduled payment; null means now. */
  scheduledFor: IsoDate | null;
  completedAt: IsoDateTime | null;
  /**
   * The SEPA end-to-end identification: the reference the customer quotes
   * when chasing a payment, and the one their bank will ask for. Nothing
   * shows it at the moment — a sent payment is read as a transaction, and
   * the transaction does not carry it — so this is kept for the reference
   * the record needs to hold.
   */
  trackingReference: string | null;
  /**
   * A fraud hold. The Payment Services Regulations allow one until the end
   * of the fourth business day after receipt, and require the customer to
   * be told by the end of the next one what, if anything, they need to do.
   * What the review is looking for is never said: where a suspicion report
   * is involved, saying so would be tipping off.
   */
  hold: {
    placedAt: IsoDateTime;
    /** End of business day four. The payment is decided by then. */
    reviewBy: IsoDateTime;
    /** What we need from the customer, in their words, or null. */
    customerAction: string | null;
  } | null;
  /** Set once returned or failed, in words the customer can act on. */
  outcomeNote: string | null;
  transactionId: string | null;
};

export type StandingOrder = {
  id: string;
  fromAccountId: string;
  payee: Pick<Payee, "id" | "name" | "iban">;
  amount: Cents;
  reference: string;
  frequency: "weekly" | "monthly" | "quarterly" | "yearly";
  nextPaymentDate: IsoDate;
  endDate: IsoDate | null;
  status: "active" | "cancelled";
  createdAt: IsoDateTime;
};

export type DirectDebit = {
  id: string;
  fromAccountId: string;
  /** The creditor the mandate is given to. */
  originator: string;
  /** The creditor's SEPA Creditor Identifier, as registered. */
  creditorId: string;
  reference: string;
  status: "active" | "cancelled";
  lastCollection: { amount: Cents; date: IsoDate } | null;
  nextCollection: { amount: Cents; date: IsoDate } | null;
  createdAt: IsoDateTime;
};

/* ---- Cards ------------------------------------------------------------- */

export type CardControls = {
  online: boolean;
  contactless: boolean;
  atm: boolean;
  abroad: boolean;
  /** Off by default; swipe-only terminals are where skimming happens. */
  magstripe: boolean;
  wallet: boolean;
  /** True blocks gambling merchants. See `gamblingBlockLiftsAt`. */
  gamblingBlock: boolean;
};

export type Card = {
  id: string;
  accountId: string;
  kind: "physical" | "virtual";
  last4: string;
  expiry: string;
  nameOnCard: string;
  status: "active" | "frozen" | "blocked" | "ordered";
  controls: CardControls;
  /**
   * The gambling block switches on at once but off only after a cooling-off
   * period, so it still works in the moment it was set up for. Set while
   * a request to lift it is running down.
   */
  gamblingBlockLiftsAt: IsoDateTime | null;
  /** When a replacement is on its way, when it should arrive. */
  arrivesBy?: IsoDate;
  replaces?: string;
};

/** Returned only after a challenge, and only for as long as it is shown. */
export type CardSecrets = {
  pan: string;
  cvc: string;
  expiry: string;
  revealUntil: IsoDateTime;
};

/* ---- Savings ----------------------------------------------------------- */

export type PotTint = "blush" | "butter" | "sky" | "mint" | "lilac";

export type Pot = {
  id: string;
  accountId: string;
  name: string;
  balance: Cents;
  target: Cents | null;
  targetDate: IsoDate | null;
  tint: PotTint;
  roundUps: boolean;
  /** Interest accrued this month, not yet paid. Computed server side. */
  interestAccrued: Cents;
  createdAt: IsoDateTime;
};

export type SavingsProduct = {
  id: string;
  slug: string;
  name: string;
  termMonths: number;
  aer: number;
  gross: number;
  minDeposit: Cents;
  maxDeposit: Cents;
  /** Days after opening in which more can be paid in. */
  fundingWindowDays: number;
  interestPaid: "monthly" | "at_maturity";
  available: boolean;
  summary: string;
};

export type FixedSaving = {
  id: string;
  productId: string;
  name: string;
  principal: Cents;
  aer: number;
  openedAt: IsoDateTime;
  maturesOn: IsoDate;
  /** Accrued to the end of yesterday, computed server side. */
  interestAccrued: Cents;
  /** What it will have earned by maturity, at today's balance. */
  interestProjected: Cents;
  /** Per-day accrual at the current balance, for a live estimate. */
  interestPerDay: Cents;
  maturityInstruction: "to_current" | "renew";
  status: "active" | "matured" | "closed";
};

export type WithdrawalStatus = "pending" | "approved" | "declined";

export type WithdrawalSourceKind = "fixed_saving" | "pot";

/**
 * A request to take money back out of a locked product.
 *
 * Breaking a fixed term early costs a period of interest and needs the
 * bank to agree, so the request sits as `pending` until an operator in
 * the admin console approves or declines it. Approval returns the
 * principal to the current account; declining leaves everything where it
 * was. Either way the decision reason comes back here.
 */
export type Withdrawal = {
  id: string;
  sourceKind: WithdrawalSourceKind;
  sourceId: string;
  sourceName: string;
  accountId: string;
  amount: Cents;
  interestForfeited: Cents;
  reason: string;
  requestedAt: IsoDateTime;
  status: WithdrawalStatus;
  decidedAt: IsoDateTime | null;
  decisionReason: string | null;
};

export type Cheque = {
  id: string;
  accountId: string;
  amount: Cents;
  payerName: string;
  chequeNumber: string;
  status: "submitted" | "cleared" | "returned";
  submittedAt: IsoDateTime;
  clearsBy: IsoDateTime;
  returnReason: string | null;
};

/* ---- Statements and notifications --------------------------------------- */

export type Statement = {
  id: string;
  accountId: string;
  /** `YYYY-MM` */
  period: string;
  openingBalance: Cents;
  closingBalance: Cents;
  moneyIn: Cents;
  moneyOut: Cents;
  generatedAt: IsoDateTime;
};

export type StatementDetail = Statement & {
  account: Pick<Account, "name" | "iban" | "nib" | "bic">;
  holder: { name: string; address: Address };
  transactions: Transaction[];
};

export type NotificationKind =
  | "payment_in"
  | "payment_out"
  | "payment_held"
  | "payment_released"
  | "payment_returned"
  | "card"
  | "security"
  | "savings"
  | "statement"
  | "cheque";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** Where the notification leads, inside online banking. */
  href: string | null;
  createdAt: IsoDateTime;
  readAt: IsoDateTime | null;
};

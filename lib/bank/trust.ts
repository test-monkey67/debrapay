import type {
  Account,
  AppNotification,
  Customer,
  IsoDateTime,
  NotificationKind,
  Page,
  Pot,
  PotTint,
  SpendingCategory,
  SpendingInsight,
  Transaction,
  TransactionStatus,
  TransactionType,
} from "./types";
import { CURRENCY, maskIban } from "./format";
import type { MessageKey } from "@/lib/i18n/messages";
import { intlLocale } from "@/lib/i18n/locales";
import { currentLocale } from "@/lib/i18n/store";
import { msg } from "@/lib/i18n/translate";

/**
 * The Trust service's own endpoints, straight from the backend handoff.
 *
 * These are deliberately kept apart from `types.ts`. That file describes
 * the older, versioned contract the existing screens were written against
 * (camelCase, `cents`); everything here is a Trust route with a Trust
 * shape (flat paths, snake_case, integer minor units). A field that
 * differs between the two is a bug, not a rename, so the two never share
 * a type.
 *
 * shortcut: the handoff names these routes but does not give their
 * response schemas, so every field the UI does not strictly need is
 * optional and every state is read as a plain string with a label
 * fallback. Ask the backend owner for the real schemas before depending
 * on a field here, and tighten these types when they arrive.
 */

/* ---- Identity (KYC) ---------------------------------------------------- */

export type KycState = {
  /** One of not_submitted | pending | approved | rejected. */
  status: string;
  /** Why, when it was rejected or more was asked for. */
  reason?: string | null;
  submitted_at?: IsoDateTime | null;
  reviewed_at?: IsoDateTime | null;
};

/**
 * Keys into the catalogue, not words: read them through `t` —
 * `t(kycLabel[status] ?? status)`. The fallback is the provider's own
 * code, which is left alone rather than guessed at, and which `t` hands
 * back unchanged because it is not a key.
 */
export const kycLabel: Record<string, MessageKey> = {
  not_submitted: "label.kyc.not_started",
  not_started: "label.kyc.not_started",
  pending: "label.kyc.in_review",
  in_review: "label.kyc.in_review",
  approved: "label.kyc.approved",
  rejected: "label.kyc.rejected",
  info_requested: "label.kyc.info_requested",
};

export const kycTone: Record<
  string,
  "neutral" | "credit" | "caution" | "alert" | "info"
> = {
  not_submitted: "neutral",
  not_started: "neutral",
  pending: "info",
  in_review: "info",
  approved: "credit",
  rejected: "alert",
  info_requested: "caution",
};

/* ---- Confirmed service documents ---------------------------------------
   These are the live service's own documents, field for field, as probed
   against the staging host in Phase 1. They are deliberately kept apart
   from the UI types above: a screen reads the camelCase shape it was
   written for, and the adapters in this section are the only place the
   two meet. A field that is absent here is absent from the service, not
   renamed by us.
   ------------------------------------------------------------------------ */

export type AuthMeDocument = {
  id: string;
  full_name: string;
  email: string;
  role?: string;
  account_number?: string;
};

export type ProfileDocument = AuthMeDocument & {
  email_verified?: boolean;
  created_at?: IsoDateTime;
};

export type LoginDocument = {
  access_token: string;
  token_type?: string;
  expires_at?: IsoDateTime;
  user?: AuthMeDocument;
  account_number?: string;
};

export type KycDocument = {
  status: string;
  /**
   * The service returns the latest submission as an object or null. Only
   * the outer field is confirmed; `submitted_at` is read when present and
   * treated as absent otherwise, never derived from something else.
   */
  latest_submission?: { submitted_at?: IsoDateTime | null } | null;
  review_reason?: string | null;
  reviewed_at?: IsoDateTime | null;
};

export type PrimaryCurrencyDocument = { primary_currency: string };

export type CurrencyBalancesDocument = {
  primary_currency?: string;
  balances?: CurrencyBalance[];
};

export type Session = {
  id: string;
  created_at?: IsoDateTime;
  expires_at?: IsoDateTime;
  is_current?: boolean;
};

export type SessionList = {
  sessions: Session[];
  active_count?: number;
};

/** `/auth/me` or `/profile` → the customer shape the screens already use. */
export function toCustomer(doc: AuthMeDocument | ProfileDocument): Customer {
  const parts = doc.full_name.trim().split(/\s+/).filter(Boolean);
  return {
    id: doc.id,
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
    email: doc.email,
    // `/auth/me` omits these two; it is not the same as their being false.
    emailVerified:
      "email_verified" in doc ? doc.email_verified : undefined,
    customerSince: "created_at" in doc ? doc.created_at : undefined,
    accountNumber: doc.account_number,
    role: doc.role,
  };
}

/** `/kyc/status` → the identity screen's state. */
export function toKyc(doc: KycDocument): KycState {
  return {
    status: doc.status,
    reason: doc.review_reason ?? null,
    submitted_at: doc.latest_submission?.submitted_at ?? null,
    reviewed_at: doc.reviewed_at ?? null,
  };
}

/** `/settings/primary-currency` → the one code the Currency screen reads. */
export function toPrimaryCurrency(
  doc: PrimaryCurrencyDocument,
): PrimaryCurrency {
  return { currency: doc.primary_currency };
}

/* ---- Dashboard documents -------------------------------------------------
   The landing page reads four things from the service: the account and its
   balance, the ledger, the savings pots and the unread-notification count.

   These routes and their documents are confirmed by the API reference:
   `/v1/accounts` (a `data` list), `/v1/transactions` (a `data` list with a
   `nextCursor`), `/savings/pots` (the read-only Home compatibility list)
   and `/v1/notifications/unread-count`. Every adapter is strict in one
   direction: a field it cannot read as the type it needs is a `ShapeError`,
   which the screen draws as its ordinary error state. Nothing is defaulted
   into a plausible number, so a wrong guess shows up as an error on the
   dashboard rather than as a wrong balance.
   ------------------------------------------------------------------------ */

export const DASHBOARD_ROUTES = {
  account: "/v1/accounts",
  ledger: "/v1/transactions",
  pots: "/savings/pots",
  notifications: "/notifications",
  unreadCount: "/v1/notifications/unread-count",
} as const;

/**
 * A document that does not carry what the screen needs, in a form it can
 * read. It names the route and the field, never a value, so it is safe to
 * log.
 */
export class ShapeError extends Error {
  constructor(
    public route: string,
    public field: string,
  ) {
    super(`${route} did not return "${field}" in a form this app can read.`);
    this.name = "ShapeError";
  }
}

type Bag = Record<string, unknown>;

const isBag = (value: unknown): value is Bag =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function firstOf(bag: Bag, keys: string[]): unknown {
  for (const key of keys) {
    if (bag[key] !== undefined && bag[key] !== null) return bag[key];
  }
  return undefined;
}

/** Integer minor units, or nothing. A float or a string is not money. */
function maybeMinor(bag: Bag, route: string, keys: string[]) {
  const value = firstOf(bag, keys);
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new ShapeError(route, keys[0]);
  }
  return value;
}

function needMinor(bag: Bag, route: string, keys: string[]) {
  const value = maybeMinor(bag, route, keys);
  if (value === undefined) throw new ShapeError(route, keys[0]);
  return value;
}

function maybeText(bag: Bag, keys: string[]) {
  const value = firstOf(bag, keys);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" && value.trim() ? value : undefined;
}

function needText(bag: Bag, route: string, keys: string[]) {
  const value = maybeText(bag, keys);
  if (value === undefined) throw new ShapeError(route, keys[0]);
  return value;
}

/** A timestamp that parses. `lisbonDay` and the formatters throw on one that does not. */
function needTime(bag: Bag, route: string, keys: string[]) {
  const value = maybeText(bag, keys);
  if (value === undefined || Number.isNaN(Date.parse(value))) {
    throw new ShapeError(route, keys[0]);
  }
  return value;
}

/**
 * The rows of a list document, in whichever envelope it arrived. Unlike
 * `asList`, a document with no list in it at all is an error and not an
 * empty list: an unrecognised shape must not read as "you have no money".
 */
function rowsOf(doc: unknown, route: string, keys: string[]): Bag[] {
  let rows: unknown;
  if (Array.isArray(doc)) rows = doc;
  else if (isBag(doc)) {
    for (const key of [...keys, "items", "data", "results"]) {
      if (Array.isArray(doc[key])) {
        rows = doc[key];
        break;
      }
    }
  }
  if (!Array.isArray(rows)) throw new ShapeError(route, keys[0]);
  return rows.map((row) => {
    if (!isBag(row)) throw new ShapeError(route, keys[0]);
    return row;
  });
}

/* ---- Account ------------------------------------------------------------ */

/** ASSUMED: `/account` is one account, or an envelope holding some. */
export function toAccounts(doc: unknown): { data: Account[] } {
  const route = DASHBOARD_ROUTES.account;
  const rows =
    isBag(doc) && ("account_number" in doc || "balance_minor" in doc)
      ? [doc]
      : rowsOf(doc, route, ["accounts"]);
  if (!rows.length) throw new ShapeError(route, "account_number");

  return {
    data: rows.map((row) => {
      const accountNumber = needText(row, route, ["account_number"]);
      const currency = maybeText(row, ["currency", "currency_code"]);
      // The app draws every figure in one currency. A balance in another
      // would be printed with the wrong symbol, so it is refused instead.
      if (currency && currency.toUpperCase() !== CURRENCY.toUpperCase()) {
        throw new ShapeError(route, "currency");
      }
      const current = needMinor(row, route, [
        "balance_minor",
        "current_balance_minor",
        "ledger_balance_minor",
      ]);
      const status = maybeText(row, ["status"])?.toLowerCase();
      return {
        id: maybeText(row, ["id"]) ?? accountNumber,
        type: "current",
        name:
          maybeText(row, ["name", "account_name"]) ??
          msg(currentLocale(), "site.nav.currentAccount"),
        // The service holds none of these. Empty, never made up.
        iban: maybeText(row, ["iban"]) ?? "",
        nib: maybeText(row, ["nib"]) ?? "",
        bic: maybeText(row, ["bic"]) ?? "",
        currency: "EUR",
        balance: {
          current,
          // ASSUMED: when the service names no separate available figure,
          // the one balance it sends is the one that can be spent.
          available:
            maybeMinor(row, route, [
              "available_balance_minor",
              "available_minor",
            ]) ?? current,
        },
        overdraft: null,
        interestAer: null,
        status:
          status === "restricted" ||
          status === "frozen" ||
          status === "closed"
            ? status
            : "active",
        openedAt: maybeText(row, ["created_at", "opened_at"]) ?? "",
        holders: [],
        accountNumber,
      } satisfies Account;
    }),
  };
}

/* ---- Ledger ------------------------------------------------------------- */

const MONEY_IN = new Set(["credit", "in", "incoming", "inflow", "deposit", "cr"]);
const MONEY_OUT = new Set([
  "debit",
  "out",
  "outgoing",
  "outflow",
  "withdrawal",
  "dr",
]);

const BOOKED = new Set([
  "booked",
  "posted",
  "completed",
  "complete",
  "settled",
  "success",
  "succeeded",
]);
const DECLINED = new Set(["declined", "failed", "rejected", "denied"]);
const REVERSED = new Set(["reversed", "refunded", "cancelled", "canceled", "voided"]);

const KIND: Record<string, TransactionType> = {
  card: "card",
  atm: "atm",
  fee: "fee",
  charge: "fee",
  interest: "interest",
  refund: "refund",
  cheque: "cheque",
  check: "cheque",
  direct_debit: "direct_debit",
  standing_order: "standing_order",
  sepa_transfer: "sepa_transfer",
  transfer: "transfer",
  transfer_reversal: "adjustment",
  admin_balance_adjustment: "adjustment",
  crypto_deposit: "transfer",
  currency_conversion: "transfer",
  adjustment: "adjustment",
  reversal: "adjustment",
};

function toTransaction(row: Bag, route: string): Transaction {
  const id = needText(row, route, ["id", "entry_id", "transaction_id"]);
  const raw = needMinor(row, route, ["amount_minor", "amount_in_minor"]);

  // The ledger either signs the amount or says which way it went. A
  // direction word, if one is present, wins; with none, the sign is read
  // as it stands (positive in, negative out).
  let direction: "in" | "out" | null = null;
  let kindWord: string | undefined;
  for (const key of [
    "direction",
    "entry_type",
    "side",
    "type",
    "kind",
    "transaction_type",
  ]) {
    const word = maybeText(row, [key])?.toLowerCase();
    if (!word) continue;
    if (MONEY_IN.has(word)) direction ??= "in";
    else if (MONEY_OUT.has(word)) direction ??= "out";
    else kindWord ??= word;
  }
  const amount =
    direction === "in"
      ? Math.abs(raw)
      : direction === "out"
        ? -Math.abs(raw)
        : raw;

  const statusWord = maybeText(row, ["status", "state"])?.toLowerCase();
  const status: TransactionStatus =
    statusWord === undefined || BOOKED.has(statusWord)
      ? "booked"
      : DECLINED.has(statusWord)
        ? "declined"
        : REVERSED.has(statusWord)
          ? "reversed"
          : // Anything unrecognised is shown as not final, never as booked.
            "pending";

  // A kind the app has no word for is a plain transfer: it moved money and
  // nothing more is known about it.
  const type: TransactionType = (kindWord && KIND[kindWord]) || "transfer";

  const createdAt = needTime(row, route, [
    "created_at",
    "posted_at",
    "booked_at",
    "timestamp",
  ]);

  const counterpartyField = row.counterparty;
  const counterpartyAccount = maybeText(row, [
    "counterparty_account_number",
    "counterparty_account",
  ]);
  const description =
    maybeText(row, ["description", "narration", "memo", "reference"]) ?? "";
  const name =
    (isBag(counterpartyField)
      ? maybeText(counterpartyField, ["name"])
      : typeof counterpartyField === "string"
        ? counterpartyField
        : undefined) ??
    maybeText(row, ["counterparty_name", "beneficiary_name", "party_name"]) ??
    // The dashboard ledger sends only the other account's number. Mask it:
    // the full number belongs on the transaction, not the home page.
    (counterpartyAccount ? maskIban(counterpartyAccount) : undefined) ??
    (description ||
      msg(currentLocale(), `label.txnType.${type}` as MessageKey));

  return {
    id,
    accountId: maybeText(row, ["account_id", "account_number"]) ?? "",
    amount,
    balanceAfter:
      maybeMinor(row, route, [
        "balance_after_minor",
        "running_balance_minor",
        "balanceAfter",
      ]) ?? null,
    status,
    type,
    // The service sends no spending category. Direction and kind are what
    // is known, so that is all the category says.
    category:
      amount > 0 ? "income" : type === "transfer" ? "transfers" : "general",
    description: description || name,
    counterparty: { name },
    reference: maybeText(row, ["reference"]),
    createdAt,
    bookedAt:
      status === "pending"
        ? null
        : (maybeText(row, ["booked_at", "posted_at"]) ?? createdAt),
    disputable: false,
  };
}

/**
 * A page of dashboard transactions: `data` rows plus a `nextCursor`, as
 * `GET /v1/transactions` returns them. The older page-number envelope is
 * still read for routes that page that way.
 */
export function toTransactionPage(
  doc: unknown,
  options: { limit?: number; direction?: "in" | "out" } = {},
): Page<Transaction> {
  const route = DASHBOARD_ROUTES.ledger;
  let data = rowsOf(doc, route, ["entries", "transactions"]).map((row) =>
    toTransaction(row, route),
  );

  let nextCursor: string | null = null;
  if (isBag(doc)) {
    const page = Number(doc.page);
    const size = Number(doc.page_size);
    const total = Number(doc.total);
    if (
      Number.isInteger(page) &&
      Number.isInteger(size) &&
      Number.isInteger(total) &&
      page * size < total
    ) {
      nextCursor = String(page + 1);
    } else if (typeof doc.nextCursor === "string") {
      nextCursor = doc.nextCursor;
    } else if (typeof doc.next_cursor === "string") {
      nextCursor = doc.next_cursor;
    }
  }

  if (options.direction) {
    data = data.filter((t) =>
      options.direction === "in" ? t.amount > 0 : t.amount < 0,
    );
  }
  if (options.limit) data = data.slice(0, options.limit);
  return { data, nextCursor };
}

/* ---- Spending insight --------------------------------------------------- */

const SPENDING_CATEGORIES = new Set<SpendingCategory>([
  "groceries",
  "eating_out",
  "transport",
  "bills",
  "shopping",
  "entertainment",
  "health",
  "travel",
  "housing",
  "income",
  "savings",
  "transfers",
  "cash",
  "general",
]);

/** An unrecognised category is shown as General, never guessed at. */
function toSpendingCategory(word: string): SpendingCategory {
  const key = word.toLowerCase().replace(/[\s-]+/g, "_");
  return SPENDING_CATEGORIES.has(key as SpendingCategory)
    ? (key as SpendingCategory)
    : "general";
}

/**
 * `GET /v1/insights/spending` → the dashboard's spending panel.
 *
 * `byCategory` is the breakdown the service documents; `categoryBreakdown`
 * carries the same rows and is read when the first is absent. A month with
 * no categorisation is an empty breakdown, not an error.
 */
export function toSpending(doc: unknown): SpendingInsight {
  const route = "/v1/insights/spending";
  if (!isBag(doc)) throw new ShapeError(route, "month");

  const rows = firstOf(doc, [
    "byCategory",
    "by_category",
    "categoryBreakdown",
    "category_breakdown",
  ]);
  const byCategory = Array.isArray(rows)
    ? rows
        .map((row) => {
          if (!isBag(row)) throw new ShapeError(route, "byCategory");
          return {
            category: toSpendingCategory(needText(row, route, ["category"])),
            amount: needMinor(row, route, ["amount", "amount_minor"]),
            count: maybeMinor(row, route, ["count"]) ?? 0,
          };
        })
        .sort((a, b) => b.amount - a.amount)
    : [];

  return {
    month: needText(doc, route, ["month"]),
    moneyIn: needMinor(doc, route, ["moneyIn", "money_in"]),
    moneyOut: needMinor(doc, route, ["moneyOut", "money_out"]),
    previousMonthOut: needMinor(doc, route, [
      "previousMonthOut",
      "previous_month_out",
    ]),
    byCategory,
  };
}

/* ---- Pots --------------------------------------------------------------- */

const TINTS: PotTint[] = ["blush", "butter", "sky", "mint", "lilac"];

/** The service has no colour for a pot; this picks one that stays put. */
function tintFor(id: string): PotTint {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[hash % TINTS.length];
}

/** `/savings/pots` is the read-only Home compatibility list: `id`, `name`, `balance_minor`, `target_minor`. */
export function toPots(doc: unknown): { data: Pot[] } {
  const route = DASHBOARD_ROUTES.pots;
  return {
    data: rowsOf(doc, route, ["pots", "savings"]).map((row) => {
      const id = needText(row, route, ["id", "pot_id"]);
      const tint = maybeText(row, ["tint", "color"]);
      const targetDate = maybeText(row, ["target_date"]);
      return {
        id,
        accountId: maybeText(row, ["account_id"]) ?? "",
        name: needText(row, route, ["name", "title"]),
        balance: needMinor(row, route, [
          "balance_minor",
          "saved_minor",
          "amount_minor",
        ]),
        target:
          maybeMinor(row, route, [
            "target_minor",
            "target_amount_minor",
            "goal_minor",
          ]) ?? null,
        targetDate:
          targetDate && !Number.isNaN(Date.parse(targetDate))
            ? targetDate
            : null,
        tint: TINTS.includes(tint as PotTint) ? (tint as PotTint) : tintFor(id),
        roundUps: row.round_ups === true,
        interestAccrued:
          maybeMinor(row, route, ["interest_accrued_minor"]) ?? 0,
        createdAt: maybeText(row, ["created_at"]) ?? "",
      } satisfies Pot;
    }),
  };
}

/* ---- Notifications ------------------------------------------------------ */

/**
 * The unread badge, from `GET /v1/notifications/unread-count`. The supplied
 * contract names the route but not the field, so the names the service uses
 * elsewhere for the same number are all read.
 */
export function toUnreadCount(doc: unknown): { count: number } {
  const route = DASHBOARD_ROUTES.unreadCount;
  if (typeof doc === "number" && Number.isSafeInteger(doc) && doc >= 0) {
    return { count: doc };
  }
  if (isBag(doc)) {
    const stated = firstOf(doc, [
      "unreadCount",
      "unread_count",
      "count",
      "unread",
    ]);
    if (typeof stated === "number" && Number.isSafeInteger(stated) && stated >= 0) {
      return { count: stated };
    }
  }
  throw new ShapeError(route, "unreadCount");
}

const NOTIFICATION_KINDS: ReadonlySet<string> = new Set<NotificationKind>([
  "payment_in",
  "payment_out",
  "payment_held",
  "payment_released",
  "payment_returned",
  "card",
  "security",
  "savings",
  "statement",
  "cheque",
]);

/**
 * ASSUMED: `/notifications` is a list, bare or in an envelope, whose rows
 * carry an id, a title or a body, a timestamp and some read marker
 * (`read_at`, `is_read` or `read`). The service documents none of it yet,
 * so a row with none of those is a ShapeError and not an empty inbox.
 *
 * The service has no `unread` filter that has been confirmed, so that view
 * is cut here, client-side, from the page that came back. Paging uses the
 * same `page` / `page_size` / `total` envelope as the ledger.
 */
export function toNotificationPage(
  doc: unknown,
  options: { unreadOnly?: boolean } = {},
): Page<AppNotification> {
  const route = DASHBOARD_ROUTES.notifications;
  let data = rowsOf(doc, route, ["notifications"]).map(
    (row): AppNotification => {
      const id = needText(row, route, ["id", "notification_id"]);
      const createdAt = needTime(row, route, ["created_at", "timestamp"]);
      const title = maybeText(row, ["title", "subject", "heading"]) ?? "";
      const body = maybeText(row, ["body", "message", "description"]) ?? "";
      if (!title && !body) throw new ShapeError(route, "title");

      let readAt: string | null;
      if ("read_at" in row) {
        readAt = maybeText(row, ["read_at"]) ?? null;
      } else if (typeof row.is_read === "boolean") {
        readAt = row.is_read ? createdAt : null;
      } else if (typeof row.read === "boolean") {
        readAt = row.read ? createdAt : null;
      } else {
        throw new ShapeError(route, "read_at");
      }

      const word = maybeText(row, ["kind", "type", "category"])?.toLowerCase();
      // An unknown kind draws the neutral document icon; it is never
      // guessed into something that sounds more specific.
      const kind = (
        word && NOTIFICATION_KINDS.has(word) ? word : "statement"
      ) as NotificationKind;

      // Only a path inside the app is followed. Anything else, including a
      // protocol-relative `//host`, is dropped rather than linked.
      const link = maybeText(row, ["href", "url", "link"]);
      const href =
        link && link.startsWith("/") && !link.startsWith("//") ? link : null;

      return {
        id,
        kind,
        title: title || body,
        body: title ? body : "",
        href,
        createdAt,
        readAt,
      };
    },
  );

  let nextCursor: string | null = null;
  if (isBag(doc)) {
    const page = Number(doc.page);
    const size = Number(doc.page_size);
    const total = Number(doc.total);
    if (
      Number.isInteger(page) &&
      Number.isInteger(size) &&
      Number.isInteger(total) &&
      page * size < total
    ) {
      nextCursor = String(page + 1);
    } else if (typeof doc.next_cursor === "string") {
      nextCursor = doc.next_cursor;
    }
  }

  if (options.unreadOnly) data = data.filter((n) => !n.readAt);
  return { data, nextCursor };
}

/* ---- Crypto deposits ---------------------------------------------------- */

export type CryptoMethod = {
  id: string;
  /** "Bitcoin", "USDT". Falls back to the asset code. */
  name?: string;
  asset: string;
  /** "Bitcoin", "TRC20". */
  network?: string;
  /** Where to send, when the method carries a fixed address. */
  address?: string;
  min_amount_minor?: number;
  enabled?: boolean;
};

export type CryptoDeposit = {
  id: string;
  /** awaiting_payment | submitted | under_review | credited | rejected | cancelled */
  status: string;
  asset?: string;
  network?: string;
  /** What the customer said they sent, in minor units. */
  amount_minor?: number;
  currency?: string;
  /** The backend's own figure for the deposit, never calculated here. */
  quoted_amount_minor?: number;
  address?: string;
  transaction_hash?: string | null;
  created_at?: IsoDateTime;
};

export const cryptoStatusLabel: Record<string, MessageKey> = {
  awaiting_payment: "label.cryptoStatus.awaiting_deposit",
  awaiting_deposit: "label.cryptoStatus.awaiting_deposit",
  pending: "label.cryptoStatus.awaiting_deposit",
  submitted: "label.cryptoStatus.checking",
  under_review: "label.cryptoStatus.under_review",
  credited: "label.cryptoStatus.credited",
  completed: "label.cryptoStatus.credited",
  rejected: "label.cryptoStatus.rejected",
  cancelled: "label.cryptoStatus.cancelled",
  expired: "label.cryptoStatus.expired",
};

export const cryptoTone: Record<
  string,
  "neutral" | "credit" | "caution" | "alert" | "info"
> = {
  awaiting_payment: "caution",
  awaiting_deposit: "caution",
  pending: "caution",
  submitted: "info",
  under_review: "info",
  credited: "credit",
  completed: "credit",
  rejected: "alert",
  cancelled: "neutral",
  expired: "neutral",
};

/* ---- Currency ----------------------------------------------------------- */

export type CurrencyBalance = {
  currency: string;
  balance_minor: number;
  is_primary?: boolean;
};

export type CurrencyQuote = {
  quote_id: string;
  from_currency: string;
  to_currency: string;
  amount_minor: number;
  converted_amount_minor: number;
  rate?: number | string;
  expires_at?: IsoDateTime;
};

export type Conversion = {
  id: string;
  from_currency: string;
  to_currency: string;
  amount_minor: number;
  converted_amount_minor: number;
  rate?: number | string;
  created_at?: IsoDateTime;
  status?: string;
};

export type PrimaryCurrency = { currency: string };

/* ---- Shared helpers ----------------------------------------------------- */

/**
 * Integer minor units in the currency's own scale: `1000 EUR` is €10.00,
 * and the same number in a currency without cents is not. The exponent is
 * asked of the formatter rather than assumed to be two, because assuming
 * it is how a yen balance ends up two decimal places wrong.
 */
export function minor(value: number, currency: string) {
  try {
    const format = new Intl.NumberFormat(intlLocale(currentLocale()), {
      style: "currency",
      currency,
    });
    const exponent = format.resolvedOptions().maximumFractionDigits ?? 2;
    return format.format(value / 10 ** exponent);
  } catch {
    // An unrecognised code still has to render something honest.
    return `${currency} ${(value / 100).toFixed(2)}`;
  }
}

/** `0.00000123 BTC` — an asset amount, which is not a minor-unit figure. */
export function asset(value: number | string, code: string) {
  const figure = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(figure)) return `${value} ${code}`;
  return `${new Intl.NumberFormat(intlLocale(currentLocale()), {
    maximumFractionDigits: 8,
  }).format(figure)} ${code}`;
}

/**
 * The list envelope for these routes is not pinned down by the handoff, so
 * accept the shapes a REST service plausibly returns rather than throwing
 * on the one it happened to send.
 */
export function asList<T>(payload: unknown, ...keys: string[]): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const bag = payload as Record<string, unknown>;
    for (const key of [...keys, "data", "items", "results"]) {
      if (Array.isArray(bag[key])) return bag[key] as T[];
    }
  }
  return [];
}

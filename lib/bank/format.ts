import type {
  PaymentPurpose,
  PaymentStatus,
  Cents,
  SpendingCategory,
  TransactionStatus,
  TransactionType,
} from "./types";
import type { MessageKey } from "@/lib/i18n/messages";
import { intlLocale } from "@/lib/i18n/locales";
import { currentLocale } from "@/lib/i18n/store";
import { msg } from "@/lib/i18n/translate";

/**
 * The currency the whole bank renders in. The product is a Portuguese
 * bank, so the money is euro; the value comes from a NEXT_PUBLIC_
 * variable, which is inlined at build time, so the server and the
 * browser agree and nothing shifts under hydration.
 */
export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? "EUR";

/**
 * The symbol is the same in every language for the currencies this ships
 * with, and an input prefix does not have a locale-dependent position, so
 * this one stays a constant.
 */
export const CURRENCY_SYMBOL = "€";

const TZ = "Europe/Lisbon";

type Formatters = ReturnType<typeof build>;

/**
 * Formatters are rebuilt when the language changes, never per render.
 * The cash is the same in euro; only the separators, digit shapes and
 * date order change with the language.
 */
let builtFor: string | null = null;
let built: Formatters;

function build() {
  const locale = intlLocale(currentLocale());
  return {
    currency: new Intl.NumberFormat(locale, {
      style: "currency",
      currency: CURRENCY,
    }),
    currencyWhole: new Intl.NumberFormat(locale, {
      style: "currency",
      currency: CURRENCY,
      maximumFractionDigits: 0,
    }),
    dayFmt: new Intl.DateTimeFormat(locale, {
      timeZone: TZ,
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
    shortDate: new Intl.DateTimeFormat(locale, {
      timeZone: TZ,
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    dayMonth: new Intl.DateTimeFormat(locale, {
      timeZone: TZ,
      day: "numeric",
      month: "short",
    }),
    timeFmt: new Intl.DateTimeFormat(locale, {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
    }),
    monthFmt: new Intl.DateTimeFormat(locale, {
      timeZone: TZ,
      month: "long",
      year: "numeric",
    }),
    hourFmt: new Intl.DateTimeFormat(locale, {
      timeZone: TZ,
      hour: "numeric",
      hour12: false,
    }),
  };
}

function formatters() {
  const locale = currentLocale();
  if (locale !== builtFor) {
    builtFor = locale;
    built = build();
  }
  return built;
}

/** €1,234.56, or 1.234,56 € in German. Cents in, never euros. */
export function money(cents: Cents) {
  return formatters().currency.format(cents / 100);
}

/** €1,235, for axes and headline figures where cents are noise. */
export function moneyWhole(cents: Cents) {
  return formatters().currencyWhole.format(Math.round(cents / 100));
}

/**
 * A signed amount the way a statement prints it: money in carries a plus,
 * money out carries nothing. A minus on every card payment is a wall of
 * dashes down the right edge, and the direction is already said by the
 * plus being absent.
 */
export function signedMoney(cents: Cents) {
  return cents > 0 ? `+${money(cents)}` : money(Math.abs(cents));
}

/**
 * The units and the cents apart, so the cents can be set smaller.
 * Read through formatToParts: some languages write 1.234,56 and some
 * write ١٬٢٣٤٫٥٦, so splitting on "." would hand back the wrong halves.
 */
export function moneyParts(cents: Cents) {
  const parts = formatters().currency.formatToParts(Math.abs(cents) / 100);
  let whole = "";
  let fraction = "";
  for (const part of parts) {
    if (part.type === "integer" || part.type === "group") whole += part.value;
    if (part.type === "fraction") fraction = part.value;
  }
  return { negative: cents < 0, whole, fraction: fraction || "00" };
}

export function formatIban(iban: string) {
  return iban
    .replace(/\s/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

/**
 * The 21-digit Portuguese NIB, grouped the way it is printed on a
 * statement: a four-digit bank code, a four-digit branch, the eleven-digit
 * account number and two check digits. It is the last 21 characters of the
 * IBAN, so it is derived rather than stored.
 */
export function formatNib(nib: string) {
  return nib
    .replace(/\D/g, "")
    .replace(/(\d{4})(\d{4})(\d{11})(\d{2})/, "$1 $2 $3 $4");
}

/** The NIB inside an IBAN. */
export function nibFromIban(iban: string) {
  return iban.replace(/\s/g, "").slice(4);
}

/**
 * The bank code inside an IBAN: the four digits that follow the country
 * code and the two check digits. It names the institution in the same way
 * a sort code used to.
 */
export function bankCodeFromIban(iban: string) {
  return iban.replace(/\s/g, "").slice(4, 8);
}

export function maskIban(iban: string) {
  return `••••${iban.replace(/\s/g, "").slice(-4)}`;
}

/**
 * A NIB built from its four parts, with the last two digits worked out
 * the way the Portuguese interbank network works them out: ninety-eight
 * less the remainder of the nineteen digits before them, read as the
 * number they spell, divided by ninety-seven.
 *
 * The rule is written down here rather than a table of numbers being
 * copied, so that every account the product invents is one that would
 * pass the check rather than one that merely looks like it.
 */
export function nibFor(bankCode: string, branch: string, account: string) {
  const first19 = `${bankCode}${branch}${account}`;
  let remainder = 0;
  for (const ch of `${first19}00`)
    remainder = (remainder * 10 + Number(ch)) % 97;
  return `${first19}${String(98 - remainder).padStart(2, "0")}`;
}

/**
 * The IBAN a Portuguese account is addressed by. Every Portuguese IBAN
 * starts PT50: the country's NIB is built so that the check digits of the
 * IBAN are always those two, which is why they can be written down rather
 * than calculated.
 */
export function ibanFor(bankCode: string, branch: string, account: string) {
  return `PT50${nibFor(bankCode, branch, account)}`;
}

/**
 * Whether an IBAN is structurally possible: the country code, the length
 * that country uses, and the ISO 7064 mod-97 check. It is a spell-check,
 * not a lookup — a structurally perfect IBAN can belong to nobody, and
 * the server and the provider are what settle that. Returns null when
 * there is nothing to say.
 */
export function ibanProblem(iban: string): string | null {
  const locale = currentLocale();
  const clean = iban.replace(/\s/g, "").toUpperCase();
  if (!clean) return msg(locale, "format.iban.required");
  if (!/^[A-Z]{2}/.test(clean))
    return msg(locale, "format.iban.country");
  if (clean.startsWith("PT") && clean.length !== 25)
    return msg(locale, "format.iban.ptLength");
  if (clean.length < 15 || clean.length > 34)
    return msg(locale, "format.iban.length");
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(clean))
    return msg(locale, "format.iban.character");
  // Move the first four characters to the end, letters to numbers, and the
  // remainder has to be 1.
  const rearranged = clean.slice(4) + clean.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (c) =>
    String(c.charCodeAt(0) - 55),
  );
  let remainder = 0;
  for (const ch of digits) remainder = (remainder * 10 + Number(ch)) % 97;
  if (remainder !== 1)
    return msg(locale, "format.iban.checksum");
  return null;
}

/**
 * Parse "12.50" or "€1,200" into cents; null if it is not an amount.
 *
 * Anything that is not a digit or the decimal point is dropped rather
 * than stripped by name, so the field keeps working if the currency
 * changes: typing a euro sign into a euro build used to leave it in the
 * string and fail the test below.
 */
export function parseAmount(input: string): Cents | null {
  const cleaned = input.replace(/[^\d.]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/**
 * The Lisbon calendar day an instant falls on, as YYYY-MM-DD. Pinned to
 * en-CA because the value is a sortable key, never something a customer
 * reads; the formatters above are the display side.
 */
const keyFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The Lisbon calendar day an instant falls on, as YYYY-MM-DD. */
export function lisbonDay(iso: string | Date) {
  return keyFmt.format(typeof iso === "string" ? new Date(iso) : iso);
}

/**
 * Calendar-date strings are read at midday UTC, so the formatted day is
 * the same whichever side of midnight the Lisbon offset lands on.
 */
function fromDateOnly(date: string) {
  return new Date(`${date}T12:00:00Z`);
}

export function formatDate(iso: string) {
  return formatters().shortDate.format(
    iso.length === 10 ? fromDateOnly(iso) : new Date(iso),
  );
}

export function formatDayMonth(iso: string) {
  return formatters().dayMonth.format(
    iso.length === 10 ? fromDateOnly(iso) : new Date(iso),
  );
}

export function formatTime(iso: string) {
  return formatters().timeFmt.format(new Date(iso));
}

export function formatMonth(period: string) {
  return formatters().monthFmt.format(fromDateOnly(`${period}-15`));
}

/** "Today", "Yesterday", or "Monday 21 September", for list day headings. */
export function dayHeading(day: string, now = new Date()) {
  const locale = currentLocale();
  const today = lisbonDay(now);
  const yesterday = lisbonDay(new Date(now.getTime() - 86_400_000));
  if (day === today) return msg(locale, "date.today");
  if (day === yesterday) return msg(locale, "date.yesterday");
  return formatters().dayFmt.format(fromDateOnly(day));
}

/** "Just now", "12 min ago", "3 hr ago", then a date. */
export function relativeTime(iso: string, now = Date.now()) {
  const locale = currentLocale();
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return msg(locale, "date.justNow");
  if (min < 60) return msg(locale, "date.minAgo", { count: min });
  const hr = Math.floor(min / 60);
  if (hr < 24) return msg(locale, "date.hrAgo", { count: hr });
  const days = Math.floor(hr / 24);
  if (days === 1) return msg(locale, "date.yesterday");
  if (days < 7) return msg(locale, "date.daysAgo", { count: days });
  return formatDate(iso);
}

export function greeting(now = new Date()) {
  const locale = currentLocale();
  const hour = Number(formatters().hourFmt.format(now));
  if (hour < 12) return msg(locale, "greeting.morning");
  if (hour < 18) return msg(locale, "greeting.afternoon");
  return msg(locale, "greeting.evening");
}

/**
 * The six label maps are keys into the catalogue, not words: read them
 * through `t` — `t(categoryLabel[txn.category])`. Grouping them here
 * keeps the vocabulary in one place; the words themselves are in
 * `lib/i18n/messages.ts`, one entry per status, so no two statuses can
 * share a translation by accident and quietly mean the same thing.
 */
export const categoryLabel: Record<SpendingCategory, MessageKey> = {
  groceries: "label.category.groceries",
  eating_out: "label.category.eating_out",
  transport: "label.category.transport",
  bills: "label.category.bills",
  shopping: "label.category.shopping",
  entertainment: "label.category.entertainment",
  health: "label.category.health",
  travel: "label.category.travel",
  housing: "label.category.housing",
  income: "label.category.income",
  savings: "label.category.savings",
  transfers: "label.category.transfers",
  cash: "label.category.cash",
  general: "label.category.general",
};

export const transactionTypeLabel: Record<TransactionType, MessageKey> = {
  card: "label.txnType.card",
  sepa_transfer: "label.txnType.sepa_transfer",
  standing_order: "label.txnType.standing_order",
  direct_debit: "label.txnType.direct_debit",
  transfer: "label.txnType.transfer",
  interest: "label.txnType.interest",
  cheque: "label.txnType.cheque",
  atm: "label.txnType.atm",
  fee: "label.txnType.fee",
  refund: "label.txnType.refund",
  adjustment: "label.txnType.adjustment",
};

export const transactionStatusLabel: Record<TransactionStatus, MessageKey> = {
  pending: "bank.txn.pending",
  booked: "bank.txn.booked",
  declined: "bank.txn.declined",
  reversed: "bank.txn.reversed",
};

export const paymentStatusLabel: Record<PaymentStatus, MessageKey> = {
  requires_authorisation: "label.paymentStatus.requires_authorisation",
  scheduled: "label.paymentStatus.scheduled",
  processing: "label.paymentStatus.processing",
  held: "label.paymentStatus.held",
  completed: "label.paymentStatus.completed",
  cancelled: "label.paymentStatus.cancelled",
  returned: "label.paymentStatus.returned",
  failed: "label.paymentStatus.failed",
};

export const purposeLabel: Record<PaymentPurpose, MessageKey> = {
  friends_family: "label.purpose.friends_family",
  bill: "label.purpose.bill",
  goods_services: "label.purpose.goods_services",
  property: "label.purpose.property",
  investment: "label.purpose.investment",
  safe_account: "label.purpose.safe_account",
  other: "label.purpose.other",
};

export function initials(name: string) {
  return name
    .replace(/[^A-Za-z\s'&-]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

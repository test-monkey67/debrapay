/**
 * The demo build.
 *
 * This repository ships without a backend address, which is fine for the
 * marketing site and useless for anyone who wants to look at the bank. So
 * when no service is configured, any email and password opens a session
 * that is answered from the documents below.
 *
 * The shapes are the service's own, not the screens': the same adapters
 * that read a real response read these, so a screen that works here works
 * against the service. Every figure is invented, which is why the shell
 * says "Demo" wherever a real build says nothing.
 */

const KEY = "debrapay:demo";

export function isDemo() {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function enableDemo() {
  try {
    window.sessionStorage.setItem(KEY, "1");
  } catch {
    // A browser that refuses storage still gets the demo, for this page.
  }
}

export function leaveDemo() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clean up.
  }
}

/** A write the demo will not pretend to have made. */
export class DemoRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DemoRefused";
  }
}

const NOW = Date.now();
const at = (daysAgo: number, hour = 9) =>
  new Date(NOW - daysAgo * 86_400_000 + hour * 3_600_000).toISOString();

const ME = {
  id: "demo-customer",
  full_name: "Amélia Whitlock",
  email: "amelia.whitlock@example.com",
  account_number: "PT50 0035 0000 1234 5678 9",
  role: "customer",
};

const ACCOUNT = {
  id: "demo-account",
  account_number: "PT50 0035 0000 1234 5678 9",
  account_name: "Everyday",
  balance_minor: 428_650,
  available_balance_minor: 401_150,
  currency: "EUR",
  status: "active",
  created_at: at(620),
};

const LEDGER = [
  ["Salary, Lumen Studio", 245_000, "in", "transfer", 2],
  ["Rent, Rua da Prata 42", -90_000, "out", "standing_order", 2],
  ["Continente, Lisbon", -6_842, "out", "card", 1],
  ["Café A Brasileira", -480, "out", "card", 1],
  ["EDP, energy", -7_210, "out", "direct_debit", 3],
  ["Metro de Lisboa", -4_000, "out", "card", 4],
  ["Refund, Zara", 4_990, "in", "refund", 5],
  ["Pingo Doce", -5_318, "out", "card", 6],
  ["Savings pot, Holiday", -25_000, "out", "transfer", 7],
  ["ATM, Millennium BCP", -10_000, "out", "atm", 8],
  ["MEO, phone", -3_499, "out", "direct_debit", 9],
  ["Fitness Hut", -3_990, "out", "card", 11],
  ["Restaurante O Tacho", -3_240, "out", "card", 12],
  ["Pharmacy, Chiado", -1_865, "out", "card", 13],
] as const;

const TRANSACTIONS = LEDGER.map(
  ([description, amount, direction, type, days], index) => ({
    id: `demo-txn-${index + 1}`,
    account_id: ACCOUNT.id,
    account_number: ACCOUNT.account_number,
    amount_minor: Math.abs(amount),
    direction,
    type,
    description,
    counterparty_name: description,
    status: "booked",
    created_at: at(days, 8 + (index % 9)),
    booked_at: at(days, 8 + (index % 9)),
  }),
);

const POTS = {
  pots: [
    {
      id: "pot-holiday",
      account_id: ACCOUNT.id,
      name: "Holiday",
      balance_minor: 184_500,
      target_minor: 300_000,
      created_at: at(300),
    },
    {
      id: "pot-home",
      account_id: ACCOUNT.id,
      name: "Home deposit",
      balance_minor: 620_000,
      target_minor: 3_000_000,
      created_at: at(410),
    },
    {
      id: "pot-tax",
      account_id: ACCOUNT.id,
      name: "Tax set-aside",
      balance_minor: 97_000,
      target_minor: 120_000,
      created_at: at(120),
    },
  ],
};

const SPENDING = {
  month: new Date(NOW).toISOString().slice(0, 7),
  money_in: 249_990,
  money_out: 165_428,
  previous_month_out: 181_300,
  by_category: [
    { category: "housing", amount: 90_000, count: 1 },
    { category: "groceries", amount: 22_160, count: 9 },
    { category: "eating_out", amount: 8_240, count: 6 },
    { category: "bills", amount: 10_709, count: 2 },
    { category: "transport", amount: 4_000, count: 1 },
    { category: "cash", amount: 10_000, count: 1 },
    { category: "shopping", amount: 5_318, count: 2 },
  ],
};

const NOTIFICATIONS = [
  {
    id: "demo-note-1",
    kind: "payment_in",
    title: "Salary received",
    body: "€2,450.00 from Lumen Studio landed in your Everyday account.",
    created_at: at(2, 6),
    read_at: null,
  },
  {
    id: "demo-note-2",
    kind: "card",
    title: "Card used abroad",
    body: "€42.10 at El Corte Inglés, Madrid. No fee applied.",
    created_at: at(4, 15),
    read_at: null,
  },
  {
    id: "demo-note-3",
    kind: "savings",
    title: "Pot goal reached",
    body: "Holiday reached €1,800.00. Interest is paid monthly.",
    created_at: at(6, 10),
    read_at: at(6, 12),
  },
];

const STANDING_ORDERS = {
  data: [
    {
      id: "demo-so-1",
      accountId: ACCOUNT.id,
      name: "Rent",
      amount: 90_000,
      counterparty: "Rua da Prata 42",
      frequency: "monthly",
      nextDate: at(-9).slice(0, 10),
      status: "active",
    },
  ],
};

const DIRECT_DEBITS = {
  data: [
    {
      id: "demo-dd-1",
      accountId: ACCOUNT.id,
      name: "EDP, energy",
      amount: 7_210,
      counterparty: "EDP",
      nextDate: at(-14).slice(0, 10),
      status: "active",
    },
    {
      id: "demo-dd-2",
      accountId: ACCOUNT.id,
      name: "MEO, phone",
      amount: 3_499,
      counterparty: "MEO",
      nextDate: at(-20).slice(0, 10),
      status: "active",
    },
  ],
};

const CARDS = {
  data: [
    {
      id: "demo-card-1",
      accountId: ACCOUNT.id,
      name: "Everyday debit",
      last4: "4821",
      brand: "visa",
      type: "debit",
      status: "active",
      frozen: false,
      limit: 150_000,
    },
  ],
};

/**
 * The document for a path, in the service's shape, or `undefined` when the
 * demo has nothing for it. Missing reads answer with an empty list so a
 * screen can draw its own empty state rather than an error it cannot fix.
 */
export function demoDocument(
  method: string,
  path: string,
  body?: unknown,
): unknown {
  const route = path.split("?")[0];

  if (method !== "GET") {
    // Signing out is the one write that has a sensible answer.
    if (route === "/v1/auth/logout") return null;
    throw new DemoRefused(
      "This is the demo build, so it cannot save changes. Sign in to a live account for that.",
    );
  }

  if (route === "/v1/me" || route === "/profile") return ME;
  if (route === "/v1/auth/login") return { access_token: "demo", customer: ME };
  if (route === "/v1/accounts") return { data: [ACCOUNT] };
  if (route === "/v1/transactions") return { data: TRANSACTIONS, nextCursor: null };
  if (route === "/v1/insights/spending") return SPENDING;
  if (route === "/savings/pots") return POTS;
  if (route === "/v1/notifications/unread-count") return { unreadCount: 2 };
  if (route === "/notifications")
    return { data: NOTIFICATIONS, page: 1, page_size: 20, total: NOTIFICATIONS.length };
  if (route === "/v1/standing-orders") return STANDING_ORDERS;
  if (route === "/v1/direct-debits") return DIRECT_DEBITS;
  if (route === "/v1/cards") return CARDS;
  if (route === "/kyc/status") return { status: "approved" };
  if (route === "/settings/primary-currency") return { primary_currency: "EUR" };

  console.info(`[demo] no document for ${method} ${route}, answering an empty list`);
  void body;
  return { data: [] };
}

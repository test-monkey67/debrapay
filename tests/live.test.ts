import { beforeAll, describe, expect, it } from "vitest";
import { SERVICE_URL, ApiError, setToken } from "@/lib/api/client";
import * as API from "@/lib/api/endpoints";

/**
 * The live journey, against https://api.debrapay.com.
 *
 *   LIVE=1 npx vitest run tests/live.test.ts
 *
 * It creates two throwaway customer accounts, signs one in, and walks the
 * customer routes in order. It never asks for an admin account and it
 * never expects a payment to succeed: a new account has no money, so a
 * transfer must be refused, and that refusal is asserted.
 *
 * Only run it against a service whose data may be written: registering an
 * account and creating a savings goal are real writes.
 */

const LIVE = process.env.LIVE === "1";
const stamp = Date.now();
const alice = { email: `buffylive.a.${stamp}@example.com`, password: "LiveTest123!A" };
const bob = { email: `buffylive.b.${stamp}@example.com`, password: "LiveTest123!B" };

let aliceAccount = "";
let aliceId = "";
let goalId = "";
let bobAccount = "";

async function status(fn: () => Promise<unknown>) {
  try {
    await fn();
    return 200;
  } catch (cause) {
    if (cause instanceof ApiError) return cause.status;
    throw cause;
  }
}

describe.skipIf(!LIVE)("live customer journey", () => {
  beforeAll(() => {
    expect(SERVICE_URL).toContain("api.debrapay.com");
  });

  it("refuses a protected route without a token", async () => {
    setToken(null);
    await expect(API.getV1Accounts()).rejects.toMatchObject({ status: 401 });
  });

  it("registers two customers", async () => {
    const first = await API.register({
      body: { full_name: "Buffy Live A", email: alice.email, password: alice.password },
    });
    expect(first.account_number).toMatch(/^\d{10}$/);
    aliceAccount = first.account_number;
    aliceId = first.id;

    const second = await API.register({
      body: { full_name: "Buffy Live B", email: bob.email, password: bob.password },
    });
    bobAccount = second.account_number;
    expect(bobAccount).toMatch(/^\d{10}$/);
  });

  it("signs in and reads the identity", async () => {
    const session = await API.login(
      { body: { email: alice.email, password: alice.password } },
      { anonymous: true },
    );
    expect(session.access_token.length).toBeGreaterThan(20);
    setToken(session.access_token);

    const me = await API.me();
    expect(me.email).toBe(alice.email);
    expect(me.account_number).toBe(aliceAccount);

    const profile = await API.getProfile();
    expect(profile.id).toBe(aliceId);
    expect(typeof profile.email_verified).toBe("boolean");
  });

  it("reads the six versioned customer resources", async () => {
    const accounts = await API.getV1Accounts();
    expect(accounts.data[0].account_number).toBe(aliceAccount);
    expect(accounts.data[0].balance_minor).toBe(0);

    const transactions = await API.getV1Transactions({ limit: 10 });
    expect(Array.isArray(transactions.data)).toBe(true);

    const spending = await API.getV1InsightsSpending({});
    expect(spending.month).toMatch(/^\d{4}-\d{2}$/);

    const payments = await API.getV1Payments({});
    expect(Array.isArray(payments.data)).toBe(true);

    const notifications = await API.getV1Notifications({ limit: 10 });
    expect(notifications.unreadCount).toBeGreaterThanOrEqual(0);

    const savings = await API.getV1Savings();
    expect(Array.isArray(savings.data)).toBe(true);
  });

  it("serves a statement whose balances agree", async () => {
    const statement = await API.getV1AccountStatement({ page: 1, page_size: 10 });
    expect(statement.account_number).toBe(aliceAccount);
    expect(statement.entries).toEqual([]);
    expect(statement.balance_difference_minor).toBe(0);
  });

  it("reads every supporting customer document", async () => {
    const prefs = await API.getNotificationPreferences();
    expect(typeof prefs.email_transaction_alerts).toBe("boolean");

    const sessions = await API.getSessions();
    expect(sessions.sessions.length).toBeGreaterThan(0);
    expect(sessions.sessions.some((s) => s.is_current)).toBe(true);

    const balances = await API.currencyBalances();
    expect(balances.primary_currency).toBe("EUR");

    const primary = await API.getPrimaryCurrency();
    expect(primary.primary_currency).toBe("EUR");

    const conversions = await API.currencyConversionHistory({});
    expect(conversions.total).toBe(0);

    const transfers = await API.transferHistory({});
    expect(transfers.total).toBe(0);

    const kyc = await API.getKycStatus();
    expect(kyc.status).toBe("not_submitted");

    const methods = await API.listEnabledCryptoDepositMethods();
    expect(Array.isArray(methods.items)).toBe(true);
  });

  it("answers the four placeholder features as unavailable", async () => {
    for (const route of [API.getV1Cards, API.getV1Pots, API.getV1StandingOrders, API.getV1DirectDebits]) {
      const doc = (await route()) as { featureEnabled?: boolean; data?: unknown[] };
      expect(doc.featureEnabled).toBe(false);
      expect(doc.data).toEqual([]);
    }
  });

  it("refuses admin routes to a customer", async () => {
    await expect(API.getAdminDashboard()).rejects.toMatchObject({ status: 403 });
  });

  it("sets a transaction PIN and refuses a bad one", async () => {
    const refusal = await status(() => API.setPin({ body: { pin: "12345", current_password: alice.password } }));
    expect(refusal).toBeGreaterThanOrEqual(400);
    expect(refusal).toBeLessThan(500);

    const pin = await API.setPin({ body: { pin: "1234", current_password: alice.password } });
    expect(pin.configured).toBe(true);

    const state = await API.getPinStatus();
    expect(state.configured).toBe(true);
  });

  it("creates, edits and archives a savings goal", async () => {
    const goal = await API.createSavingsGoal({
      body: { name: "Live test goal", description: "Created by the test suite", target_amount_minor: 50_000 },
    });
    expect(goal.progressBasisPoints).toBe(0);
    goalId = goal.id;

    const edited = await API.updateSavingsGoal({
      goal_id: goalId,
      body: { name: "Live test goal, renamed", target_amount_minor: 75_000 },
    });
    expect(edited.name).toBe("Live test goal, renamed");
    expect(edited.target_amount_minor).toBe(75_000);

    const movements = await API.listSavingsGoalTransactions({ goal_id: goalId });
    expect(movements.data).toEqual([]);

    const archived = await API.archiveSavingsGoal({ goal_id: goalId });
    expect(archived.status).toBe("archived");
  });

  it("refuses a savings movement without money, and without a key", async () => {
    const goal = await API.createSavingsGoal({
      body: { name: "Live refusal goal", target_amount_minor: 10_000 },
    });

    // Insufficient funds: the account holds zero.
    await expect(
      API.contributeToSavingsGoal({
        goal_id: goal.id,
        idempotencyKey: `live-${stamp}-1`,
        body: { amount_minor: 100, pin: "1234" },
      }),
    ).rejects.toBeInstanceOf(ApiError);

    // A movement without an idempotency key is a validation failure.
    const missingKey = await status(async () => {
      const response = await fetch(`${SERVICE_URL}/v1/savings/${goal.id}/contributions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${(await import("@/lib/api/client")).getToken()}`,
        },
        body: JSON.stringify({ amount_minor: 100, pin: "1234" }),
      });
      if (!response.ok) throw new ApiError(response.status, "http", "failed");
    });
    expect(missingKey).toBe(422);
  });

  it("refuses a transfer from an empty account", async () => {
    const failure = await API.transferMoney({
      idempotencyKey: `live-${stamp}-2`,
      body: { destination_account_number: bobAccount, amount_minor: 100, pin: "1234" },
    }).catch((cause) => cause as ApiError);

    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).status).toBeGreaterThanOrEqual(400);
    expect((failure as ApiError).status).toBeLessThan(500);
  });

  it("refuses a malformed destination account number", async () => {
    const failure = await API.transferMoney({
      idempotencyKey: `live-${stamp}-3`,
      body: { destination_account_number: "123", amount_minor: 100, pin: "1234" },
    }).catch((cause) => cause as ApiError);
    expect((failure as ApiError).status).toBe(422);
  });

  it("quotes a conversion and confirms nothing it cannot fund", async () => {
    const quote = await API.quoteCurrencyConversion({ body: { source_amount_minor: 100 } }).catch(
      (cause) => cause as ApiError,
    );
    if (quote instanceof ApiError) {
      expect(quote.status).toBeLessThan(500);
      return;
    }
    const confirmed = await API.confirmCurrencyConversion({
      quote_id: quote.id,
      idempotencyKey: `live-${stamp}-4`,
    }).catch((cause) => cause as ApiError);
    // Either the conversion happens or it is refused for funds; never a 500.
    if (confirmed instanceof ApiError) expect(confirmed.status).toBeLessThan(500);
  });

  it("marks a notification read idempotently", async () => {
    await expect(API.markCustomerNotificationsRead({ body: { all: true } })).resolves.toBeUndefined();
    const list = await API.getV1Notifications({});
    expect(list.unreadCount).toBe(0);
  });

  it("updates notification preferences and changes them back", async () => {
    const off = await API.patchNotificationPreferences({ body: { email_transaction_alerts: false } });
    expect(off.email_transaction_alerts).toBe(false);
    const on = await API.patchNotificationPreferences({ body: { email_transaction_alerts: true } });
    expect(on.email_transaction_alerts).toBe(true);
  });

  it("signs out and refuses the dead token", async () => {
    await API.logout();
    setToken(null);
    await expect(API.me()).rejects.toMatchObject({ status: 401 });
  });
});

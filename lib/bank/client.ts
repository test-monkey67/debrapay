import type { ApiErrorBody } from "./types";
import { getToken, setToken as storeToken } from "@/lib/api/client";
import { currentLocale } from "@/lib/i18n/store";
import { msg } from "@/lib/i18n/translate";

/**
 * The one door to the API.
 *
 * There is no fallback and no mock: every request goes over HTTP to
 * `NEXT_PUBLIC_API_URL`, and a request that cannot be made is an error
 * state and nothing else. The copy-trading dashboard this is modelled on
 * fell back to invented data whenever a request failed, which is how a
 * customer ends up looking at someone else's balance.
 *
 * The service does not answer every route this app asks for yet. That is
 * deliberate and it is visible: an unbuilt route is left untranslated, so
 * it 404s loudly rather than being quietly answered by something that
 * looks like a bank.
 */

/**
 * Where the service is, for the server. The browser never reads this and
 * never calls it: every request goes to this app's own `/api/backend`,
 * which `app/api/backend/[...path]/route.ts` forwards here. That keeps the
 * browser on one origin, so the service's list of allowed origins cannot
 * decide whether the bank works, and the address is not in the page.
 */
export const SERVICE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://api.debrapay.com"
).replace(/\/$/, "");

/** The path the browser calls. See `app/api/backend/[...path]/route.ts`. */
export const API_URL = "/api/backend";

/**
 * Whether the app has been pointed at a service at all. Every request is
 * refused with a plain explanation when this is false, rather than being
 * reported as a missing endpoint when the setting is what is missing.
 */
export const isConfigured = SERVICE_URL !== "";

/**
 * The collection roots with no route behind them. A member path inherits
 * its collection's answer, so `/v1/withdrawals/42` is refused too.
 */
const NOT_SERVED = [
  "/v1/cheques",
  "/v1/withdrawals",
  "/v1/savings/fixed",
  "/v1/savings/products",
  "/v1/transfers",
  "/v1/payees",
];

function notServed(path: string) {
  const base = path.split("?")[0];
  return NOT_SERVED.some(
    (prefix) => base === prefix || base.startsWith(`${prefix}/`),
  );
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * The backend's routes are not ours, and deliberately so: this app was
 * written against the versioned contract in BACKEND_HANDOFF.md, while the
 * service behind NEXT_PUBLIC_API_URL exposes a flatter, unversioned set.
 *
 * Only routes the backend has actually shipped are listed. Anything not
 * listed goes out exactly as asked, so a route nobody has built yet fails
 * loudly with a 404 instead of being quietly redirected at whatever
 * happens to answer. Translating the planned routes too would make the
 * integration look finished when it is not.
 *
 * The app keeps asking for its own paths because fifty call sites and one
 * document should not both move the day a backend route is renamed.
 *
 * Three maps, because a rename is not always path-shaped:
 *
 * - `REMOTE` is the ordinary rename, the same for every method.
 * - `REMOTE_BY_METHOD` is for the one resource whose read and write live
 *   in different places: the customer is read from `/auth/me` and updated
 *   through `/profile`.
 * - `REMOTE_PREFIXES` covers a renamed collection whose members keep the
 *   same shape: `/v1/me/devices/{id}` is `/auth/sessions/{id}`.
 *
 * Mapped at the path level is not the same as confirmed at the shape
 * level. Phase 1 probed every mapped route against the staging service:
 *
 * - `/auth/me` returns the customer's id, full name, email, role and
 *   account number. It does not return a verified flag, a phone number,
 *   a date of birth, an address or a security record.
 * - `/profile` carries the same fields plus `email_verified` and
 *   `created_at`, and its PATCH accepts only `full_name`. The screens
 *   that offer to change a preferred name or a phone number therefore
 *   surface the service's own validation error rather than a success.
 * - `/auth/sessions` returns `{ sessions: [{ id, created_at, expires_at,
 *   is_current }], active_count }`. It has no device name, location or
 *   last-used time, so the security screen draws what it does carry and
 *   does not invent the rest.
 * - `/settings/notifications` returns only two email switches. The
 *   preferences screen still refuses that document because it draws
 *   eighteen; it is listed in the handoff report as blocked, not mapped
 *   into a shape it does not have.
 *
 * Routes that exist but must not be mapped here:
 *
 * - `/v1/transfers` is the customer moving money between their own
 *   accounts and pots; the service's `/transfers` is a payment to a
 *   destination account. Same word, different operation, so no row.
 * - `/v1/accounts` asks for a collection of rich account objects; the
 *   service's `/account` is one account with an account number and a
 *   balance, and cannot be adapted without inventing the IBAN, NIB, BIC,
 *   holders and overdraft the screens read.
 * - `/v1/statements` is a list of generated statements; the service's
 *   `/account/statement` is a paginated ledger whose entry shape the
 *   handoff does not define. Different document, so no row.
 * - `/v1/cards/{id}/pin` shows a card's ATM PIN after a code. The
 *   service's `/me/pin` manages the customer's own PIN, which is a
 *   different credential, so the two are not interchangeable. No screen
 *   in this app sets the customer PIN yet, so `/me/pin` has no caller.
 * - `/v1/auth/refresh` has no counterpart at any path.
 *
 * `/currency/quotes` is called by the Currency screen under its service
 * name, but the service accepts only `source_amount_minor` while the
 * screen asks for a from/to pair. The mismatch is reported rather than
 * papered over by dropping the pair.
 *
 * `/v1/payees` is not mapped. It used to point at `/beneficiaries` on the
 * strength of the service's route table, but a probe of the live host
 * answers `/beneficiaries` with 404 on every method, so the row is gone
 * and the "send again" strip shows an error until a real route is named.
 */
const REMOTE: Record<string, string> = {
  "/v1/auth/login": "/auth/login",
  "/v1/auth/logout": "/auth/logout",
  "/v1/auth/register": "/auth/register",
  "/v1/me": "/auth/me",
  // Email confirmation is the service's OTP pair. The verify call answers
  // `{ email_verified: true }` and does not create a session; the page
  // sends the customer to sign in afterwards.
  "/v1/auth/verify-email": "/auth/otp/verify",
  "/v1/auth/verify-email/resend": "/auth/otp/send",
  "/v1/auth/password/forgot": "/auth/password-reset/request",
  "/v1/auth/password/reset": "/auth/password-reset/confirm",
  "/v1/me/password": "/auth/change-password",
  // Session rows are `{ id, created_at, expires_at, is_current }` and the
  // envelope adds `active_count`; the security screen draws that document.
  "/v1/me/devices": "/auth/sessions",
  "/v1/me/preferences": "/settings/notifications",
};

/** Paths whose read and write are different service routes. */
const REMOTE_BY_METHOD: Record<string, string> = {
  "PATCH /v1/me": "/profile",
};

/** Renamed collections: the prefix is swapped, the member id is kept. */
const REMOTE_PREFIXES: [string, string][] = [
  ["/v1/me/devices/", "/auth/sessions/"],
];

function translatePath(method: string, path: string) {
  const [base, query] = path.split("?");
  const prefix = REMOTE_PREFIXES.find(([from]) => base.startsWith(from));
  const mapped =
    REMOTE_BY_METHOD[`${method} ${base}`] ??
    REMOTE[base] ??
    (prefix ? `${prefix[1]}${base.slice(prefix[0].length)}` : undefined);
  return mapped ? `${mapped}${query ? `?${query}` : ""}` : path;
}

/**
 * The backend's own liveness check. It says whether the service and its
 * database are up, which is a development diagnostic and not a
 * substitute for authenticating a banking request, so it is only ever
 * shown as a status line.
 */
export function health() {
  return api.get<{ status: string; database?: string }>("/health");
}

/** Fired when the session is gone, so the shell can send the customer to sign in. */
export const SESSION_EXPIRED_EVENT = "debrapay:session-expired";

/**
 * The access token is kept in `localStorage` by `lib/api/client`, so a
 * reload does not sign the customer out. The service has no refresh
 * route, so the token lasts for its stated hour and then the next
 * request asks for a password again.
 */
export function setAccessToken(token: string | null) {
  storeToken(token);
}

function accessToken() {
  return getToken();
}

async function refresh(): Promise<boolean> {
  // The current backend does not expose a verified refresh route. Do not
  // probe `/v1/auth/refresh`: a 404 is not a session-renewal contract.
  // Reloads therefore end the in-memory session and the shell signs in again.
  return false;
}

type Options = {
  body?: unknown;
  /**
   * A multipart body. When present it is the request body instead of
   * `body`, and the Content-Type is left to the browser so the multipart
   * boundary is generated rather than guessed.
   */
  formData?: FormData;
  /**
   * Sent on anything that moves money, so a retry after a dropped
   * connection cannot send the same payment twice.
   */
  idempotencyKey?: string;
  /** Do not treat a 401 as the end of the session. Sign-in uses this. */
  anonymous?: boolean;
};

async function send(
  method: string,
  path: string,
  options: Options,
  retried = false,
): Promise<unknown> {
  if (!isConfigured) {
    throw new ApiError(
      0,
      "unconfigured",
      msg(currentLocale(), "error.unconfigured"),
    );
  }

  /**
   * Paths the service does not answer, in any method. The screens behind
   * them are still drawn, because a customer should not be shown a feature
   * that silently disappeared; the request stops here with a sentence
   * instead of travelling and coming back as the framework's "Not Found".
   *
   * `/v1/transfers` is the one that could move money. The service's
   * `/transfers` is a payment to a destination account number that asks for
   * a card PIN; this app's transfer is money moving between the customer's
   * own account and pots. Same word, different operation, so it is listed
   * here rather than mapped onto the wrong one.
   */
  if (notServed(path)) {
    throw new ApiError(
      501,
      "unavailable",
      msg(currentLocale(), "error.unavailable"),
    );
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.formData) {
    // The browser sets the multipart boundary; naming the type here
    // would leave it without one.
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const token = accessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.idempotencyKey)
    headers["Idempotency-Key"] = options.idempotencyKey;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${translatePath(method, path)}`, {
      method,
      headers,
      // Authentication is bearer-token based; sending credentials would make CORS require
      // credentialed responses and can block requests from the custom domain.
      credentials: "omit",
      body:
        options.formData ??
        (options.body === undefined
          ? undefined
          : JSON.stringify(options.body)),
    });
  } catch {
    throw new ApiError(
      0,
      "network",
      msg(currentLocale(), "error.network"),
    );
  }
  const status = res.status;
  const payload = status === 204 ? null : await res.json().catch(() => null);

  if (status === 401 && !options.anonymous) {
    // One quiet refresh, then the session is genuinely over
    if (!retried && (await refresh())) return send(method, path, options, true);
    // The token cannot be used again; do not let it linger in memory or
    // ride along on a request made after the redirect.
    setAccessToken(null);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  }

  if (status >= 400 || status === 0) {
    const body = payload as (ApiErrorBody & { detail?: unknown }) | null;
    const error = body?.error;
    throw new ApiError(
      status,
      error?.code ?? "unknown",
      error?.message ??
        (typeof body?.detail === "string" ? body.detail : undefined) ??
        msg(currentLocale(), "error.generic"),
      { ...fieldMessages(body), ...(error?.fields ?? {}) },
    );
  }
  return payload;
}

/**
 * Field-level messages out of whatever envelope arrived.
 *
 * The service validates with `{ error: { details: [{ loc: ["body", "email"],
 * msg }] } }` — the same information as our `fields` map, addressed the other
 * way round — and answers anything the framework handles itself with
 * `{ detail: "Not Found" }`. Both are read here, so a form still puts the
 * message under the right input instead of showing "validation failed" and
 * leaving the customer to guess which field it meant.
 */
function fieldMessages(payload: unknown) {
  const fields: Record<string, string> = {};
  const details = (payload as ApiErrorBody | null)?.error?.details ?? [];
  for (const item of details) {
    const [scope, name] = item.loc ?? [];
    if (scope === "body" && typeof name === "string" && !fields[name]) {
      fields[name] = item.msg ?? msg(currentLocale(), "error.invalidValue");
    }
  }
  return fields;
}

export const api = {
  get: <T>(path: string) => send("GET", path, {}) as Promise<T>,
  post: <T>(
    path: string,
    body?: unknown,
    options: Omit<Options, "body"> = {},
  ) => send("POST", path, { ...options, body: body ?? {} }) as Promise<T>,
  patch: <T>(path: string, body: unknown) =>
    send("PATCH", path, { body }) as Promise<T>,
  delete: <T = null>(path: string) => send("DELETE", path, {}) as Promise<T>,
  /**
   * A multipart POST, for the two uploads in the product: an identity
   * document and a proof of payment. Everything else is JSON.
   */
  upload: <T>(
    path: string,
    form: FormData,
    options: Omit<Options, "body" | "formData"> = {},
  ) => send("POST", path, { ...options, formData: form }) as Promise<T>,
};

/** The SWR fetcher: the key is the path. */
export const fetcher = <T>(path: string) => api.get<T>(path);

export function newIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** A message for any thrown value, for toasts and inline errors. */
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong on our side. Please try again.";
}

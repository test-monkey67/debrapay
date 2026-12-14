/**
 * The HTTP door to the DebraPay API.
 *
 * One function, `call`, for every route. The typed wrappers in
 * `endpoints.ts` are generated from the live OpenAPI document, so a route
 * this app can call is a route the service documents.
 *
 * Authentication is a bearer token. The token is kept in `localStorage`
 * so a reload does not sign the customer out; there is no refresh route,
 * so when it expires the app clears it and asks for a password again.
 */

/**
 * The browser calls this app's own `/api/backend`, which forwards to the
 * service (`app/api/backend/[...path]/route.ts`). One origin for the app,
 * so the service's list of allowed origins cannot decide whether the
 * bank works, and the service's address is not in the page.
 */
export const API_URL = "/api/backend";

/**
 * The service itself. Server scripts and the live test suite use it; the
 * browser never sees it.
 */
export const SERVICE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "https://api.debrapay.com"
).replace(/\/+$/, "");

const TOKEN_KEY = "debrapay.access_token";

/** Fired when the token is refused, so the shell can send the customer to sign in. */
export const SESSION_EXPIRED_EVENT = "debrapay:session-expired";

let memoryToken: string | null = null;

export function getToken(): string | null {
  if (memoryToken) return memoryToken;
  if (typeof window === "undefined") return null;
  try {
    memoryToken = window.localStorage.getItem(TOKEN_KEY);
  } catch {
    memoryToken = null;
  }
  return memoryToken;
}

export function setToken(token: string | null) {
  memoryToken = token;
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // A browser that refuses storage still works for this page.
  }
}

export type ApiFieldError = { loc?: (string | number)[]; msg?: string };

export class ApiError extends Error {
  status: number;
  code: string;
  details: ApiFieldError[];

  constructor(status: number, code: string, message: string, details: ApiFieldError[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** Field messages keyed by field name, for putting them under an input. */
  get fields(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const item of this.details) {
      const [, name] = item.loc ?? [];
      if (typeof name === "string" && !out[name] && item.msg) out[name] = item.msg;
    }
    return out;
  }

  /** A 401 means the session is over; a 403 means it lacks the permission. */
  get isSession() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
}

export type CallOptions = {
  query?: Record<string, string | number | boolean | null | undefined>;
  headers?: Record<string, string | null | undefined>;
  body?: unknown;
  /** A multipart body, sent as-is so the browser sets the boundary. */
  form?: FormData;
  idempotencyKey?: string;
  /** Do not treat a 401 as the end of the session. Sign-in uses this. */
  anonymous?: boolean;
  signal?: AbortSignal;
};

function queryString(query: CallOptions["query"]) {
  if (!query) return "";
  const parts = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    parts.set(key, String(value));
  }
  const text = parts.toString();
  return text ? `?${text}` : "";
}

function messageOf(payload: unknown, status: number): ApiError {
  const bag = (payload ?? {}) as Record<string, unknown>;
  const error = bag.error as
    | { code?: string; message?: string; details?: ApiFieldError[] | null }
    | undefined;
  let message = error?.message;
  let details = error?.details ?? [];
  if (!message && typeof bag.detail === "string") message = bag.detail;
  if (Array.isArray(bag.detail)) {
    details = bag.detail as ApiFieldError[];
    message = message ?? details[0]?.msg;
  }
  if (status === 401) message = message || "Your session has ended. Please sign in again.";
  if (status === 403) message = message || "You do not have permission to do that.";
  if (status === 404) message = message || "That route does not exist.";
  if (status >= 500) message = message || "The service is unavailable. Please try again.";
  return new ApiError(status, error?.code ?? String(status), message ?? "Something went wrong.", details ?? []);
}

export async function call<T>(
  method: string,
  path: string,
  options: CallOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.form) {
    // The browser sets the multipart boundary; naming the type here would
    // leave it without one.
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  for (const [key, value] of Object.entries(options.headers ?? {})) {
    if (value) headers[key] = value;
  }
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}${queryString(options.query)}`, {
      method,
      headers,
      body:
        options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
      signal: options.signal,
      credentials: "omit",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "network", "Cannot reach the bank. Check your connection and try again.");
  }

  if (response.status === 401 && !options.anonymous) {
    setToken(null);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  }

  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null);
  if (!response.ok) throw messageOf(payload, response.status);
  return payload as T;
}

/** The document a route returns while a feature has no backend yet. */
export type FeatureUnavailableDocument = {
  data?: unknown[];
  featureEnabled?: boolean;
  status?: string;
  message?: string;
};

/**
 * True when the API answered normally but said the feature does not exist
 * yet. The four placeholder areas — cards, pots, standing orders and
 * direct debits — all answer this way.
 */
export function isFeatureUnavailable(document: unknown): document is FeatureUnavailableDocument {
  return (
    typeof document === "object" &&
    document !== null &&
    (document as FeatureUnavailableDocument).featureEnabled === false
  );
}

/** A message for any thrown value, for toasts and inline errors. */
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

export function newIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

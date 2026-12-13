// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  SESSION_EXPIRED_EVENT,
  getToken,
  isFeatureUnavailable,
  setToken,
} from "@/lib/api/client";
import { getV1Accounts, getV1Notifications, login, logout } from "@/lib/api/endpoints";

/**
 * The client: where the token lives, how a request is shaped, and what a
 * failed request becomes. Every test stubs `fetch`, so no network is used.
 */

type Recorded = { url: string; init: RequestInit };

let calls: Recorded[] = [];

function stubFetch(response: Response | (() => Promise<Response>)) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init: RequestInit) => {
      calls.push({ url, init });
      return typeof response === "function" ? response() : Promise.resolve(response);
    }),
  );
}

function json(body: unknown, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  calls = [];
  setToken(null);
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("token", () => {
  it("is kept across reads, and survives a fresh module read of storage", () => {
    setToken("abc");
    expect(getToken()).toBe("abc");
    expect(window.localStorage.getItem("debrapay.access_token")).toBe("abc");
  });

  it("is removed on sign out", () => {
    setToken("abc");
    setToken(null);
    expect(getToken()).toBeNull();
    expect(window.localStorage.getItem("debrapay.access_token")).toBeNull();
  });

  it("is sent as a bearer header on every call", async () => {
    setToken("abc");
    stubFetch(json({ data: [] }));
    await getV1Accounts();
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer abc");
    expect(headers.Accept).toBe("application/json");
  });
});

describe("requests", () => {
  it("builds query strings, keeps zero and drops nothing asked for", async () => {
    stubFetch(json({ data: [], total: 0 }));
    await getV1Notifications({ limit: 5, offset: 0, unread_only: true });
    expect(calls[0].url).toBe(
      "https://api.debrapay.com/v1/notifications?limit=5&offset=0&unread_only=true",
    );
    expect(calls[0].init.method).toBe("GET");
  });

  it("leaves an absent query value out of the URL", async () => {
    stubFetch(json({ data: [], total: 0 }));
    await getV1Notifications({ limit: 5, offset: undefined, unread_only: false });
    expect(calls[0].url).toBe(
      "https://api.debrapay.com/v1/notifications?limit=5&unread_only=false",
    );
  });

  it("sends JSON with a content type", async () => {
    stubFetch(json({ access_token: "t" }));
    await login({ body: { email: "a@b.c", password: "secret" } });
    expect(calls[0].url).toBe("https://api.debrapay.com/auth/login");
    expect(calls[0].init.method).toBe("POST");
    expect((calls[0].init.headers as Record<string, string>)["Content-Type"]).toBe(
      "application/json",
    );
    expect(calls[0].init.body).toBe('{"email":"a@b.c","password":"secret"}');
  });

  it("treats a 204 as no document", async () => {
    setToken("abc");
    stubFetch(new Response(null, { status: 204 }));
    await expect(logout()).resolves.toBeUndefined();
  });

  it("does not send credentials, so CORS needs no cookie allowance", async () => {
    stubFetch(json({}));
    await getV1Accounts();
    expect(calls[0].init.credentials).toBe("omit");
  });
});

describe("failures", () => {
  it("clears the token, tells the shell, and throws on 401", async () => {
    setToken("expired");
    const heard = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, heard);
    stubFetch(json({ error: { code: "unauthorized", message: "Session expired" } }, 401));

    await expect(getV1Accounts()).rejects.toBeInstanceOf(ApiError);
    expect(getToken()).toBeNull();
    expect(heard).toHaveBeenCalledOnce();

    window.removeEventListener(SESSION_EXPIRED_EVENT, heard);
  });

  it("does not end the session on a refused sign-in", async () => {
    setToken("still-valid");
    stubFetch(json({ error: { code: "invalid_credentials", message: "Wrong password" } }, 401));

    await expect(
      login({ body: { email: "a@b.c", password: "x" } }, { anonymous: true }),
    ).rejects.toMatchObject({ status: 401, message: "Wrong password" });
    expect(getToken()).toBe("still-valid");
  });

  it("reads validation details into a field map", async () => {
    stubFetch(
      json(
        {
          error: {
            code: "validation_error",
            message: "Request validation failed",
            details: [
              { loc: ["body", "email"], msg: "Enter a valid email" },
              { loc: ["body", "password"], msg: "Too short" },
              { loc: ["body"], msg: "ignored" },
            ],
          },
        },
        422,
      ),
    );

    const error: ApiError = await getV1Accounts().then(
      () => {
        throw new Error("expected a failure");
      },
      (cause: ApiError) => cause,
    );
    expect(error.fields).toEqual({
      email: "Enter a valid email",
      password: "Too short",
    });
  });

  it("understands a framework error body", async () => {
    stubFetch(json({ detail: "Not Found" }, 404));
    await expect(getV1Accounts()).rejects.toMatchObject({
      status: 404,
      message: "Not Found",
    });
  });

  it("reports a dropped connection as a network error, not a server error", async () => {
    stubFetch(() => Promise.reject(new TypeError("failed to fetch")));
    await expect(getV1Accounts()).rejects.toMatchObject({
      status: 0,
      code: "network",
    });
  });

  it("does not throw on a body that is not JSON", async () => {
    stubFetch(new Response("not json", { status: 500 }));
    await expect(getV1Accounts()).rejects.toMatchObject({ status: 500 });
  });
});

describe("feature placeholders", () => {
  it("recognises the document the four unbuilt routes return", () => {
    expect(
      isFeatureUnavailable({ data: [], featureEnabled: false, message: "Not yet" }),
    ).toBe(true);
    expect(isFeatureUnavailable({ data: [] })).toBe(false);
    expect(isFeatureUnavailable(null)).toBe(false);
  });
});

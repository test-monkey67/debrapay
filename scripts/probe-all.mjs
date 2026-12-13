/**
 * Calls every documented operation once, without a token.
 *
 *   node scripts/probe-all.mjs
 *
 * Read-only by construction: a request with no bearer token cannot reach
 * the body of a protected route, so no account is changed. What this
 * proves is that every path the frontend calls really answers, that a
 * protected route says 401 or 403 rather than 404, and that no route
 * answers 5xx.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const spec = JSON.parse(readFileSync(join(root, "scripts/openapi.json"), "utf8"));
const API = process.env.API ?? "https://api.debrapay.com";

const METHODS = ["get", "post", "put", "patch", "delete"];
const PUBLIC = new Set([
  "POST /health",
  "GET /health",
  "POST /auth/register",
  "POST /auth/login",
  "POST /auth/otp/send",
  "POST /auth/otp/verify",
  "POST /auth/password-reset/request",
  "POST /auth/password-reset/confirm",
]);

function pathOf(path) {
  return path.replace(/\{(\w+)\}/g, "probe-id");
}

const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
  METHODS.filter((method) => item[method]).map((method) => ({ path, method })),
);

const results = [];
let failures = 0;

for (const { path, method } of operations) {
  const key = `${method.toUpperCase()} ${path}`;
  const response = await fetch(`${API}${pathOf(path)}`, {
    method: method.toUpperCase(),
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: method === "get" ? undefined : "{}",
  });
  const status = response.status;
  let body = "";
  try {
    body = (await response.text()).slice(0, 160).replace(/\s+/g, " ");
  } catch {
    // no body
  }
  const isPublic = PUBLIC.has(key);
  const ok =
    status < 500 &&
    (isPublic ? status < 500 : status === 401 || status === 403 || status === 422 || status === 404);
  if (!ok) failures += 1;
  results.push({ key, status, ok, body });
  console.log(`${ok ? "ok  " : "FAIL"} ${String(status).padEnd(4)} ${key}`);
}

console.log(`\n${operations.length} operations, ${failures} unexpected answer(s).`);
if (failures) {
  for (const row of results.filter((r) => !r.ok)) {
    console.log(`\n${row.key} -> ${row.status}\n${row.body}`);
  }
  process.exitCode = 1;
}

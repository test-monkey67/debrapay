# Customer frontend integration

Written against `https://api.debrapay.com/openapi.json`, API version 0.21.0
(118 paths, 136 operations), which is the authoritative contract.

## How the API layer works

| File | What it holds |
| --- | --- |
| `scripts/openapi.json` | A copy of the live document, so tests and code generation run offline. |
| `scripts/generate-api.mjs` | Reads the document and writes the two files below. Run `npm run api:generate` after the API changes. |
| `lib/api/schema.ts` | One TypeScript type per documented model (137). |
| `lib/api/endpoints.ts` | One typed function per operation (136), plus `ENDPOINTS` for coverage tests. |
| `lib/api/client.ts` | The single HTTP call: bearer token, query building, error parsing, 401 handling. |
| `lib/api/hooks.ts` | SWR read hooks for the screens, and `refreshAll()` after a write. |

`tests/contract.test.ts` fails if the document and the generated layer differ
in any path, method or model.

## Session handling

- The access token is stored in `localStorage` under `debrapay.access_token`,
  so a reload keeps the session. The API has no refresh route.
- A 401 clears the token and fires `debrapay:session-expired`; the shell then
  moves to the sign-in screen.
- Sign out posts `/auth/logout` and clears the token even if the call fails.
- The sign-in call is anonymous, so a wrong password does not end a session.

## Screens wired to live routes

- Home: `/v1/accounts`, `/v1/transactions`, `/v1/insights/spending`,
  `/v1/notifications/unread-count`.
- Transactions: `/v1/transactions` with cursor paging and an in/out filter
  applied on the client, because the route has no filter parameter.
- Statement: `/v1/account/statement` with a date range and page paging. It shows
  account balance, ledger balance and the difference between them.
- Send: `POST /transfers` with a 10-digit account number, amount, 4-digit PIN
  and an idempotency key.
- Savings: `/v1/savings` create, read, edit, archive, and the contribution and
  withdrawal routes with their PIN and idempotency key. Movements list too.
- Notifications: `/v1/notifications` plus mark one, a set, or all as read.
- Currency: `/currency/balances`, primary currency, `/currency/quotes`,
  quote confirm and conversion history.
- Crypto deposits: methods, create, submit hash, upload proof, cancel.
- Profile and settings: `/profile`, `/settings/notifications`,
  `/settings/primary-currency`, `/me/pin`, `/auth/change-password`,
  `/auth/sessions`, `/kyc/status`, `/kyc/submissions`.
- Cards, pots, standing orders and direct debits return `featureEnabled: false`.
  Each screen says "Not available yet" and repeats the API's own message.

## What is not built on purpose

- Cash withdrawal (`/banking/withdraw`): no cash, card or ATM route exists.
- Cheque pay-in: the old page is removed. No cheque route exists.
- Monthly PDF statements: the list routes answer with an empty list and there
  is no document to download. The ledger statement is shown instead.
- Two-factor authentication: `/auth/mfa/*` answers 403 for a customer role, so
  the screen reports that instead of offering a control that cannot work.

## Checks

```bash
npm run typecheck        # tsc --noEmit
npm run build            # next build
npm test                 # 173 unit tests, no network
LIVE=1 npm run test:live # 17-step journey against the real API
npm run api:probe        # calls all 136 operations without a token
```

`api:probe` sends no credentials, so it cannot change an account. It checks
that every documented route answers and that protected routes answer 401/403
rather than 404 or 5xx.

## Hosting notes

- Vercel must hold `NEXT_PUBLIC_API_URL=https://api.debrapay.com`. It is read at
  build time, so a rebuild is needed after a change.
- CORS preflight on `https://api.debrapay.com/auth/login` answers 200 with
  `access-control-allow-origin: https://debrapay.com` and the same for
  `https://www.debrapay.com`. Both allow `Authorization` and `Idempotency-Key`.
- `debrapay.com` and `www.debrapay.com` now resolve to Vercel's addresses
  (216.198.79.1, 64.29.17.1); `www` is a CNAME to `vercel-dns-017.com`.
- A `*.vercel.app` preview origin is refused by CORS (400 on preflight), so a
  preview deployment cannot call the API until its origin is added.

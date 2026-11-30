# Caixa de Crédito: what the frontend still needs from the backend

Staging API: `https://api.caixacred.com`

Several screens show a red "We could not load…" banner. I traced each one in the frontend code. They are not UI bugs: the app asks for a route that does not exist yet, or that returns a shape it cannot read. The frontend deliberately shows an error instead of fake data, so a missing route stays visible until it is built. The full contract for every item below is in `BANK USER DASHBOARD - BACKEND_HANDOFF.md` (section numbers are given).

## Rules that apply to every route

1. **A customer with no data gets `200` with an empty list, never `404`.** For example `[]` or `{ "items": [], "page": 1, "page_size": 20, "total": 0 }`. This is what makes the empty states appear ("No cards yet", "Payments will appear here"). A `404` shows as a red error.
2. Money is **integer minor units**, for example `balance_minor`. Never floats.
3. Errors use `{ "error": { "code", "message", "details" } }`.
4. Route names are negotiable. The frontend maps names in one table (`REMOTE` in `lib/bank/client.ts`), so a different path costs us one line. Build under whatever names suit the service and tell us what you chose.

## A. Broken now, nothing answers (needed first)

| Screen | Route the UI asks for | Handoff § | Needed response |
|---|---|---|---|
| Home → Spending this month | `GET /v1/insights/spending?month=YYYY-MM&accountId=` | 4.2 | `{ month, moneyIn, moneyOut, previousMonthOut, byCategory: [{ category, amount, count }] }`. Transfers between the customer's own accounts and pots are excluded. |
| Home → Next two weeks; Scheduled screen | `GET /v1/standing-orders`, `GET /v1/direct-debits`, `GET /v1/payments?status=` | 4.3 | Lists as in §4.3. A new customer gets empty lists. |
| Cards | `GET /v1/cards` | 4.6 | List of cards with their controls. Writes later: freeze, unfreeze, controls, details (SCA), activate, report. |
| Statements | `GET /v1/statements?accountId=`, `GET /v1/statements/{id}` | 4.9 | `{ data: Statement[] }`, then the full statement. Your existing `/account/statement` is a ledger, not a list of monthly statements, so it does not replace this. Statements can be generated from booked transactions for completed months. |
| Notifications (mark read) | `POST /v1/notifications/read` with `{ "all": true }` or `{ "ids": [...] }`, returns `204` | 4.9 | Needed for "Mark all as read" and for opening a notification. |

## B. Needed next (the screens exist, nothing answers yet)

| Screen | Route | Handoff § |
|---|---|---|
| Savings | `GET /v1/savings/products`, `GET/POST /v1/savings/fixed`, `GET /v1/withdrawals`, `POST /v1/withdrawals` | 4.7 |
| Pot detail, create, edit, delete | `GET/POST/PATCH/DELETE` for pots (see question 1) | 4.7 |
| Send → "send again" | `GET /beneficiaries` was probed and returned 404 | 4.4 |
| Send → payee check | `POST /v1/payees/verification` | 4.4 |
| Send, payments | `POST /v1/payments`, `POST /v1/payments/{id}/cancel` | 4.3 |
| Add money → cheque | `GET/POST /v1/cheques` | 4.8 |
| Session refresh | `POST /v1/auth/refresh`. Without it a user is signed out when the token expires. | 1.2 |

## C. Routes that exist, but I need the real JSON (please paste from Swagger)

I cannot reach the staging API from my side, so I am matching shapes by guess. A wrong guess shows up as the same red banner as a missing route.

1. **`GET /savings/pots`**: the "Your pots" banner on Home comes from this route. Please send the exact JSON for (a) a customer with no pots and (b) a customer with one pot. The app needs a list (bare, or under `pots`, `items` or `data`) whose rows have `id`, `name` and an integer `balance_minor` (optional: `target_minor`, `target_date`, `round_ups`). If this route is returning an error status, that is a backend fix. Also tell us the route for a single pot (`/savings/pots/{id}`?), and for create, update and delete.
2. **`GET /notifications`**: one example row and the envelope. I need the field that says a notification is read (`read_at`, `is_read`, or `read`), the title and message fields, the timestamp, and whether it carries a `kind` and a link to follow. Also: is there an `unread` filter or an unread-count route?
3. **`GET /account/statement`**: one example entry. I need to know how direction is expressed (signed `amount_minor`, or a `direction`/`type` field), the status values, the counterparty field, and whether `balance_after_minor` is included.
4. **`GET /account`**: confirm it returns `account_number` and `balance_minor`. The balance already loads, so this is only to confirm `available_balance_minor` and the status field.
5. **Does `GET /statements` already exist** on staging, and what does it return? The integration guide lists `/statements/*` as deployed, but also says it is not confirmed.

## How to check a route once it is built

```bash
TOKEN=...   # from POST /auth/login
curl -s -H "Authorization: Bearer $TOKEN" https://api.caixacred.com/v1/cards
```

A new customer should get `200` and an empty list, not `404`.

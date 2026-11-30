# Caixa de Crédito — backend handoff

**From:** frontend
**For:** the API service behind `NEXT_PUBLIC_API_URL` (`https://api.caixacred.com`)
**Written against:** the API endpoint specification you sent, and — for §3 — a direct
probe of the live service, because the contract of record at `/docs` is not served
there (`/docs` and `/openapi.json` both `404`).
**Last updated:** the route-mapping pass — §1.1, §1.5, §3, §4.0, §4.4–4.6 and §7.

This is the state of the integration between the online-banking front end and the
FastAPI/PostgreSQL service. It has three parts:

1. how the two halves meet, and what is already wired;
2. **what your service has shipped** and what is **still being requested**, in
   your own milestone order so the two lists can be read side by side;
3. the pieces of the contract that are not routes — money, time, pagination,
   authorisation, errors — where a mismatch would break every screen at once.

The rules you set out, restated so neither of us has to remember them:

- `Authorization: Bearer <token>` on everything except register and login.
- `Content-Type: application/json`.
- Money is an **integer number of euro cents**. Never a float, never a string.
- Use the exact schemas — not the shape either of us remembers. `/docs` is not
  served on the live host, so the schemas we have are the ones we inferred from your
  own validation errors; §3.1 asks for the rest.
- The service rejects request fields it does not know (`extra="forbid"`). A body
  with one extra key is refused whole, so every request has to match field for
  field. This is what broke sign-up (§3, Q2).
- The front end never calculates or mutates the authoritative balance.
- A planned endpoint is not an endpoint. Nothing is called until it is implemented
  and tested; until then the screen that needs it shows an error, not invented data.

We accept all six, and §1.2, §1.4 and §5 are where they bite hardest.

Everything below is real. Every screen named here exists and calls the route
named here, so a route that arrives is a screen that starts working with no
front-end change. What is **no longer** here is the in-browser mock that used to
answer this contract from `lib/bank/demo/`: it has been deleted, on both sides of
the product, so nothing is answered by invented data any more. A route your
service does not expose now shows an error where it used to show a placeholder,
which is the intended trade — an unimplemented screen should look unimplemented.

The consequence is worth stating plainly, because it is the reason this document
matters more than it did: **most of the app does not work against your service
today.** §3 is every route we can confirm you answer; §4 is everything else, and
§4 is most of the app.

---

## 1. How the two halves currently meet

`lib/bank/client.ts` is the only place that talks to a network.

- `NEXT_PUBLIC_API_URL` **set** → requests go over HTTP to your service, with
  `credentials: "include"` and a bearer access token taken from memory.
- `NEXT_PUBLIC_API_URL` **unset** → the app refuses every request with
  *"This app is not pointed at Caixa de Crédito"* rather than talking to the
  page's own origin. There is no mock to fall back to. See `.env.example`.

Two things follow from there being no mock:

- Nothing is filled in. A request that fails is an error state on the screen,
  and a write that did not complete says so — the customer is never shown a
  number the bank did not send.
- A route we ask for and you do not expose fails with your `404`, visibly. If a
  screen looks broken, check the path is in §3 before assuming it is our bug.

**Before any of that can work, the service has to allow the browser to call it.**
Your CORS configuration currently allows **no origins**, so every request from a
browser — local development and the deployed front end alike — is refused before it
reaches a route. This is the first thing to fix, because until it is, nothing else on
this list can be tested from the app:

- allow the deployed front end's origin, and the local development origin(s);
- `Access-Control-Allow-Credentials: true` (the client sends
  `credentials: "include"` for the refresh cookie);
- `Authorization` and `Idempotency-Key` in `Access-Control-Allow-Headers`, and
  `DELETE`/`PATCH` in `Access-Control-Allow-Methods`;
- if the refresh cookie is set cross-site it needs `SameSite=None; Secure`, or the
  two halves need to share a site.

### 1.1 The path question — answered

The front end was written against a **versioned, resource-shaped** contract
(`/v1/accounts`, `/v1/transactions/{id}`, …); your specification uses **flat paths**
(`/beneficiaries`, `/profile`, `/auth/sessions`, `/auth/me`). You keep your paths. The
bridge lives in `client.ts`, and it is three small tables rather than one, because a
rename is not always path-shaped:

- `REMOTE` — the ordinary rename, the same for every method.
- `REMOTE_BY_METHOD` — the one resource whose read and write live apart: the
  customer is read from `GET /auth/me` and updated through `PATCH /profile`.
- `REMOTE_PREFIXES` — a renamed collection whose members keep the same shape:
  `/v1/me/devices/{id}` is `/auth/sessions/{id}`.

Only routes your service has shipped are listed. **A mapped path is not a confirmed
document:** every row below is mapped at the path level, and the rows still waiting
on a response shape say so.

| front end asks for                      | your service exposes                 | method(s)   | state                                             |
| --------------------------------------- | ------------------------------------ | ----------- | ------------------------------------------------- |
| `/v1/auth/register`                     | `/auth/register`                     | `POST`      | mapped; body settled (§3, Q2)                     |
| `/v1/auth/login`                        | `/auth/login`                        | `POST`      | mapped; response open (Q1)                        |
| `/v1/auth/logout`                       | `/auth/logout`                       | `POST`      | mapped                                            |
| `/v1/me`                                | `/auth/me`                           | `GET`       | mapped                                            |
| `/v1/me`                                | `/profile`                           | `PATCH`     | mapped by method; body open (§4.5)                |
| `/v1/me/password`                       | `/auth/change-password`              | `POST`      | mapped; body and SCA open (§4.5, Q15)             |
| `/v1/me/devices`                        | `/auth/sessions`                     | `GET`       | mapped; **shape open** (§3.1)                     |
| `/v1/me/devices/{id}`                   | `/auth/sessions/{id}`                | `DELETE`    | mapped; **shape open** (§3.1)                     |
| `/v1/auth/verify-email`                 | `/auth/otp/verify`                   | `POST`      | mapped; **request/response differ** (§4.0)        |
| `/v1/auth/verify-email/resend`          | `/auth/otp/send`                     | `POST`      | mapped; **request/response differ** (§4.0)        |
| `/v1/auth/password/forgot`              | `/auth/password-reset/request`       | `POST`      | mapped; response open                             |
| `/v1/auth/password/reset`               | `/auth/password-reset/confirm`       | `POST`      | mapped; body open (§4.0)                          |
| `/v1/payees`                            | `/beneficiaries`                     | `GET`       | mapped; **shape open** (§4.4)                     |
| `/v1/me/preferences`                    | `/settings/notifications`            | `GET`       | mapped; **shape open** (§4.5)                     |
| `/v1/me/preferences`                    | `/settings/notifications`            | `PATCH`     | mapped; **PATCH existence and merge open** (§4.5) |
| `/health`                               | `/health`                            | `GET`       | shipped — no mapping needed                       |

The currency screen and the identity screen already call your names directly
(`/settings/primary-currency`, `/currency/*`, `/kyc/status`, `/crypto-deposits*`),
and `POST /auth/sessions/revoke-others` is called verbatim; none of them needs a row.

As each remaining route lands, it gets a row and nothing else changes: the ~50 call
sites and `lib/bank/hooks.ts` keep asking for the versioned name, and the client
translates. A route that is **not** in the table goes out verbatim, so anything you
have not built fails loudly with a 404 rather than being quietly redirected at
whatever happens to answer. That is deliberate: an unimplemented screen then looks
unimplemented instead of looking broken in a confusing way.

Four routes are deliberately **not** in the table even though the words look close:

- `/v1/transfers` — the app's transfer is money moving between the customer's own
  accounts and pots; your `/transfers` is a payment to a destination account. Same
  word, different operation, so no row (§4.3).
- `/v1/accounts` and `/v1/statements` — plural collections in the app; your
  `/account` and `/account/statement` are singular and have not been confirmed to
  carry the same document (§4.1, §4.9).
- `/v1/cards/{id}/pin` — the product decision is that the ATM PIN is the customer's
  auth PIN, so the per-card route is the wrong home; see §4.6 and Q16.
- `/v1/auth/refresh` — there is no counterpart at either `/v1/auth/refresh` or
  `/auth/refresh`; see §1.2.

Two screens now refuse a document they do not recognise rather than drawing it:
Settings → Security checks every session row for the fields it prints, and Settings
→ Preferences checks for the switch tree it reads. A shape that does not match shows
an explicit error, not blank rows and unchecked switches (§3.1).

### 1.2 Access tokens, expiry and refresh

- The access token is `Authorization: Bearer <token>`, held **in memory only** —
  never `localStorage`, never a cookie the script can read. A reload is expected to
  cost one refresh.
- Refresh: an **httpOnly cookie** the browser holds and script cannot read.
  `POST /v1/auth/refresh` (no body, cookie only) → `200 { "accessToken": "…" }`.
  On any `401` from any other route the client calls this **once** and replays the
  original request; if it fails it signs the customer out.
- **There is no refresh route at either `/v1/auth/refresh` or `/auth/refresh`**, so
  the refresh call is the one path deliberately left out of the mapping tables —
  there is nothing to map it to. It still goes out as `/v1/auth/refresh` and is
  treated exactly like a refusal when it 404s.
- **Your specification does not include a refresh route.** A 404 there is treated
  exactly like a refusal, so nothing has broken — but it means every page reload
  signs the customer out. We need one of these three, your call:
  1. a refresh route as above;
  2. an expiry long enough to survive an idle afternoon, stated in the token
     response so the client can refresh _before_ it lapses;
  3. a clear signal for "expired" as distinct from "wrong", sent as a header or a
     code, so the client can refresh once instead of showing an error.

  Whichever it is, please put the expiry on the login response — the client's
  behaviour is otherwise guesswork.

### 1.3 Idempotency

Anything that moves money is sent with an `Idempotency-Key` header (a UUID), so a
retry after a dropped connection cannot send the same payment twice. The front end
sends the header; your service needs to honour it — same key and body ⇒ same
response, no second movement.

### 1.4 The error envelope

Every non-2xx the front end understands looks like this:

```json
{
  "error": {
    "code": "invalid_code",
    "message": "That code is not right.",
    "fields": { "code": "Code not recognised" }
  }
}
```

- `message` is **shown to the customer as-is**. Please write it as a sentence a
  person would want to read — not "validation failed".
- `fields` maps a request field name to a message; the form prints it under the
  matching input. Use it for anything the user can fix.
- `code` is mostly for us, but see §2.2 — the authorisation flow does branch on it.

**This is not what the live service sends today**, and this is the cheapest thing on
the list to fix. Probing `https://api.caixacred.com` returns **three** shapes:

| what | body |
| ---- | ---- |
| `401` | `{ "error": { "code": "unauthorized", "message": "Authentication required.", "details": null } }` |
| `422` | `{ "error": { "code": "validation_error", "message": "Request validation failed.", "details": [ { "loc": ["body","email"], "msg": "Field required", "type": "missing" } ] } }` |
| `404` | `{ "detail": "Not Found" }` — FastAPI's default |
| `405` | `{ "detail": "Method Not Allowed" }` |

The envelope exists; its **field name is `details`, not `fields`**, and the field
messages are buried inside a `loc`/`msg` list. The client used to read only
`fields`, so every validation failure reached the customer as the bare sentence
"Request validation failed." with no input highlighted — which is exactly what
happened to the sign-up form. **We have fixed our side**: both clients now read
`fields` *and* `details`, and fall back to `detail` for the framework's own errors,
so a form puts the message under the right input whichever of the three arrives.

That means you do not have to change anything for forms to work — but if you would
rather send one shape, `fields` is the tidier one for us:

```json
{ "error": { "code": "invalid_code", "message": "…", "fields": { "code": "…" } } }
```

### 1.5 The mapping pass, in one place

The pass that produced the table in §1.1 ran after the original probe. It could not
reach the live host, so its new rows come from **the route table you supplied**, not
from a fresh probe, and they are marked *mapped*, not *tested*. The `§3` routes below
remain the ones confirmed by probing.

**Mapped since the first version of this document** — the OTP pair
(`/auth/otp/verify`, `/auth/otp/send`), the password-reset pair, the password change
(`/auth/change-password`), the sessions collection and its members, beneficiaries,
notification settings, and `PATCH /profile` as the write half of the customer object.

**Mapped but still blocked on a document** — sessions, beneficiaries, notification
settings, the profile `PATCH`, the password change, both OTP routes, password-reset
confirm, and the login response. §3.1 and §4.5 are the list.

**Not mapped and still returning 404** — the refresh route; the internal transfer
route; the plural accounts and statements routes; the card PIN route; and every
feature in §4 with no counterpart at all: payments, transaction history and
disputes, spending insights, standing orders, Direct Debits, cards (list, detail,
controls, reveal, freeze, report, activate), pots, savings and fixed terms, early
withdrawals, cheques, the notification list and unread count, the SCA challenge
routes, payee verification, and KYC submission.

**Transformations the screens still need** — the OTP pair's request and response
(the path is right, the document is not ours); the password-reset confirm body; the
session list into `Device`; beneficiaries into `Payee`; `/settings/notifications`
into `Preferences`; the profile `PATCH` field names; the change-password field
names; and the direct-token branch of the login response.

**Authentication, CORS and cookies** — unchanged by this pass and not re-tested. The
origin allow-list, credentials, `Authorization`/`Idempotency-Key` headers,
`DELETE`/`PATCH` methods and the cross-site cookie rules in §1 are still the
precondition for any of it working from a browser. The admin console's routes are in
that repository's handoff and are not touched here.

---

## 2. Strong Customer Authentication — the contract everything depends on

This is the single most important thing to get right, and it is **not in your
specification yet**. Payments, standing orders, password change, phone change, card
details/PIN and opening a fixed-term savings account all run through it.

### 2.1 The shape

An action needing a code answers **`202 Accepted`** instead of completing:

```json
{
  "status": "requires_authorisation",
  "challenge": {
    "id": "chl_…",
    "method": "sms",
    "destination": "•••• 4821",
    "expiresAt": "2026-10-11T14:05:00.000Z",
    "purpose": "Send €250.00 to A. Patel"
  },
  "pending": { "...": "the resource being approved, so the UI can name it" }
}
```

- `destination` is **masked** — the code never comes back to the client.
- `purpose` is a **sentence describing the action in words**, and it is rendered
  next to the input box. This is dynamic linking: the customer sees the amount and
  payee they are authorising, not just a box asking for digits. Please keep it
  specific.
- `pending` lets the screen show what is being approved (the payment, the payee,
  `null` when there is nothing to show).

Then (both are requested endpoints, not in your specification yet):

- `POST /v1/challenges/{id}/verify` `{ "code": "123456" }`
  → `200 { "status": "verified", "result": <the finished resource> }`
- `POST /v1/challenges/{id}/resend` → `200 { "expiresAt": "…" }`; the previous code
  must stop working.
- `pending` may be absent where the action has nothing to preview. **The 202 is the
  signal — not the presence of `pending`.**

### 2.2 Statuses the UI branches on

| situation                                   | status | code                | UI behaviour                                     |
| ------------------------------------------- | ------ | ------------------- | ------------------------------------------------ |
| wrong code                                  | `422`  | `invalid_code`      | shake the cells, clear them, show your `message` |
| challenge gone or expired                   | `410`  | `challenge_expired` | close the dialog, tell them to start again       |
| third wrong code                            | `429`  | `too_many_attempts` | close the dialog; the action is cancelled        |
| card needs a code but is in the wrong state | `409`  | `card_state` *      | show your `message`                              |

\* The dialog closes and the error surfaces on the screen behind it for `410`/`429`.
Everything else is treated as "wrong code, try again". Codes are 6 digits; attempts
are capped at 3 (`429` on the third failure).

### 2.3 Exemptions

Not every payment needs a code — a small payment to a payee already paid before
should complete outright (`201` with the finished resource). The front end handles
both transparently: `useAuthorise()` awaits a single promise that resolves with the
result whether or not a dialog appeared, or `null` if the customer dismissed it.
Your service decides, and the client follows.

---

## 3. Already shipped, verified against the live service

Not per a status note — by probing `https://api.caixacred.com` directly. A `401` or
`405` means your router has the path (it is asking for a token, or refusing the
method); a `404` means it is not there. Every route below answered. The mapping pass
described in §1.5 added routes from your route table that this probe did not
exercise; they are marked separately and are not part of the "answered" list.

**Every response body is still unknown to us.** That is now the single biggest
blocker, and §3.1 says exactly which ones we need.

| route | what the front end does with it | screen |
| ----- | ------------------------------- | ------ |
| `GET /health` | a status line only, never a gate on anything | — |
| `POST /auth/register` | opening an account from the sign-up form | Open account |
| `POST /auth/login` | sign in, including the code step (see Q1) | Sign in |
| `POST /auth/logout` | sign out; must clear the httpOnly cookie | everywhere |
| `GET /auth/me` | the whole shell: the greeting, the account holder, settings | every screen |
| `GET /auth/sessions` | the device list | Settings → Security |
| `DELETE /auth/sessions/{id}` | removing one device | Settings → Security |
| `DELETE /auth/sessions/current` | signing this device out | Settings → Security |
| `POST /auth/sessions/revoke-others` | "Sign out everywhere else" | Settings → Security |
| `GET /auth/mfa/status` | whether this customer has a second factor | — |
| `POST /auth/mfa/enroll` | start enrolling an authenticator | — |
| `POST /auth/mfa/confirm` | finish enrolling it | — |
| `POST /auth/mfa/verify` | check a code at sign-in | — |
| `POST /auth/mfa/recovery-codes/regenerate` | new recovery codes | — |
| `POST /auth/mfa/reset` | remove the second factor | — |
| `GET /kyc/status` | the identity screen's state | Settings → Identity |
| `GET /crypto-deposits/methods` | which coins and networks can be paid in | Crypto deposits |
| `GET /crypto-deposits` | the deposit history | Crypto deposits |
| `POST /crypto-deposits` | opening a new deposit | Crypto deposits |
| `POST /crypto-deposits/{id}/submit` | handing over the transaction hash | Crypto deposits |
| `POST /crypto-deposits/{id}/proof` | attaching a proof image (multipart) | Crypto deposits |
| `POST /crypto-deposits/{id}/cancel` | abandoning one | Crypto deposits |
| `GET /currency/balances` | the currency screen's balances | Currency |
| `GET /currency/conversions` | the conversion history | Currency |
| `POST /currency/quotes` | pricing a conversion before confirming | Currency |
| `POST /currency/quotes/{id}/confirm` | carrying it out | Currency |
| `GET /settings/primary-currency` | which currency the customer is shown in | Currency |
| `GET /settings/notifications` | notification channels | Settings → Preferences |
| `GET /transfers` | moving money | Add money / Withdraw |
| `POST /transfers` | moving money | Add money / Withdraw |

The mapping pass added rows for routes your route table lists but this probe did not
exercise: `POST /auth/otp/verify`, `POST /auth/otp/send`,
`POST /auth/password-reset/request`, `POST /auth/password-reset/confirm`,
`POST /auth/change-password`, `GET /beneficiaries`, `PATCH /profile` and
`PATCH /settings/notifications`. They are now in the client's mapping tables; they
have not been called against the service, and their documents are unknown.

Three paths in the first draft of this document were wrong and are now recorded
correctly: the second-factor confirm is `/auth/mfa/confirm` (not
`/auth/mfa/enroll/confirm`), the code regeneration is
`/auth/mfa/recovery-codes/regenerate`, and the enrolled-device list is
`/auth/sessions` (not `/sessions`).

`PATCH /settings/primary-currency` is the one write behind the Currency screen; it
did not answer the probe and is listed in §4 with the rest.

The admin console's routes (`/admin/customers`, `/admin/ledger-reconciliation`,
`/admin/reversal-requests…`) are documented in that repository's own handoff.

### 3.1 Shipped but undefined — what we cannot finish without you

We have your paths and not your shapes. The in-browser mock that used to define the
shapes for us has been deleted, so the choice now is between guessing and waiting,
and we have chosen to wait. `lib/bank/trust.ts` carries a `shortcut:` comment per
screen saying so.

For each of these, a JSON sample of a real response (one object and one list) would
unblock a screen:

- **`GET /auth/sessions`** — the field names for the device name, when it was last
  used, where from, and which one is this one. The list is now mapped to this route;
  until the document is confirmed it checks each row and shows an explicit error
  rather than blank devices.
- **`GET /beneficiaries`** — the payee fields: name, IBAN, bank, account type, when
  last paid, and the last Verification of Payee outcome (§4.4). The Send screen's
  "send again" strip reads these.
- **`GET /crypto-deposits`** and `methods` — the status values, and what a method
  looks like (coin, network, address, minimum?).
- **`POST /currency/quotes`** — what a quote is called and how long it lives.
- **`GET /settings/notifications`** — the document, and whether `PATCH` takes the
  same one back.
- **`GET /auth/mfa/status`** and the enrolment body — is the secret `secret`, the
  provisioning URI `otpauth_url`, and are recovery codes returned exactly once?
- **`GET`/`POST /transfers`** — the transfer object.
- **`GET /kyc/status`** — the state machine, and whether the fields are the
  customer's own (a status screen) or the reviewer's (a reason).

**Q1 — what exactly does `/auth/login` return?**
Our login screen understands three answers and branches on all of them:

- `200 { "status": "verification_required", "email": "…" }` → send them to the
  email-confirmation screen;
- `202 { "status": "requires_authorisation", "challenge": {…} }` → open the code
  dialog, then finish;
- `200 { "status": "signed_in", "accessToken": "…", "customer": {…} }` → straight in.

Your spec implies the third. If that is right, say so and we delete the other two
branches; what we need is the **exact** body — the field names for the token and
the customer object.

**Q2 — what does `POST /auth/register` accept, and what does it return?**
The body is settled and now matches exactly, because the service told us in
validation errors rather than in a document:

```json
{ "full_name": "Amelia Whitlock", "email": "…", "password": "…" }
```

Three fields, and **three only**: the service runs `extra="forbid"`, so a body
carrying `firstName`, `lastName`, `dateOfBirth`, `phone` or `address` is rejected
outright with `Extra inputs are not permitted` on each. The sign-up form used to
send all five and therefore could never succeed; it now sends the three. The
others are asked for during identity verification instead (§4.11), so the KYC
route needs to accept them — a date of birth, an address, and a mobile number we
can text a code to.

What we still do not know is the response. We read `email` off it and route to
the email-confirmation screen, falling back to what the customer typed if it is
absent. If you send `201 { "status": "verification_required", "email": "…" }`,
nothing needs to change; if you send something else, say what. Registering an
address that already exists must return the **same** `201` — no hint that the
address is taken.

---

## 4. Still being requested

Ordered to match your own milestones — account details and balance, then transaction
history, then transfers, then beneficiaries, then profile management, then security.
Nothing here is invented: each row corresponds to a screen that exists today and
calls the route named in the row. Those screens now show an error against your
service rather than a placeholder, which is the intended state of an unbuilt
endpoint.

### 4.0 The size of the gap, said plainly

**Eighteen of this app's twenty-six banking screens have no endpoint behind them at
all**, and a further five only half work. They are finished and waiting; the work is
on your side, not ours. If a demo of this app looks broken, this list is why.

| screen (route) | what it needs | section |
| -------------- | ------------- | ------- |
| `/banking` dashboard | `GET /v1/accounts`, `GET /v1/transactions`, `GET /v1/insights/spending` | §4.1, §4.2 |
| `/banking/accounts/[id]` | `GET /v1/accounts/{id}` | §4.1 |
| `/banking/transactions`, `/transactions/[id]` | `GET/PATCH /v1/transactions`, `POST /v1/transactions/{id}/dispute` | §4.2 |
| `/banking/send` | `GET /v1/payees` (mapped; document open), `/v1/payees/verification`, `POST /v1/payments`, `POST /v1/challenges/{id}/verify` | §4.3, §4.4, §2 |
| `/banking/scheduled` | `GET /v1/payments`, `/v1/standing-orders`, `/v1/direct-debits` + their cancels | §4.3 |
| `/banking/add-money/cheque` | `POST /v1/cheques` | §4.8 |
| `/banking/cards`, `/cards/[id]` | `GET /v1/cards`, `/{id}`, and the reveal/PIN/freeze/controls writes | §4.6 |
| `/banking/savings`, `/open/[slug]`, `/pots/[id]`, `/fixed/[id]` | `GET /v1/savings/products`, `/v1/pots…`, `/v1/savings/fixed…`, `POST /v1/withdrawals` | §4.7 |
| `/banking/statements`, `/statements/[id]` | `GET /v1/statements…` | §4.9 |
| `/banking/notifications` | `GET /v1/notifications…`, `POST /v1/notifications/read` | §4.9 |

The two auth screens that used to be in this table now have a path (see §4.0), so
they have moved to the half-working list: a mapped path is not a usable screen until
the documents on both sides agree.

Half-working, because one of their two or three routes exists:

| screen | works | missing |
| ------ | ----- | ------- |
| `/banking/add-money` and `/withdraw` | `POST /v1/transfers` | the account IBAN it displays (`GET /v1/accounts/{id}`), and the ATM PIN route (§4.6) |
| `/banking/settings/security` | `GET/DELETE /auth/sessions`, `POST /auth/sessions/revoke-others` | `POST /v1/me/password` — now mapped to `/auth/change-password`; body and SCA unconfirmed |
| `/banking/settings/profile` | `GET /auth/me` | `PATCH /v1/me` — now mapped to `/profile`; field names unconfirmed |
| `/banking/settings/preferences` | `GET /settings/notifications` (**shape unknown**) | `PATCH /settings/notifications` — mapped; existence and merge semantics unknown |
| `/banking/settings/identity` | `GET /kyc/status` | `POST /v1/kyc` (§4.11) |
| `/verify-email` | `POST /auth/otp/verify` and `/auth/otp/send` — mapped | the request and response documents differ from ours (§4.0) |
| `/forgot-password` | `POST /auth/password-reset/request` and `/confirm` — mapped | the confirm body and both responses are unconfirmed (§4.0) |

### 4.0 Auth follow-ups — what is mapped, and what is still missing

| method | front end asks for                 | your route                          | state                                                        |
| ------ | ---------------------------------- | ----------------------------------- | ------------------------------------------------------------ |
| `POST` | `/v1/auth/verify-email`            | `/auth/otp/verify`                  | mapped; **request and response differ** — adapter not written |
| `POST` | `/v1/auth/verify-email/resend`     | `/auth/otp/send`                    | mapped; **request and response differ** — adapter not written |
| `POST` | `/v1/auth/password/forgot`         | `/auth/password-reset/request`      | mapped; response unconfirmed                                  |
| `POST` | `/v1/auth/password/reset`          | `/auth/password-reset/confirm`      | mapped; body unconfirmed (`{ email, code, password }` on our side) |
| `POST` | `/v1/auth/refresh`                 | — none at any path                  | not mapped (§1.2)                                             |
| `POST` | `/v1/challenges/{id}/verify`       | — none                              | not mapped; blocks every SCA action (§2)                      |
| `POST` | `/v1/challenges/{id}/resend`       | — none                              | not mapped                                                    |

The OTP pair is the one place where the path matched and the document did not. Our
screen sends `{ email, code }` and expects `{ accessToken, customer }`; the resend
sends `{ email }` and expects `204`. We have not invented an adapter for your
document, because a wrong guess here signs nobody in and looks like a wrong code.
Send us the two request and response bodies — field names and status codes — and the
screen is finished on our side in one change.

The password-reset confirm pair has the same gap but less of it: the request body is
ours (`{ email, code, password }`) and the response is expected to be `204`. Confirm
or correct both.

### 4.1 Accounts and balance — your next milestone

| method | front end asks for      | what the UI does with it               |
| ------ | ----------------------- | -------------------------------------- |
| `GET`  | `/v1/accounts`          | the dashboard and the account switcher |
| `GET`  | `/v1/accounts/{id}`     | account detail                         |

We ask for the **plural** route rather than `/account`: a customer can hold a
current account, a joint account and an easy-access account at once, and the
dashboard draws all of them as a stack. `GET /accounts` returns all of them.

The shape we need per account is in §5.5 — `balance { current, available }` in
integer cents, `iban` and `nib`, `status`, `overdraft`, `interestAer`.

Two things about the balance that are worth being pedantic over:

- **`available` is authoritative.** The front end will not compute it. If a pending
  card payment should reduce what can be spent, that has to be in the number you
  send, because the app only ever draws what it is given.
- **A transfer must not move a figure we invented.** Whatever the balance is after
  a movement, `/accounts` is where we read it — we re-fetch after anything that
  moves money rather than adjusting a number on screen ourselves.

### 4.2 Transaction history

| method  | front end asks for               | what the UI does with it                              |
| ------- | -------------------------------- | ----------------------------------------------------- |
| `GET`   | `/v1/transactions`               | the list, its filters, its search, and endless scroll |
| `GET`   | `/v1/transactions/{id}`          | one transaction                                       |
| `PATCH` | `/v1/transactions/{id}`          | set a category, add a note                            |
| `POST`  | `/v1/transactions/{id}/dispute`  | dispute a card payment (`{ "reason" }`)               |
| `GET`   | `/v1/insights/spending?month=`   | dashboard spending insight (see below)                |

There is no separate `/transactions/search` route. Search is query
parameters on `GET /v1/transactions`.

Query parameters we send, all optional: `q` (searches counterparty, description,
reference and the amount as typed), `direction` (`in`|`out`), `category`,
`accountId`, `status`, `from`, `to` (dates), `limit`, `cursor`. Please tell us which
of these you accept and what you would rather they were called — the list is one
screen's worth of filters and we would rather rename ours than have you support
aliases.

Per-transaction we need `amount` **signed** (negative is money out), `balanceAfter`
(null while pending), `status`, `type`, `category`, `description`, `counterparty`
(name, masked `iban`, merchant category and location), `createdAt`, `bookedAt`, and
the `disputable` flag. See §5.5 for the full list and the enums the UI switches on.

`POST /v1/transactions/{id}/dispute` body is `{ "reason": "…" }`. Only a
transaction with `disputable: true` and no open dispute can be disputed;
otherwise `409 not_disputable`. On success it returns the transaction with
`dispute { id, status: "open", openedAt }` and raises a `card` notification.

`GET /v1/insights/spending?month=YYYY-MM&accountId=` (both dashboard and
account detail; `accountId` optional) returns
`{ month, moneyIn, moneyOut, previousMonthOut, byCategory: [{ category, amount, count }] }`.
Money moved between the customer's own accounts and pots is excluded from
spending. There is no other insights route.

### 4.3 Transfers, payments, standing orders and Direct Debits

| method | front end asks for            | what the UI does with it                                |
| ------ | ----------------------------- | ------------------------------------------------------- |
| `POST` | `/v1/transfers`               | move money between the customer's own accounts and pots |
| `POST` | `/v1/payments`                | pay someone else (**SCA**, or exempt)                   |
| `GET`  | `/v1/payments?status=`        | what is held, and what is booked for a date             |
| `GET`  | `/v1/payments/{id}`           | one payment                                             |
| `POST` | `/v1/payments/{id}/cancel`    | cancel a payment booked for a future date               |
| `GET`  | `/v1/standing-orders`         | Scheduled screen: repeating payments                    |
| `POST` | `/v1/standing-orders`         | create a standing order (**SCA**)                       |
| `DELETE` | `/v1/standing-orders/{id}`   | stop a standing order                                   |
| `GET`  | `/v1/direct-debits`           | Scheduled screen: company collections                   |
| `DELETE` | `/v1/direct-debits/{id}`     | cancel a Direct Debit mandate                           |

`POST /v1/transfers` — **no code**, because it is money moving between the customer's
own places:

```json
{
  "from": { "type": "account", "id": "acc_…" },
  "to": { "type": "pot", "id": "pot_…" },
  "amount": 10000
}
```

→ `201 { "id", "amount", "from", "to", "completedAt" }`. A transfer must not dip
into an overdraft, and it writes a `transfer` transaction on **each** side. Your
spec has `/transactions` as a read; the write side of an internal movement is where
it goes.

`POST /v1/payments` takes the account it is going to in **one of two forms**:

```json
{
  "fromAccountId": "acc_…",
  "payeeId": "pye_…",
  "amount": 25000,
  "reference": "Rent October",
  "purpose": "bill",
  "scheduledFor": null
}
```

```json
{
  "fromAccountId": "acc_…",
  "amount": 25000,
  "reference": "Rent October",
  "purpose": "bill",
  "scheduledFor": null,
  "payee": {
    "name": "A Silva",
    "iban": "PT50000201231234567890154",
    "accountType": "personal",
    "vopOutcome": "match"
  }
}
```

`payeeId` when the customer picked someone they have paid before; the inline
`payee` object when they typed the details, which is the ordinary case. Please
**find-or-create a beneficiary** from the inline details, matching on the IBAN, so
the second payment to someone keeps their history rather than starting a duplicate.
This is where your `POST /beneficiaries` is useful even though we will not call it
directly — see §4.4.

`vopOutcome` carries what Verification of Payee said, so the record of the decision
is not lost. Validate the inline details and answer `422 invalid_request` with
`fields` naming whichever of `name` or `iban` is wrong — the name is 2+ characters,
and a Portuguese IBAN is 25 characters and passes its own check digits.

`amount` is **integer cents** (§5.1). `reference` is ≤18 characters from
`A–Z a–z 0–9 space - . / &`. `purpose` is optional and, in the reference
implementation, a payment marked `safe_account` is **refused** with
`422 blocked_scam_risk` — please keep that; it is the scam that costs people their
life savings. A successful payment returns the `Payment` shape, with a
`trackingReference` (the SEPA end-to-end identification) on it, because that is the
number the customer will quote when they raise it with us, and a `transactionId`
once the money has actually moved, because that is where the customer goes to read
it.

`GET /v1/payments?status=` is what fills the Scheduled screen: payments booked for a
date, plus anything held for a check. `GET /v1/payments/{id}` returns one
payment. `POST /v1/payments/{id}/cancel` only works while `status` is
`scheduled`, otherwise `409 not_cancellable`.

Standing orders: `POST /v1/standing-orders` body is
`{ fromAccountId, payeeId, amount, reference, frequency, firstPaymentDate, endDate? }`
(**SCA**, `202` with a challenge like a payment). `DELETE /v1/standing-orders/{id}`
marks the order `cancelled`. Direct Debits are read-only from the app:
`GET /v1/direct-debits` lists mandates, `DELETE /v1/direct-debits/{id}` cancels
one (`status: cancelled`, `nextCollection: null`). No screen creates a Direct
Debit and none edits either list in place.

### 4.4 Payees — your name for them is beneficiaries

Your spec: `POST /beneficiaries`, `GET /beneficiaries`, `GET /beneficiaries/{id}`,
`PATCH /beneficiaries/{id}`, `DELETE /beneficiaries/{id}`. The front end asks for
its own names and the client translates; the read is mapped in `REMOTE` (§1.1):

| method | front end asks for | your service exposes | what the UI does with it                              |
| ------ | ------------------ | -------------------- | ----------------------------------------------------- |
| `GET`  | `/v1/payees`       | `GET /beneficiaries` | the "send again" strip on the Send screen — **mapped; document still unknown** |

**There is no beneficiary CRUD in the app, and that is a product decision, not an
oversight.** The Send screen collects the account details on the payment form
itself and sends them inline (§4.3); there is no "add a payee" screen, no edit
screen and no delete. So `POST`/`PATCH`/`DELETE` on `/beneficiaries` are yours to
have, but nothing in the UI will call them — unless you would rather we did, in
which case the answer is a screen and we will build it. What we do need from
`GET /v1/payees` (your `GET /beneficiaries`) is: the name, the IBAN, the bank name, the account type,
`lastPaidAt`, and the last Verification of Payee outcome (see below).

Two verification routes are still wanted, and they are **not** CRUD:

| method | front end asks for         | what the UI does with it                              |
| ------ | -------------------------- | ----------------------------------------------------- |
| `POST` | `/v1/payees/verification`  | Verification of Payee, asked while the customer types |

```json
{
  "name": "A Silva",
  "iban": "PT50000201231234567890154",
  "accountType": "personal"
}
```

→ `200 { "id", "outcome": "match" | "close_match" | "no_match" | "unavailable",
"suggestedName"?, "accountTypeMismatch"?, "checkedAt" }`. `suggestedName` comes back
on a `close_match` so the form can offer "did you mean…". The Send screen asks this
while the customer is still typing, so keep it cheap and expect it often: the
answer is rendered beside the form, a `close_match` offers the suggested name in one
tap, and a `no_match` has to be ticked before Send will work. `unavailable` must
**not** block a payment — Verification of Payee being down is our problem, not the
customer's — but the screen says plainly that we could not check.

If you would rather this were `POST /beneficiaries/verification` or a query on
`GET /beneficiaries`, that is fine; it just needs a row in `REMOTE`.

### 4.5 Profile, security and sessions

Your spec names these; our names for them are different, which is now a table row
apart from the documents.

**Sessions are mapped now** (§1.1): the device list calls `GET /auth/sessions`, and
removal calls `DELETE /auth/sessions/{id}`. What is still missing is the session
object's fields — see §3.1 — so the screen checks each row for the fields it draws
and shows an explicit error, rather than a blank device, if your document does not
carry them.

| your route                      | front end asks for           | note                                                                    |
| ------------------------------- | ---------------------------- | ----------------------------------------------------------------------- |
| `GET /auth/me`                  | `GET /v1/me`                 | mapped; the shell's document — confirm it is the `Customer` shape in §5.5 |
| `GET /profile`                  | —                            | not called by the client; tell us if this is the fuller customer document |
| `PATCH /profile`                | `PATCH /v1/me`               | mapped by method; `{ preferredName?, address? }` immediate, `{ phone }` is **SCA** — confirm the field names |
| `POST /auth/change-password`    | `POST /v1/me/password`       | mapped; **SCA**; body `{ currentPassword, newPassword }` — confirm        |
| `GET /auth/sessions`            | `GET /v1/me/devices`         | mapped; every session, with `current: true` on this one — **shape open** |
| `DELETE /auth/sessions/{id}`    | `DELETE /v1/me/devices/{id}` | mapped; `409 current_device` for the one you are on — sign out instead   |

**One path is in dispute.** The first version of this document had the password
change at `POST /profile/change-password`; the later route table says
`POST /auth/change-password`. The client is mapped to the latter. Please confirm
which is live — a wrong guess here is a 404 on the one screen where a customer is
already worried about their account.

`POST /v1/me/password` expects the challenge and, on success, a body carrying
`{ "ok": true }` — the UI treats a non-null result as "changed". Confirm that this
is still the response for whichever path is real.

`DELETE /auth/sessions/{id}` on the session you are using must be refused with
`409 current_device` rather than silently signing the customer out mid-screen;
`DELETE /auth/sessions/current` is what the sign-out button uses.

Preferences are the other half of this. `GET /settings/notifications` has shipped
(§3) but we do not know its document, and the `PATCH` did not answer the probe. Both
halves are now mapped in `REMOTE`; the document and the merge semantics are what
remain open:

| front end asks for            | your service exposes              | note                                        |
| ----------------------------- | --------------------------------- | ------------------------------------------- |
| `GET /v1/me/preferences`      | `GET /settings/notifications`     | preference switches — confirm the shape     |
| `PATCH /v1/me/preferences`    | `PATCH /settings/notifications`   | **partial merge, not replace** (see below)  |

The hub covers which notification channels are on, whether balances are
hidden on screen, and marketing by email and post. One rule there:

- `PATCH` is sent as a **partial** and must **merge, not replace**. The front end
  writes one switch at a time — e.g.
  `{ "notifications": { "card": { "email": false, "push": true, "sms": false } } }`
  — and rolls the UI back if you refuse. Returning the whole settings object from
  the write lets the screen stay in step.

### 4.6 Cards — not in your specification

| method  | front end asks for                  | note                                            |
| ------- | ----------------------------------- | ----------------------------------------------- |
| `GET`   | `/v1/cards`                         | every card, with its controls                   |
| `POST`  | `/v1/cards/{id}/freeze` · `/unfreeze` | immediate, no code                              |
| `PATCH` | `/v1/cards/{id}/controls`             | body is a partial `controls` object             |
| `POST`  | `/v1/cards/{id}/details`              | **SCA** — PAN, expiry, CVV                      |
| `POST`  | `/v1/cards/{id}/pin`                  | superseded — the ATM PIN is the auth PIN; see below |
| `POST`  | `/v1/cards/{id}/activate`             | only valid while `status` is `ordered`          |
| `POST`  | `/v1/cards/{id}/report`               | `{ "reason": "lost" \| "stolen" \| "damaged" }` |

**The PIN route changed in the mapping pass.** The product decision is that the ATM
PIN is the customer's **auth PIN**, not a per-card credential, so the front end
should not call a per-card `/pin` route at all. Your `/me/pin` is the right home.
What we need confirmed is what it does: does it **return** the PIN after SCA (so the
Withdraw and card screens can show it), or is it write-only (set/change)? Is it one
PIN per customer or one per card? Until that is settled the screens show an explicit
error and no PIN; we will not invent a value or map a reveal onto a setter. If
`/me/pin` is write-only, say so and we will draw a set-PIN screen instead of a
reveal.

`report` → `201 { "card": Card, "replacement": Card }`; the replacement is
`ordered` with an `arrivesBy` date. `lost`/`stolen` also set the old card to
`blocked`; `damaged` leaves it usable until the new one arrives. A blocked card
must refuse `/details` and `/pin` with `409 card_state` and a sentence a customer
can read — the screen no longer offers the reveal at all, so a refusal here should
be rare rather than impossible.

One behaviour to preserve: turning the **gambling block off** does not take effect
immediately. `PATCH /controls` returns the card with `gamblingBlockLiftsAt` set
(24–48 hours out) and the block still **on**. Turning it on is instant. This is the
whole point of the control, and a client cannot fake it — the server must own it.

**There are no spending limits on a card, and no limits in the model.** A limit
that says "you can spend €X a day" is a rule the product does not have, so nothing
draws one and there is nothing to send. The only thresholds left are ours and
internal: when a payment is held for a check.

### 4.7 Savings, pots and early withdrawals — not in your specification

| method   | front end asks for                               | note                                                |
| -------- | ------------------------------------------------ | --------------------------------------------------- |
| `GET`    | `/v1/pots` · `/v1/pots/{id}`                     |                                                     |
| `POST`   | `/v1/pots`                                       | `{ name, target?, targetDate?, tint? }` → `201 Pot` |
| `PATCH`  | `/v1/pots/{id}`                                  | `{ name?, target?, targetDate?, tint?, roundUps? }` |
| `DELETE` | `/v1/pots/{id}`                                  | sweeps any balance back to the account, then `204`  |
| `GET`    | `/v1/savings/products`                           | the fixed-term products on offer                    |
| `GET`    | `/v1/savings/fixed` · `/v1/savings/fixed/{id}`   | fixed-term accounts held                            |
| `POST`   | `/v1/savings/fixed`                              | open one — **SCA**                                  |
| `GET`    | `/v1/withdrawals` · `/v1/withdrawals/{id}`       | early-withdrawal requests                           |
| `POST`   | `/v1/withdrawals`                                | ask to break a fixed term early (see below)         |

`POST /v1/savings/fixed` body:
`{ "productId", "amount", "fromAccountId", "keyFactsAccepted": true,
"maturityInstruction": "renew" | "to_current" }`. `keyFactsAccepted` must be
literally `true` or the open is refused; this is the consent record.

`roundUps` is **exclusive across a customer's pots** — switching it on for one pot
turns it off for every other. Enforce it server-side.

`interestAccrued`, `interestPerDay` and `interestProjected` are computed, not
stored: the screens show a live estimate and the front end will not accrue interest
itself.

`POST /v1/withdrawals` body:
`{ "sourceKind": "fixed_saving" | "pot", "sourceId", "reason" }` (`reason` is a
sentence, ≥10 characters). Breaking a fixed term needs the bank to agree, so the
request sits as `pending` until approved or declined (`decidedAt`,
`decisionReason`); approval returns the principal to the current account.
A second `pending` request for the same source is refused with
`409 already_pending`. Withdrawing from an empty pot is `422`, and from a saver
that is no longer locked away is `409 not_available`.

### 4.8 Cheques — not in your specification

| method       | front end asks for | note                                                                                 |
| ------------ | ------------------ | ------------------------------------------------------------------------------------ |
| `GET` · `POST` | `/v1/cheques`    | `POST` body: `{ accountId, amount, payerName, chequeNumber, frontImage, backImage }` |

A cheque is scanned and paid in from a phone; it clears on the image cycle, so the
row carries `clearsBy` and can come back `returned` with a `returnReason`. There is
no cap on how much can be paid in by cheque.

### 4.9 Statements and notifications — your "optional, later"

| method | front end asks for               | note                                            |
| ------ | -------------------------------- | ----------------------------------------------- |
| `GET`  | `/v1/statements?accountId=`      | `{ data: Statement[] }`                         |
| `GET`  | `/v1/statements/{id}`            | the full statement with its transactions        |
| `GET`  | `/v1/notifications?unread=true`  | paged, newest first                             |
| `GET`  | `/v1/notifications/unread-count` | polled every 30s for the badge                  |
| `POST` | `/v1/notifications/read`         | `{ "all": true }` or `{ "ids": ["…"] }` → `204` |

Your spec has `PATCH /notifications/{id}` for marking one read. Ours is a bulk
`POST /notifications/read` because the inbox has "mark all as read" and a row that
opens a notification marks it on the way through; if you would rather it were
`PATCH /notifications/{id}` we will call that per row, but we do still need the
"all" case to be one request.

Statements are **generated from booked transactions** for a period that is complete
(`YYYY-MM`), not a stored blob, if that suits. Any stable `id` works, as long as
`GET /statements/{id}` returns `StatementDetail`: the period figures plus the
account's own details
(IBAN, NIB, BIC), the holder's name and address, and the transactions, oldest first,
each with a running `balanceAfter`.

There is **no secure messaging**. A message thread is not in your specification and
the front end has no inbox, no thread and no compose: the screens that used to ask
the customer to "send us a message" now send them to the help page. Please do not
build `/v1/messages/*`. If a channel is added later it should be a real one, and
`AppNotification` should gain a `kind` for it — see §5.5.

### 4.10 Money movement — what we have deliberately not built

Money in and money out are three screens now: **Add money** (your own IBAN and NIB
shown on the page, plus a cheque and a move from your own accounts and pots),
**Withdraw** (the card and its PIN behind a code, plus a move to another account),
and **Send** for paying other people. Nothing there needs a route you have not
already been asked for — `POST /v1/payments`, `POST /v1/transfers`, `POST /v1/cheques`,
`GET /v1/cards` and the auth PIN at `/me/pin` (§4.6) cover all of it.

There is no **Payments hub**: Sent, Scheduled and Payees are not three tabs behind
one door, they are a Send screen, a Scheduled screen, and the transactions list.
Booked payments are cancelled from the Scheduled screen itself, so
`POST /v1/payments/{id}/cancel` is the only write that page makes besides its
lists (`GET /v1/payments?status=`, `GET /v1/standing-orders`,
`DELETE /v1/standing-orders/{id}`, `GET /v1/direct-debits`,
`DELETE /v1/direct-debits/{id}`).
The bank name on an IBAN's bank code is derived in the front end with no request —
see §5.6.

Two things the screens do **not** offer, because there is no honest way to fake them
and we would rather say so than draw a button that lies:

- **Paying in cash** at a branch or a paying-in machine. Real banks credit this
  against a reference; if you want it in the app it needs a route of its own, and we
  will build the screen when you have one.
- **A card top-up** from a debit card held elsewhere. Again: a deposit route, not a
  transfer, and it carries its own SCA and chargeback rules.

An ATM withdrawal is not a request the app makes — the money leaves at the machine
— so Withdraw shows the card, where it works, and the PIN, and nothing else. If your
side would rather the app _initiate_ a withdrawal, that is a new route and we will
need the contract before we can draw it.

### 4.11 Identity verification — the read shipped, the write did not

There is a screen at Settings → Identity. It reads `GET /kyc/status`, which you
answer, and it submits the customer's document to **`POST /v1/kyc`**, which you do
not — probing `/kyc` itself returns `404` for both `GET` and `POST`, so there is no
submission route at any path we could guess (`/kyc/submit`, `/kyc/documents`,
`/kyc/verify` and `/kyc/upload` are all `404` too).

So a customer can see their verification state and cannot start or restart
verification. What we send when the route exists:

| method | front end asks for | body |
| ------ | ------------------ | ---- |
| `POST` | `/v1/kyc` | `multipart/form-data` — `full_name`, `date_of_birth` (`YYYY-MM-DD`), `phone`, `document_type`, `document` (the file) |
| `POST` | `/v1/kyc/status/reset` | no body; "start this again" after a rejection |

**This route is now the only home for three fields we used to collect at sign-up.**
`POST /auth/register` refuses anything but `full_name`, `email` and `password`
(§3, Q2), so the date of birth, the address and the mobile number the customer
gives us have nowhere else to go. The customer-facing consequence is real: without
a mobile number on file there is no destination for an approval code, so every
SCA-gated action in §2 has nowhere to send to. Please confirm that this route — or
`PATCH /profile` (§4.5) — is where they belong, and which of them you want in the
form at all.

Tell us the document types you accept (passport, driving licence, residence permit?)
and the maximum file size, and we will constrain the picker to match instead of
letting the customer upload a 20 MB scan you will reject.

---

## 5. The contract that is not routes

These are the things that break _every_ screen if we disagree.

### 5.1 Money

**Integer minor units, everywhere. No floats, no strings, no formatted values.**
`25000` is €250.00. The front end formats with `Intl.NumberFormat` and never does
arithmetic on a formatted string. Please send and accept integers only; a JSON
number with a decimal point is a bug even when it lands on a whole euro. This is the
one rule in your specification that we would enforce hardest, because it is the one
that fails silently: `250.00` renders as €250.00 until something multiplies it.

### 5.2 Currency — **settled: EUR**

The product is a Portuguese bank, so the money is **euro**, in integer cents, and
the identity runs all the way through: IBANs and NIBs rather than sort codes and
account numbers, SEPA Credit Transfer rather than Faster Payments, Verification of
Payee rather than Confirmation of Payee, and the Portuguese deposit guarantee rather
than the FSCS. `NEXT_PUBLIC_CURRENCY` still exists and still defaults to `EUR`; it is
there so a deployment cannot silently drift, not as an invitation to ship pounds.
Nothing in the UI is UK-shaped any more, and nothing should be added that is.

### 5.3 Time

- Timestamps: ISO 8601 **UTC, with a `Z`** (`2026-10-11T14:05:00.000Z`).
- Dates without a time: `YYYY-MM-DD`.
- Statement periods: `YYYY-MM`.
- Everything is displayed in `Europe/Lisbon`, and "today" for scheduling is the
  Lisbon day. A payment scheduled for "tomorrow" must mean tomorrow in Lisbon.

### 5.4 Pagination and lists

Cursor pages, not offsets:

```json
{ "data": [ … ], "nextCursor": "…" }
```

`nextCursor` is `null` on the last page. Pass it straight back as `?cursor=…`.
`limit` defaults to 30 and is capped at 100; tell us if you would rather send a
different default.
Short lists — cards, pots, beneficiaries, sessions, standing orders, Direct Debits,
statements, products — return `{ "data": [...] }` with no cursor at all, because
they are bounded.

If your service pages differently, say so and we will match it — but the transaction
list is infinite-scroll, so it needs _some_ stable way to ask for the next page that
does not shift when a new transaction arrives.

### 5.5 The shapes the UI switches on

These are already fixed in `lib/bank/types.ts`. A new value in any of them is a new
label, or a blank row — so please make them a conversation, not a
surprise. Activity rows deliberately show no per-category picture: every
transaction is one of two arrows (money in, money out) and the category names
the row in words. A new `category` therefore needs no icon work; it needs a
label and a place in the spending breakdown.

- **`Customer`** — `id, firstName, lastName, preferredName?, email, emailVerified,
phone, dateOfBirth, address, customerSince, kycStatus, security { twoFactorMethod:
"sms"|"app", lastLoginAt, passwordChangedAt }`. `phone` is held for identity
  checks and the code step only — it is never shown in full and never offered as
  a way to reach us. There is no address or phone number in the marketing copy,
  and no screen asks for one except registration and the code.
- **`kycStatus`** — `not_started | in_review | approved | rejected | info_requested`
- **`Account`** — `id, type: current|joint|easy_access, name, iban, nib, bic,
currency: "EUR", balance { current, available }, overdraft?, interestAer?,
status, openedAt, holders[]`. There is no sort code and no 8-digit account
  number: `iban` is `PT50` + the 21-digit `nib`, and `nib` is sent beside it because
  it is the number a Portuguese customer quotes.
- **`Transaction`** — `id, accountId, amount (signed), balanceAfter (null while
pending), status: pending|booked|declined|reversed, type: card | sepa_transfer |
standing_order | direct_debit | transfer | interest | cheque | atm | fee | refund |
adjustment, category, description, counterparty { name, iban?, merchant? },
createdAt, bookedAt, reference?, paymentId?, cardLast4?, notes?, disputable,
dispute?`
- **`category`** — `groceries | eating_out | transport | bills | shopping |
entertainment | health | travel | housing | income | savings | transfers | cash |
general`
- **`Payment`** — `status: requires_authorisation | scheduled | processing | held |
completed | cancelled | returned | failed`, plus `scheme: sepa | internal`,
  `transactionId`, `trackingReference`, `hold?`, `outcomeNote?`. `hold` is a fraud
  hold: `{ placedAt, reviewBy, customerAction? }`, where `reviewBy` is the end of the
  fourth business day the regulations allow and `customerAction` is what we need from
  the customer in their words. What the review is looking for is never said.
- **`Payee`** (your beneficiary) — `id, name, iban, accountType: personal|business,
bankName, vop, createdAt, lastPaidAt, defaultReference?`. `vop` is what
  Verification of Payee last said about it — one of `match | close_match | no_match |
unavailable`. No route creates one directly; see §4.4.
- **`Card`** — `kind: physical|virtual`, `status: active|frozen|blocked|ordered`,
  `controls` (7 booleans: `online, contactless, atm, abroad, magstripe, wallet,
gamblingBlock`), `gamblingBlockLiftsAt`, `arrivesBy?`. There is no `limits` object
  and there must not be one — see §4.6.
- **`Cheque`** — `status: submitted | cleared | returned`, `clearsBy`, `returnReason`
- **`Pot`** — `tint: blush | butter | sky | mint | lilac`, `roundUps`,
  `interestAccrued`
- **`AppNotification`** — `kind: payment_in | payment_out | payment_held |
payment_released | payment_returned | card | security | savings | statement |
cheque`, `title`, `body`, `href` (a path **inside** online banking, or null),
  `readAt`. A notification about a payment should point at the transaction, since
  that is where the payment is now explained.

If the real service needs a value that is not on one of these lists, tell us and we
will teach the UI to draw it. Do not smuggle it through as a free string.

### 5.6 Bank names

The Send screen names the bank an IBAN belongs to while the customer is typing,
and it does it with a table in the browser (`lib/bank/banks.ts`) keyed on the
four-digit bank code that follows `PT50` — Novo Banco on `0007`, Millennium BCP on
`0033`, and so on. Nothing is asked of you, and a bank code the table does not know
is left unnamed rather than guessed at.

If your side can do this properly, `bankName` on a beneficiary and on a payment's
payee is where it should arrive, and the front end will prefer it when it is
present. What it must **never** be is a wrong name on the wrong bank code: please
send `null` rather than a guess, because the screen says only as much as it knows.

---

## 6. What the front end has completed

For your reference, so you can see what is waiting on what. All of it is built, and
all of it will run against your service the moment the route behind it exists — the
screens are finished, the routes behind them are the work.

**Marketing site** — landing page, current account, savings, business account,
joint accounts, loans, investments, premium, help. The header and footer both link
into `/login` and `/open-account`, so the site explains the bank and then lets you
in to it.

**Auth** — sign in (with the code step), open an account, confirm your email,
forgot password, sign out. Dead-session handling: any `401` triggers one silent
refresh, then a redirect to sign in. This is the part your service already answers.

**Dashboard** — balances, recent activity, spending insight, quick actions, and the
hide-balances switch that blanks every figure on every screen. Waiting on §4.1.

**Money** — accounts and account detail, transactions with search/filter/paging,
transaction detail (category, notes, dispute), **Send** (account details, then an
amount, with Verification of Payee and the code), **Scheduled** (payments booked
for a date, standing orders and Direct Debits, each cancellable from its row),
move money between your own accounts and pots. Sent payments are read afterwards
as transactions; there is no separate payment receipt screen.

**Cards** — list, detail, freeze/unfreeze, the seven spending controls, reveal
details and PIN behind a code, report lost/stolen/damaged and order a replacement,
activate a new card. No limits: the product has none, so nothing draws one.

**Savings** — pots (create, edit, target, tint, round-ups, delete), fixed-term
products and opening one, savings overview.

**Money in** — add money (your own IBAN and NIB shown on the page
with a copy button, BIC one tap away, a cheque deposited with both images,
a move in from your own accounts and pots), and the cheques still clearing.

**Money out** — withdraw (the card, where it works, the PIN behind a code, and a
move out to another account or pot).

**Statements** — list by account and month, printable statement with a running
balance. CSV export from the statements list, the transactions list, and any
single transaction.

**Notifications** — the notification inbox with read/unread. There is no secure
messaging: the screens that offered it now point at the help page (§4.9).

**Settings** — hub, profile (name, phone with a code, address, email), security
(password with a code, sessions and remove, "sign out everywhere else"),
notifications and preferences, **identity verification** (see the state, submit a
document), and **primary currency**.

**Crypto deposits** — the methods you can pay in with (coin and network), opening a
deposit and being given the address, submitting the transaction hash, attaching a
proof image, cancelling one, and the history with each deposit's state.

**Currency** — balances per currency, a conversion priced as a quote and then
confirmed, the conversion history, and which currency the customer is shown in.

On a desk, a page whose left column is a form keeps its right-hand summary pinned
while the form scrolls. That is presentation, nothing to do with you, and it is
mentioned only so that a screenshot of a "stuck" card does not read as a bug.

---

## 7. Questions we need answered

1. **Error shape** — you send `{ error: { code, message, details } }` on `401` but
   FastAPI's `{ detail: … }` on `404`/`405`, and every form in the app reads
   `fields`, not `details`. One shape, or tell us which to parse. (§1.4) — worth
   settling first, it is the cheapest item here.
2. **Refresh and expiry** — is there a refresh route, an expiry on the login
   response, or a distinct code for "expired"? (§1.2)
3. **The shipped response bodies** — a real sample of each of the routes in §3, most
   urgently `GET /auth/sessions`, a crypto deposit and a currency quote. This is the
   largest single blocker now that the mock is gone. (§3.1)
4. **Login response** — the exact body: token field name, customer object, and
   whether a code step can ever be required. (§3, Q1)
5. **Register** — does it send a code by email, and is `POST /v1/auth/verify-email` the
   right way to confirm it? Does an existing address return the same `201`? (§3, Q2; §4.0)
6. **`GET /v1/transactions`** — which of our query parameters you accept, and what you
   would rather they were called. (§4.2)
7. **Payees / beneficiaries** — `GET /v1/payees` is now mapped to
   `GET /beneficiaries`; we still need its document. Do you want us to build the
   create/edit screen your CRUD implies? Where does Verification of Payee live?
   (§4.4)
8. **Notifications** — bulk `POST /v1/notifications/read` as one request, or per-row
   `PATCH /notifications/{id}`? And what does `GET /settings/notifications` return —
   is it the same document, and does `PATCH` merge a partial? (§4.5, §4.9)
9. **KYC submission** — `GET /kyc/status` exists and `POST /kyc` does not, at any
   path we could guess. Which document types, what file size cap, and where does the
   customer restart after a rejection? (§4.11)
10. **MFA** — is `POST /auth/mfa/enroll` enough after `GET /auth/mfa/status`, what is
    the enrolment body (secret, `otpauth_url`?), and are recovery codes returned
    exactly once? (§3.1)
11. **SCA** — the whole of §2 is a request, not a description: challenge shape, the
    `410`/`429`/`409` codes, 6 digits, 3 attempts, masked destination, and a
    dynamic-linking `purpose`. Confirm or correct.
12. **Idempotency-Key** — do you honour it on `POST /v1/payments`, `/v1/transfers` and
    `/v1/savings/fixed`? (§1.3)
13. **Cards, pots, savings, withdrawals, cheques, standing orders, Direct Debits,
    disputes, spending insights** — none of these are in your specification. Are they
    yours to build? (§4.2–4.8)
14. **Preferences** — the path is settled: `GET/PATCH /v1/me/preferences` maps to
    `/settings/notifications`. What does the document look like, does `PATCH` exist,
    and does it partial-merge? (§4.5)
15. **Password change path** — `POST /auth/change-password` or
    `POST /profile/change-password`? The client is mapped to the first. What is the
    body (`currentPassword`/`newPassword`?), does it raise an SCA challenge, and what
    does success return? (§4.5)
16. **ATM PIN** — the product decision is that the ATM PIN is the customer's auth
    PIN. Does `/me/pin` return it after SCA, or is it a setter? One per customer or
    one per card? (§4.6)
17. **The OTP pair** — exact request and response bodies for
    `POST /auth/otp/verify` and `POST /auth/otp/send`. Our screens send
    `{ email, code }` / `{ email }`; whether verification returns the token and
    customer is what decides if the email-confirmation screen can finish sign-in.
    (§4.0)

Until (1) and (2) are settled, and until the bodies in (3) are written down, most of
this app shows an error rather than a screen. That is the honest state of the
integration, and it is now visible on every page instead of hidden behind a mock.

# Caixa de Crédito — Send, Deposit and Withdraw Documentation

**A product-flow and business-logic specification.**
No code, no endpoints, no provider contracts. This document defines what the three
flows should do, what the existing product can actually support today, and what
still has to be decided before any of it is built.

|                  |                                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Product name     | **Caixa de Crédito**                                                                                                    |
| Market           | Portugal                                                                                                                |
| Currency assumed | **EUR (€)** — see [§G.1](#g1-currency--the-blocking-decision)                                                           |
| Document date    | 11 October 2026                                                                                                         |
| Research status  | **incomplete** — live source verification was blocked while this was written. See [§H](#h-sources-and-research-status). |

## How to read this document

Every statement is labelled, and the labels matter more than the prose:

| Label          | Means                                                                           |
| -------------- | ------------------------------------------------------------------------------- |
| **Confirmed**  | It exists in this repository today and a screen calls it.                       |
| **Proposed**   | A recommendation. Not agreed, not built.                                        |
| **Unverified** | We believe it but have no evidence. Must be checked.                            |
| **DECISION**   | Someone other than the author has to choose. Listed in [§G](#g-open-decisions). |

Nothing in this document is a legal conclusion. Where a legal or regulatory
question arises it is flagged for compliance review rather than answered.

---

# A. Existing-state findings

## A.1 What the product actually is

**Confirmed, from the repository.**

This repository is a **marketing website plus an online-banking front end for a
fictional UK retail bank called Marlow**, built as a Next.js application. It is
not a bank. There is no licence, no regulator, no partner, no account agreement
and no customer funds anywhere in it.

The evidence:

- `README.md` states it plainly: _"Marketing site for Marlow, a fictional UK
  retail bank"_ and, under _"Before this goes anywhere public"_, _"Marlow is a
  fictional bank. Every rate, fee, phone number and statistic in the copy is
  invented."_
- The banking screens live under [app/(bank)/banking/](<app/(bank)/banking/>) and
  all read from **a service over HTTP**. There is no mock: the in-browser
  `lib/bank/demo/` server has been deleted.
- The only place that talks to a network is [lib/bank/client.ts](lib/bank/client.ts#L17-L18).
  With `NEXT_PUBLIC_API_URL` **unset** every request is refused outright.
  With it **set**, requests go over HTTP to a service we cannot see from here.
- [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md) describes a FastAPI/PostgreSQL service
  behind that variable and lists **five routes as shipped** (`/auth/login`,
  `/auth/logout`, `/auth/register`, `/auth/me`, `/health`). Everything else the
  banking screens need is listed there as _"still being requested"_.

So the honest classification is:

> **A front-end prototype against a browser mock, with an integration to a
> back-end service that the repository cannot verify.**

That last clause is the important one. Whether the service behind
`NEXT_PUBLIC_API_URL` is a real bank, a partner-backed e-money account, a
software sandbox, or nothing at all is **not determinable from this repository**
and must be established before this specification is treated as describing a real
product. **Unverified.**

The name **Caixa de Crédito** appears nowhere in the repository. It should be
treated as a brand for a product that does not exist yet, not as a rename of
something that does.

> **Compliance flag.** The brief states the name must not be read as implying
> licensing status, regulator, parent institution, or customer-fund protection.
> That instruction is correct and the reverse is also true: nothing in this
> repository establishes that Caixa de Crédito _may_ hold customer funds, and the
> name of a "caixa" (a savings bank / credit institution) is a loaded one in
> Portugal. **Review required before the name is used publicly.**

## A.2 Confirmed existing behaviour

Everything in this list works today against the mock. `lib/bank/types.ts` is the
contract; [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md) documents it field by field.

**Money and accounts**

- Money is an **integer number of minor units** (pence) everywhere. No floats,
  no strings. `Transaction.amount` is signed — negative is money out.
  ([lib/bank/format.ts](lib/bank/format.ts#L51-L54), [§5.1 of the handoff](BACKEND_HANDOFF.md))
- `Account` carries `sortCode` (6 digits), `accountNumber` (8 digits), `iban`,
  `bic`, `currency`, and `balance { current, available }`.
- **`Account.currency` is typed as the literal `"GBP"`** ([lib/bank/types.ts](lib/bank/types.ts#L129)) —
  not a union, not a string.
- Accounts have `status: active | restricted | frozen | closed`, an optional
  `overdraft`, and `holders[]`.
- Reference data is UK-shaped: IBAN `GB82MRLW04041231926408`, sort code `040412`,
  BIC `MRLWGB2L`.

**Send money** — one screen, [app/(bank)/banking/send/page.tsx](<app/(bank)/banking/send/page.tsx>)

- The payer types **name on the account, sort code, and account number**. The
  bank is _derived_ from the sort code by a client-side lookup table
  ([lib/bank/banks.ts](lib/bank/banks.ts)), never typed.
- **Confirmation of Payee** — the UK scheme — runs while the customer types, and
  renders four outcomes with four distinct treatments: `match` (green),
  `close_match` (amber, offers the suggested name), `no_match` (red, requires a
  tick to proceed), `unavailable` (grey, does not block).
- Payments can be scheduled ("Now" or "On a date", tomorrow onwards).
- The screen sends details **inline**; there is **no payee CRUD**. The server
  find-or-creates a payee. `GET /v1/payees` only fills the "send again" strip.
- Held payments exist: a first payment ≥ €1,000-ish to a new payee, or any
  payment ≥ €10,000, is `held` with a `reviewBy` date and an optional
  `customerAction`.
- A payment marked `purpose: safe_account` is **refused** with
  `422 blocked_scam_risk`.
- **No spending limits.** There is no cap per payment, per day or on a card —
  nothing in the app says "you can only spend X", so nothing in the contract
  refuses on those grounds. The only thresholds left are the internal ones above:
  the two that decide a review, and the €25.00 low-value exemption from the code.

**Strong Customer Authentication** — [components/app/authorise.tsx](components/app/authorise.tsx)

- An action needing a code answers **`202`** with a `challenge` instead of
  completing. The dialog opens over the current screen.
- Codes are **6 digits**, masked `destination` (`•••• 4821`), an `expiresAt`,
  a resend, and a **dynamic-linking `purpose`** sentence naming what is being
  approved. Three wrong attempts ends the action.
- The promise resolves with the result, or `null` if the customer dismissed it.
  Callers do not branch on whether a dialog appeared.
- `/v1/transfers` (money between your _own_ accounts and pots) deliberately
  needs **no code**.

**Deposit (called "Add money")** — [app/(bank)/banking/add-money/page.tsx](<app/(bank)/banking/add-money/page.tsx>)

- The customer's **own receiving details** are shown on the page with a copy
  button: name on the account, sort code, account number. IBAN and BIC are one
  tap away on a second screen.
- **Cheque deposit** with front and back photographs, `submitted | cleared | returned`.
- **Move money in** from the customer's own accounts and pots.
- **Not offered, deliberately**, per [§4.7 of the handoff](BACKEND_HANDOFF.md):
  paying in cash, and a **card top-up** ("a deposit route, not a transfer").

**Withdraw** — [app/(bank)/banking/withdraw/page.tsx](<app/(bank)/banking/withdraw/page.tsx>)

- Shows the **physical card and reveals the PIN behind a code**. It does **not**
  initiate a cash withdrawal — the handoff is explicit that the money leaves at
  the machine, so the app shows the card, where it works, and the PIN, and
  nothing else. There is no daily ATM limit on it: the product has none.
- A second panel moves money to the customer's own account or pot.

**Notifications and preferences**

- In-app notifications only, with `kind: payment_in | payment_out | payment_held
| payment_released | payment_returned | card | security | savings | statement
| cheque`.
- Notification preferences are a **6 kinds × 3 channels (email / app / SMS)
  grid** ([app/(bank)/banking/settings/preferences/page.tsx](<app/(bank)/banking/settings/preferences/page.tsx#L152-L165>)).
- There is an explicit "things we will always tell you" panel naming new payee,
  new device, password change and phone change as non-negotiable.

**A hard rule already in the product and worth preserving**

- _"We will never send you a link asking you to sign in, and never a text asking
  for a code."_ ([preferences page](<app/(bank)/banking/settings/preferences/page.tsx#L136-L140>))
- _"Nobody needs your PIN, or a code from us, to send you money."_ (Add money)
- The client never falls back to invented data: a failed request is an error
  state ([lib/bank/client.ts](lib/bank/client.ts#L9-L24)). An app with no
  service configured says so instead of answering from a mock.

## A.3 The gap: the repository is UK-shaped from end to end

This is the single most important finding for the brief. The three flows the
brief describes are **Portugal-shaped**, and almost none of the concepts they
depend on exist in this repository.

| Concept the brief needs                  | What the repository has                                                                                                    | Supported?                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| EUR (€)                                  | `Account.currency` is the literal `"GBP"`; `NEXT_PUBLIC_CURRENCY` defaults to `"GBP"`; copy says £ throughout              | **No**                     |
| IBAN as the transfer identifier          | IBAN exists but is `GB…`; the Send screen does **not** use IBAN at all                                                     | **No**                     |
| No sort code / no 8-digit account number | Sort code (6) and account number (8) are the _primary_ identifiers on Send                                                 | **No**                     |
| Verification of Payee (EU)               | Confirmation of Payee (UK) is implemented, with different outcomes and different legal behaviour                           | **No**                     |
| SEPA Credit Transfer                     | "Faster Payments" is the scheme throughout                                                                                 | **No**                     |
| SEPA Instant / instant arrival           | Copy promises "usually reaches them in seconds" — a UK Faster Payments claim                                               | **No**                     |
| SCT Inst 10-second finality              | Not modelled; the mock settles on a timer                                                                                  | **No**                     |
| Deposit guarantee                        | FSCS, and **inconsistently**: £120,000 in some places, £85,000 in others                                                   | **No — and wrong**         |
| Bank code / Portuguese bank names        | A table of UK sort codes → UK banks ([lib/bank/banks.ts](lib/bank/banks.ts))                                               | **No**                     |
| Cheque deposit                           | Modelled, with UK cheque semantics                                                                                         | **Unclear for PT**         |
| Direct Debit                             | UK Bacs Direct Debit                                                                                                       | Out of scope, but noted    |
| Internal transfer by **username**        | **There is no username concept anywhere in the product.** `Customer` has `email` and `phone`; no handle, no tag, no alias. | **No**                     |
| Phone-number transfer (MB WAY / SPIN)    | Nothing                                                                                                                    | **No**                     |
| Card top-up (deposit by card)            | Explicitly **not built**, and the handoff says why                                                                         | **No**                     |
| Pay by Bank / Open Banking               | Nothing                                                                                                                    | **No**                     |
| Contact form                             | A static help page with FAQ and phone numbers. No form, no submission, no backend.                                         | **No**                     |
| Transactional email                      | **Nothing sends email at all.** No transport, no templates, no bounce handling.                                            | **No**                     |
| Multi-language                           | Entirely absent: `lang="en-GB"`, `locale: "en_GB"`, `Europe/London`, `en-GB` formatters                                    | **No**                     |
| No bank phone number                     | A phone number appears in **at least ten places**                                                                          | **No — actively violated** |

The FSCS inconsistency is worth stating on its own because it is the kind of
thing that ends up in front of a customer: `£120,000` appears in the footer, the
landing page FAQ and the savings page; `£85,000` appears in
[banking/settings](<app/(bank)/banking/settings/page.tsx#L104>) and
[savings/open](<app/(bank)/banking/savings/open/[slug]/page.tsx#L324>).
**Both are UK figures and both are wrong for Portugal**, where the harmonised EU
level applies (**Unverified — must be confirmed** as €100,000 under the Deposit
Guarantee Schemes Directive, and applied by the Portuguese deposit guarantee
fund; see [§H](#h-sources-and-research-status)).

## A.4 What does not exist at all

Beyond the table above, three of the brief's requirements have **no
representation in the codebase whatsoever**:

1. **A contact page or form.** [app/(site)/help/page.tsx](<app/(site)/help/page.tsx>)
   is a static FAQ. It directs people to the phone. There is no form, no case
   reference, no routing, no acknowledgement.
2. **Any email capability.** The preferences grid can _store_ an email
   preference, but nothing in the product ever sends an email. There is no mail
   transport, no template, no outbox, no idempotency key for mail, and no
   bounce handling. This is not a small gap — the brief's email alert catalogue
   ([§J](#j-email-alert-catalogue)) is entirely greenfield.
3. **Any localisation layer.** Not a single user-facing string is externalised,
   and the number/date/time formatters are pinned to `en-GB` and
   `Europe/London` ([lib/bank/format.ts](lib/bank/format.ts#L19-L48)).

## A.5 Unverified assumptions

Do not build on any of these until they are confirmed:

- That the service behind `NEXT_PUBLIC_API_URL` exists, is contracted, and holds
  real customer funds.
- That Caixa de Crédito has, or is applying for, any licence or authorisation.
- That the product will hold a **receiving IBAN** in its own name, which is what
  makes Flow B's bank-transfer journey possible at all.
- That it can **send** external payouts (Flow C) — the ability to receive does
  not imply the ability to pay out.
- That any of MB WAY, SPIN, card funding or Open Banking is contracted.
- That the currency decision has been taken. The backend's own specification is
  described in the handoff as EUR; the front end is GBP.

---

# B. Send flow

## B.0 Which methods may be offered

The brief permits three methods and forbids displaying unsupported ones as
active. On the evidence in [§A](#a3-the-gap-the-repository-is-uk-shaped-from-end-to-end),
the honest position today is:

| Method                               | State                                                                       | May be shown?                                 |
| ------------------------------------ | --------------------------------------------------------------------------- | --------------------------------------------- |
| To another Caixa de Crédito customer | Partially — the _concept_ exists (book transfer), the _identifier_ does not | **Only once the identifier is decided**       |
| To an external bank account by IBAN  | Conceptually yes; nothing Portuguese-shaped is built                        | **Only after the SEPA pieces are contracted** |
| By phone number (MB WAY / SPIN)      | No evidence of any integration                                              | **No. Unresolved.**                           |

**Proposed:** ship B.2 (external IBAN) and B.1 (internal) as the first two
methods, and treat B.3 as a separate, later piece of work gated on a signed
provider agreement. Do not show a greyed-out MB WAY option in the meantime — an
option that can never be enabled is worse than an absent one.

## B.1 Internal transfer — between Caixa de Crédito customers

> **The blocking finding.** The brief proposes username as the primary internal
> identifier. **A username does not exist in this product.** `Customer` is
> `id, firstName, lastName, preferredName?, email, emailVerified, phone,
dateOfBirth, address, customerSince, kycStatus, security`. There is no handle,
> no `@tag`, no alias, and no uniqueness constraint on anything human-typeable.
> Adding one is a product decision with a support cost attached: usernames are
> squatted, changed, and impersonated, and a username that resolves to the wrong
> person is a payment to a stranger.
>
> **DECISION required.** Options, with a recommendation:
>
> | Option              | Identifier                                                                                | Pros                                                                                                | Cons                                                                                                                               |     |
> | ------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --- |
> | **A (recommended)** | Internal **IBAN** of the recipient's account, resolved server-side to an internal account | No new identifier; identical to the external flow, so one less screen; cannot be guessed or spoofed | Slightly clunky to type; but the payer can save it or receive it                                                                   |     |
> | **B**               | **Phone number**                                                                          | Familiar from MB WAY; most Portuguese customers already know the recipient's number                 | Requires a verified-phone directory; the number must be _uniquely_ bound to one account; changes of number break it; needs consent |     |
> | **C**               | **Username / tag**                                                                        | Most human-friendly; good for repeat sending                                                        | Does not exist; needs unique allocation, a rename policy, a reservation list, and impersonation defences                           |     |
>
> A phone-number identifier (**Option B**) is genuinely attractive in Portugal
> because the population is conditioned by MB WAY — but it is only safe if the
> number is verified once, bound to exactly one receiving account, and never
> shown as proof of identity. That is a real piece of work, not a form field.
> **Unverified:** whether the planned provider can resolve a phone number to an
> internal account at all.

### The journey

Assuming an identifier is chosen, the internal transfer runs as follows.

1. **Identify the recipient.** The customer enters the identifier. Where the
   identifier is an IBAN, validate structure in the client and defer to the
   server. Where it is a phone number or username, do **not** attempt client-side
   validation beyond format.
2. **Resolve to exactly one account, on the server.** The server resolves the
   identifier to one immutable internal account ID. The client never sends the
   recipient's internal account ID as proof of anything, and never resolves the
   identifier itself.
   _Today's equivalent:_ the client posts `payeeId` or inline details and the
   server is authoritative — same principle, applied to the new identifier.
3. **Show enough identity to confirm, and no more.** Display name plus one
   distinguishing element. **Proposed:** the recipient's _display name_ (the
   `preferredName`/name they set for receiving), never their legal name, address,
   balance, or any other customer's data. If the product has a "payee nickname"
   concept, it belongs to the _payer_, not the payee.
4. **Handle every negative outcome distinctly.** The server must answer, and the
   UI must say something different for each of:
   - identifier not registered;
   - identifier registered but the recipient's account is **closed, frozen or
     restricted** (money in may still work, money out may not);
   - identifier **ambiguous** (must not be possible by design; if it can happen,
     refuse rather than guess);
   - recipient is **the payer themselves** — refuse with a clear message, and
     point at the move-between-own-accounts flow instead;
   - identifier is a **business** account where the flow assumes a person.
     No outcome may be reported as "not found" when the truth is "exists but
     cannot receive" — that is how support tickets are born, and worse, it can leak
     whether a number belongs to a customer.
5. **Amount in euro**, plus an optional reference/description.
6. **Validate on the server**: amount positive and within the product's real
   limits; sufficient **available** funds (not "current"); source account
   eligible; recipient eligible; risk checks.
7. **Review screen**: recipient, amount, currency, any fee, **total debit**,
   reference, source account, and when it will arrive.
8. **Confirm and authenticate** — see [§B.5](#b5-authentication-and-duplicate-safety).
9. **Submit once**, duplicate-safe.
10. **Wait for authoritative status.** An internal transfer that the ledger has
    not booked is not complete.
11. **Show the true status and a receipt.**
12. **Update balances and history from trusted ledger data only.** Never decrement
    a displayed balance because a button was pressed.

**At submission the transfer is bound to the immutable internal recipient
account ID.** A display name or a client-supplied identifier is never proof of
identity.

### Why internal transfers need their own words

An internal transfer is not a payment. It is a book transfer inside one ledger:
it cannot be recalled by a bank the way a SEPA payment can, it has no scheme
reference, and it cannot "fail at the far end" in the way an external payment
can. The UI should say so — _"This moves money inside Caixa de Crédito. It
arrives immediately and cannot be recalled."_ — because a customer who thinks
they have sent a SEPA payment will expect SEPA's rules.

**Unverified:** whether an internal transfer needs SCA. It is money leaving the
customer's control in the sense that matters (it reaches a third party), so it
should need it. The existing product exempts only moves between the customer's
_own_ accounts. **Proposed:** internal transfers to another person require SCA;
moves between the customer's own accounts and pots do not. That matches the
existing behaviour and, we believe, the regulatory position — but the SCA
treatment of a transfer to a third party inside the same institution is a
**compliance question, not a design one**.

## B.2 External transfer by IBAN (SEPA)

### Reaching the payment rails

**Confirm what is contracted.** These are different things and the difference is
what the customer is told:

| Rail                                        | What it is                                                                       | What it is not                                  |
| ------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------- |
| **SEPA Credit Transfer (SCT)**              | The standard euro credit transfer. Credited by the end of the next business day. | Not instant.                                    |
| **SEPA Instant Credit Transfer (SCT Inst)** | Euro credit transfer with a maximum execution time of **10 seconds**, 24/7/365.  | Not guaranteed for every destination or amount. |
| **Internal book transfer**                  | Within Caixa de Crédito.                                                         | Not a SEPA payment at all.                      |

**Never promise instant arrival unless the specific transaction is on a rail that
guarantees it, to a destination that is reachable, at an amount the rail
permits.** "Usually instant, except when it isn't" is the sentence that produces
complaints, because the customer hears only the first half. **Proposed wording
rule:** state the _worst case the product can stand behind_ ("by the end of the
next business day"), and let speed be a pleasant surprise rather than a promise.

### The journey

1. **Select a saved recipient or enter a new one.**
2. **For a new recipient, collect the account-holder name and the IBAN**, plus
   only fields the provider genuinely requires. Do **not** ask for a BIC inside
   the EU — the IBAN-only rule removed it. Do **not** ask for a Portuguese "NIB"
   as a separate field: the NIB is the BBAN inside the IBAN, and asking for both
   invites a mismatch.
3. **Validate IBAN structure in the client** (country code, length per country,
   ISO 7064 mod-97 check digits). Treat this as _convenience only_. The
   authoritative check is the server's and the provider's, and the client must
   never convert a structurally valid IBAN into "this account exists".
4. **Run Verification of Payee**, where the provider supports it. See
   [§B.2.1](#b21-verification-of-payee).
5. **Handle every VoP outcome** per the rules in that section. A close match,
   a mismatch, an unavailable check and a technical error are four different
   things and must never be collapsed into "verified".
6. **Collect the amount** in euro and an optional reference/description.
   **Reference length and character set are scheme constraints** — the existing
   product caps at 18 characters, which is a UK Faster Payments limit and almost
   certainly wrong for SEPA. **Unverified:** the correct SEPA reference rules.
7. **Validate funds, limits, fees, restrictions and risk requirements** on the
   server.
8. **Review**: recipient name, **masked** IBAN, amount, fee, total debit,
   reference, and **realistic** timing language.
9. **Confirm and authenticate.**
10. **Initiate through the contracted provider**, with an idempotency key.
11. **Track authoritative status.**
12. **Show completed / pending / failed / other, accurately mapped** — see
    [§F](#f-status-and-error-matrix).
13. **Receipt and transaction details.**

### B.2.1 Verification of Payee

> **Status: Unverified.** The rules below are stated from general knowledge of
> the EU framework. They must be confirmed against current official sources
> before implementation — see [§H](#h-sources-and-research-status). The
> _shape_ of this section is right even if a specific date is not.

The EU framework requires payment service providers to offer a name-checking
service for euro credit transfers, so that a payer learns the name held by the
payee's provider before the money moves. It is a **different scheme** from the
UK's Confirmation of Payee, which this repository implements, and the differences
matter:

|                                         | UK Confirmation of Payee (in this repo)                       | EU Verification of Payee                                                  |
| --------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Outcomes                                | match / close match / no match / unavailable                  | Believed to be: match / close match / no match / **result not available** |
| On a **close match**                    | Show the suggested name, let the payer take it or keep theirs | Payer must be informed; the verified name should be available to them     |
| On a **no match**                       | Payer may proceed after ticking a box                         | Payer decides; if they proceed they must have been clearly warned         |
| Does it apply to payments **received**? | No                                                            | Believed to also require the _receiving_ PSP to respond to VoP requests   |
| Cross-border                            | UK-domestic                                                   | Applies to SEPA credit transfers                                          |

**Non-negotiable design rules, whichever scheme applies:**

- A **close match is not a match.** It is amber, it says the name differs, and
  it never renders as a green tick.
- A **no-match must not be silently payable.** The existing product's tick-box
  ("I have checked these details with {name} myself, and I still want to send")
  is a good pattern — it is a record of an informed decision, not a dismissible
  warning.
- **An unavailable check must not block a payment.** The provider being down is
  our problem, not the customer's. But the screen must say plainly that nobody
  confirmed who holds the account.
- **A technical error is not a result.** Never map an error to "match".
- **Never expose more of the payee's data than the check returns.** The
  suggested name is what the payee's bank chose to return, nothing more.
- The **outcome the payer saw must survive into the record.** The existing
  product already does this (`copOutcome` is posted with the payment) and the
  same must happen with the VoP outcome.

> **Compliance flag.** The exact obligations on a **no match** — whether the
> payer may proceed at all, and what has to be recorded — are a regulatory
> question. **Review required. Do not implement from this document alone.**

## B.3 Phone-number transfer (MB WAY / SPIN)

**Status: unresolved. Not supported. Do not build.**

The brief is explicit: specify this only if the product genuinely supports
MB WAY, SPIN, or another authorised route. There is no evidence in the
repository, and no provider agreement we can see, for either. MB WAY is operated
by SIBS and, as far as can be established without the source check in
[§H](#h-sources-and-research-status), is available to participating
institutions rather than to any app that would like it. **SPIN's actual current
status is not something this document can assert.**

If a real route is contracted, the journey is:

1. The identifier is the **phone number**, and it belongs to a **specific
   service** — the screen must name which one, because "send to this number" is
   ambiguous the moment there is more than one rail behind it.
2. The number is **resolved through the provider**, not locally.
3. The provider returns the recipient's name; show it for confirmation.
4. **Eligibility and consent** are the provider's to determine, and the customer
   must be told when a number is not enrolled.
5. **No silent fallback.** If the number is not reachable on that service, the
   flow stops and _offers_ another method. It never quietly becomes a SEPA
   payment or an internal transfer — the customer has authorised one thing and
   must not get another.
6. Unregistered, unenrolled, wrong-country and unsupported-number cases each get
   their own message.

**Unverified:** everything in this section.

## B.4 Saved recipients and receipts

**Proposed**, since the existing product deliberately has no payee CRUD and the
brief asks for saved recipients:

- Allow adding, selecting, reviewing and removing beneficiaries. **Saving a
  beneficiary must never initiate a payment** — it is a contact, not an
  instruction.
- **Mask IBANs in every list.** The existing `maskAccountNumber` helper
  (`••••4821`) is the right pattern; a full IBAN should be visible only on the
  detail of the recipient the customer deliberately opened.
- Show a **verification status only when it is backed by a real, recent result.**
  A stored VoP outcome is a historical fact, not a live guarantee, and the screen
  must not imply the account has been re-checked since.
- **Deleting a saved recipient does not cancel a submitted payment.** Say so.
- The "send again" strip in the existing product is a good, low-cost pattern and
  should be kept.

**Receipt contents** (also required by [§F](#f-status-and-error-matrix)):
transaction reference, date/time, recipient, amount, currency, fees where
applicable, the customer's reference, and the **confirmed** status. Provider
references only when the provider gives one. A receipt must never show a status
the trusted system has not confirmed.

---

# C. Deposit flow

## C.0 Which methods may be offered

| Method                                            | State                                                                                                                     | May be shown?                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Incoming bank transfer to the customer's own IBAN | The _screen_ exists (UK-shaped); the _receiving IBAN_ is unverified                                                       | **Only once a real receiving IBAN is provisioned** |
| Debit card top-up                                 | Explicitly not built; the handoff explains it is "a deposit route, not a transfer", with its own SCA and chargeback rules | **No**                                             |
| Pay by Bank / Open Banking                        | Nothing                                                                                                                   | **No**                                             |
| Cheque                                            | Modelled with UK semantics; Portuguese relevance unverified                                                               | **Unclear**                                        |

## C.1 Bank transfer into the customer's account

The existing "Add money" screen already implements the shape of this correctly
and should be adapted rather than replaced. Its best decisions are worth keeping:

- The details are **on the page**, not behind a card, "because the moment they
  are wanted is the moment somebody is on the phone asking for them".
- The copy tells the customer what to do: _"Give these to whoever is sending you
  money."_
- It warns: _"Nobody needs your PIN, or a code from us, to send you money."_
- **Viewing or copying the details creates nothing.** There is no "confirm
  deposit" button, because a deposit is not something the customer does here.

**What must change for Portugal:**

1. **The IBAN becomes the primary detail, not the secondary one.** On the
   existing screen IBAN and BIC are one tap away; for a Portuguese customer the
   IBAN is the identifier anyone will ask for. Proposed order: **beneficiary
   name, IBAN, then any provider reference/instructions.** There is no sort code
   and no separate account number to show.
2. **Never fabricate a receiving IBAN.** If the product has not been provisioned
   with one, the capability is **unresolved** and the screen must say so, not
   render a blank or, worse, an example. The brief is explicit and it is right.
3. **Copy actions** for each detail individually, and a copy-all. The existing
   `CopyButton` pattern is reusable, but the _string it copies_ must change: it
   currently builds `"Sort code …\nAccount number …"`.
4. **Explain the customer's own part**: they must initiate the transfer from
   their other bank, or ask someone else to. The existing copy does this well.

**Detecting and crediting the money:**

5. Detect incoming funds **through a trusted provider event, a statement feed or
   a backend process** — never by polling the front end and guessing.
6. **Reconcile** the incoming payment against real provider/account/reference
   rules. A reference is a matching aid, not a guarantee: a sender can omit it or
   mistype it, and a payment without a reference is still the customer's money.
7. **Credit the ledger and available balance** only under confirmed funding and
   availability rules. Distinguish the moment the money is **seen** from the
   moment it is **available**.
8. Add it to history and notify — see [§J](#j-email-alert-catalogue).
9. Handle: delayed funds, missing/wrong reference, unknown sender, **duplicate
   provider events** (idempotently), returns, and reconciliation mismatches.

## C.2 Debit card deposit

**Not supported.** The handoff is explicit that a card top-up was deliberately
not built because it is a deposit route with its own SCA and chargeback rules.
Including it requires a provider that supports card acquiring.

If it is ever contracted, the journey is as the brief describes: choose card,
enter amount, select/add a card **through a compliant provider UI** (the card
data must never touch Caixa de Crédito's own forms), validate, show the charge
and the expected credit, complete cardholder authentication, track the provider's
authoritative status, and credit only under confirmed authorisation and
settlement.

**Two hard rules:**

- **Never store raw card security codes.** No CVV, ever, anywhere.
- **Never claim instant or free funding** unless the provider's own terms say so.

Handle declines, cancellation, failed authentication, duplicates, chargebacks,
refunds, reversals and delayed updates, each with its own message.

## C.3 Pay by Bank / Open Banking

**Not supported.** Requires the provider plus the permissions/arrangements.

The critical design rule if it is built: **a successful redirect is not proof
that funds arrived.** The customer returning to the app from their bank proves
only that they left their bank. The deposit is credited on the provider's
confirmed status, never on the redirect. Handle rejection, cancellation, expired
authorisation, provider error, duplicate callbacks and genuinely uncertain
status without ever guessing.

## C.4 Cheque

**Unclear for Portugal — Unverified.** The repository models cheque deposit with
UK semantics (front and back photographs, `submitted | cleared | returned`,
a `clearsBy` date). Whether cheques remain a meaningful retail instrument in
Portugal in 2026 is exactly the kind of thing that should not be guessed. **Do
not carry this screen over without a Portuguese answer.** See
[§H](#h-sources-and-research-status).

## C.5 Deposit history and help

Show method, amount, currency, date/time, status and reference where available.
Support routes for a missing deposit, an unexpected amount, a failed attempt and
a returned payment go through the contact form ([§I](#i-contact-page-specification)),
plus in-app help linked to the specific transaction — never a phone number.

---

# D. Withdraw flow

## D.0 The redefinition, and why it matters

> **This is a product decision hiding inside a naming collision.**
>
> In the brief, **Withdraw** means _paying funds out of the app account to an
> eligible external bank account._
>
> In the repository, **Withdraw** means _cash from an ATM_ — and the screen
> deliberately does **not** initiate anything; it shows the card and reveals the
> PIN, because "the money leaves at the machine".
>
> These are two different features with one name, and a customer who taps
> "Withdraw" expecting cash and gets a SEPA payout form (or the reverse) has been
> badly served. **DECISION required — see [§G.6](#g6-the-withdraw-naming-collision).**
>
> **Proposed:** keep the payout to an external account as **Withdraw** (it is the
> natural opposite of **Deposit**), and rename the ATM screen to something
> explicit — **"Cash and PIN"**, or fold it into the Cards screen where the card
> already lives. The ATM screen is genuinely about a card, and the card is
> already a screen.

## D.1 Destination

1. **Show the source account and the available balance** before anything else.
2. Let the customer **select a saved destination or add a new one** — only if
   payouts are actually supported. If they are not, say so; do not draw a form
   that cannot submit.
3. **For a new destination**, collect the account-holder name and the IBAN plus
   only provider-required fields. Nothing else. No BIC inside the EU.
4. **Validate the details**, and run **Verification of Payee / destination
   verification** where the provider supports it. A payout destination deserves
   at least the scrutiny a send does — arguably more, because it is where a
   scammer wants money to end up.
5. **Consider stronger authentication or risk review for a new destination**,
   per approved policy. The existing product treats a **new payee** as a
   security-relevant event and says so in the preferences screen; a new
   destination should be the same.
6. **Saving a destination must not initiate a withdrawal.**

## D.2 Amount and review

1. **Amount in euro.**
2. Validate: positive, within **available** funds, within the product's real
   limits.
3. Show: any fee, the **total deducted**, the expected amount received _if it is
   reliably known_ (if a correspondent bank can deduct, do not promise a figure
   you cannot stand behind), and realistic timing.
4. **Prevent the use of held, pending, restricted or unavailable funds** unless
   the account's own rules permit it. Note the distinction the existing product
   already models: `balance.current` versus `balance.available`.
5. Show destination name, **masked** IBAN, amount, fees, total debit and
   reference where relevant.
6. **Confirm and authenticate.**

## D.3 Submission and status

1. **Submit a duplicate-safe request** (idempotency key — the existing pattern).
2. **Recheck on the server**: ownership, account status, funds, limits,
   destination eligibility, risk controls. Everything the client checked is
   rechecked, because the client is not trusted.
3. **Reserve/debit funds according to the actual ledger model** — never by
   changing a displayed balance.
4. **Submit the payout through the contracted provider.**
5. **Track authoritative status.**
6. **Show pending until completion is confirmed.** The single most important
   sentence in this document: _a timeout is not a failure._
7. If **definitively failed**, reconcile and release the reserved funds per
   accounting rules.
8. If status is **uncertain**, reconcile **before** allowing a retry that could
   withdraw twice.
9. Show a receipt and the transaction details.
10. Handle returned payouts, rejected destinations, provider downtime, review,
    restrictions and delays.

## D.4 Recovery

Cash pickup, card payout and ATM withdrawal are **not** offered without actual
support. Equally, a payout that has been returned must not be silently deleted
from history — it stays, linked to the original, with the return shown as its own
event ([§F](#f-status-and-error-matrix)).

---

# E. Field-by-field list

For every field: purpose, required/optional, where the value comes from,
validation, sensitivity, invalid behaviour, and **what must be rechecked at
submission**. "Recheck" means _on the server, at the moment of submission_ — a
client-side green tick is never sufficient.

## E.1 Send — internal transfer

| Field                | Purpose            | Req. | Source                     | Validation                                                         | Sensitivity  | Invalid behaviour                                                                    | Recheck at submit                                      |
| -------------------- | ------------------ | ---- | -------------------------- | ------------------------------------------------------------------ | ------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Recipient identifier | Who is paid        | Yes  | Typed / contact picker     | Format only, client-side; **authoritative resolution server-side** | Medium — PII | Inline message naming the exact problem (not found / cannot receive / self / closed) | Resolve to one internal account id; re-run eligibility |
| Recipient name       | Confirmation       | —    | **Returned by the server** | Not user-editable                                                  | PII          | If it changes between review and submit, **stop**                                    | Re-confirm server-returned name matches the one shown  |
| Source account       | Where money leaves | Yes  | Account list               | Must be `active`                                                   | —            | Disable, with reason                                                                 | Re-check status and ownership                          |
| Amount               | How much           | Yes  | Typed                      | Positive, within limits, ≤ available                               | —            | Inline, using `fields.amount`                                                        | Re-check funds, limits, restrictions                   |
| Reference            | Payee's statement  | No   | Typed                      | Charset/length per real rules (**not** the UK 18-char rule)        | Low          | Inline                                                                               | Re-validate charset                                    |
| When                 | Now / on a date    | Yes  | Segmented                  | Date ≥ tomorrow, in **Europe/Lisbon**                              | —            | Inline                                                                               | Re-validate the scheduled date                         |

**The timezone is not cosmetic.** The existing product's "today" is the _London_
day ([lib/bank/format.ts](lib/bank/format.ts#L48)). For a Portuguese product it
must be **Europe/Lisbon**, and the whole formatter set moves with it.

## E.2 Send — external IBAN

| Field               | Purpose                        | Req.        | Source                   | Validation                                                                          | Sensitivity                           | Invalid behaviour                                                         | Recheck at submit                                                |
| ------------------- | ------------------------------ | ----------- | ------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Account-holder name | Who is paid, and the VoP input | Yes         | Typed                    | ≥ 2 characters; more per provider                                                   | PII                                   | Inline under the field                                                    | Re-run VoP if the name changed since the check                   |
| IBAN                | Where it goes                  | Yes         | Typed / scanner / picker | Client: country + length + mod-97 (convenience). **Server/provider: authoritative** | **High — mask in lists and receipts** | Inline under the field; never "account not found" from a structural check | Full re-validation + eligibility + VoP re-run if details changed |
| Destination country | Whether the rail can reach it  | Derived     | From the IBAN            | Must be a reachable SEPA country                                                    | —                                     | Explain _why_ it cannot be sent if not                                    | Re-check                                                         |
| Amount              | How much                       | Yes         | Typed                    | Positive, limits, ≤ available, ≤ rail maximum                                       | —                                     | Inline                                                                    | Re-check everything                                              |
| Fee                 | What it costs                  | Derived     | Server quote             | —                                                                                   | —                                     | **If the quote can expire, show the expiry and re-quote at submit**       | Re-quote; if the fee changed, ask again                          |
| Reference           | Statement line                 | No          | Typed                    | Per real SEPA rules                                                                 | Low                                   | Inline                                                                    | Re-validate                                                      |
| VoP acknowledgement | Record of an informed decision | Conditional | Checkbox                 | Required only on a no-match (per policy)                                            | —                                     | Message explaining what is required                                       | **Record the outcome the payer actually saw**                    |

## E.3 Verification-of-Payee result (a display, not a field)

| Display                         | Requires                                                                        | Must never                                                      |
| ------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Match                           | Green, positive, "the name matches"                                             | Imply the account is safe, or that the person is who they claim |
| Close match                     | Amber; show the name the scheme returned; offer it or keep yours                | Render as a match; auto-swap the typed name without asking      |
| No match                        | Red; explain that paying sends money to a stranger; require the acknowledgement | Be dismissible without a recorded decision                      |
| Not available / technical error | Grey; say plainly nobody confirmed the name; **do not block**                   | Be shown as a match, or as a warning about the payee            |

## E.4 Deposit — receiving details (a display, not a field)

| Detail                   | Source                  | Notes                                                                                                                 |
| ------------------------ | ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Beneficiary name         | Provider, authoritative | The name as the receiving bank holds it — not `preferredName`                                                         |
| IBAN                     | Provider, authoritative | **Primary detail.** Masked in any _list_; full on this screen, because this screen exists to be copied                |
| Bank / provider name     | Provider                | Only if it is real; never guessed                                                                                     |
| Reference / instructions | Provider                | Only if the product genuinely requires one                                                                            |
| Copy actions             | —                       | Per field, plus copy-all. **The copied string must be rebuilt** — the existing one emits sort code and account number |

## E.5 Deposit — card (if ever supported)

| Field                     | Req. | Validation                   | Sensitivity                                      | Recheck                            |
| ------------------------- | ---- | ---------------------------- | ------------------------------------------------ | ---------------------------------- |
| Amount                    | Yes  | Positive, limits, currency   | —                                                | Yes                                |
| Card                      | Yes  | Through **provider** UI only | **PAN and CVV never touch our forms or storage** | Provider confirms                  |
| Cardholder authentication | Yes  | Provider's SCA               | —                                                | Authoritative status from provider |

## E.6 Deposit — Pay by Bank (if ever supported)

| Field            | Req. | Validation                | Recheck                                        |
| ---------------- | ---- | ------------------------- | ---------------------------------------------- |
| Amount           | Yes  | Positive, limits          | Yes                                            |
| Bank selection   | Yes  | Provider consent flow     | Consent verified                               |
| Redirect outcome | —    | **Not proof of anything** | **Provider status is the only credit trigger** |

## E.7 Withdraw — destination

| Field                           | Req.        | Source       | Validation                         | Sensitivity | Recheck at submit                      |
| ------------------------------- | ----------- | ------------ | ---------------------------------- | ----------- | -------------------------------------- |
| Source account                  | Yes         | Account list | `active`, owned                    | —           | Yes                                    |
| Destination (saved)             | Yes/no      | Saved list   | Still eligible                     | Masked IBAN | Yes — a saved destination can go stale |
| Name + IBAN (new)               | Yes         | Typed        | As [§E.2](#e2-send--external-iban) | **High**    | Yes + VoP                              |
| New-destination acknowledgement | Conditional | Policy       | —                                  | —           | Record it                              |

## E.8 Withdraw — amount and review

| Field        | Req.    | Validation                                 | Recheck at submit |
| ------------ | ------- | ------------------------------------------ | ----------------- |
| Amount       | Yes     | Positive, ≤ **available**, limits          | Yes               |
| Fee          | Derived | Server quote; show expiry if it can expire | Re-quote          |
| Reference    | No      | Per real rules                             | Yes               |
| Confirmation | Yes     | Explicit                                   | SCA               |

## E.9 Contact form

See [§I](#i-contact-page-specification) for the full specification.

## E.10 Language switcher

See [§K](#k-language-and-localisation-specification).

---

# F. Status and error matrix

## F.1 The status model

**Proposed** user-facing states, mapped from real provider/ledger statuses. The
existing product already has most of this vocabulary and it is sound; it needs
Portuguese rail names behind it, not new words.

| User-facing state             | Meaning                         | Funds                 | Retry?                                 | Check first?    | History                    | Notify           | Support?     |
| ----------------------------- | ------------------------------- | --------------------- | -------------------------------------- | --------------- | -------------------------- | ---------------- | ------------ |
| **Draft**                     | Not submitted                   | Unchanged             | n/a                                    | No              | Not shown                  | No               | No           |
| **Awaiting confirmation**     | Built, not confirmed            | Unchanged             | n/a                                    | No              | Not shown                  | No               | No           |
| **Awaiting authorisation**    | SCA challenge open              | Unchanged             | Yes (finish it)                        | No              | Not shown                  | No               | No           |
| **Pending / processing**      | Submitted, not final            | **Reserved**          | **No**                                 | **Yes**         | Shown as pending           | Yes              | If it stalls |
| **Completed**                 | Confirmed by the trusted system | Debited / credited    | No                                     | No              | Booked                     | Yes              | No           |
| **Failed**                    | Definitively did not happen     | Released              | Yes, if the money clearly did not move | Yes             | Shown as failed            | Yes              | Sometimes    |
| **Cancelled**                 | Stopped before execution        | Released              | Yes                                    | No              | Shown as cancelled         | Yes if scheduled | No           |
| **Returned / reversed**       | Money came back                 | Credited back         | No — investigate                       | Yes             | **Linked to the original** | Yes              | **Yes**      |
| **Under review / restricted** | Held by us                      | Reserved or unchanged | **No**                                 | **Yes**         | Shown with a date          | Yes              | Yes          |
| **Unknown outcome**           | We do not know                  | Unknown               | **No — never**                         | **Yes, always** | Shown as uncertain         | Yes              | Yes          |

**Three rules that override everything in that table:**

1. **Only report completion when the trusted system confirms it.**
2. **A timeout is not a failure.** Unknown outcome is its own state, and it
   forbids retry until it is resolved.
3. **A return never rewrites history.** The original stays; the return is a
   linked event. The existing product's `TransactionStatus` includes `reversed`
   and the handoff is clear that history must not be silently rewritten.

## F.2 Status mapping — the bridge

The repository's existing `PaymentStatus` is `requires_authorisation |
scheduled | processing | held | completed | cancelled | returned | failed`, and
`TransactionStatus` is `pending | booked | declined | reversed`. **Proposed:**
keep these internal shapes and add only what Portuguese rails genuinely need.
Every new value is a new icon, a new label, or a blank row, so each one is a
conversation — exactly as the handoff already says.

## F.3 Error matrix

Each row: what the customer sees, whether a retry is safe, whether status must be
checked first, what happens to the money, what history shows, and what support is
required. **"Support" always means the contact form ([§I](#i-contact-page-specification)) plus in-app help linked to the transaction. Never a phone number.**

| Situation                                  | Customer-facing message                                                                 | Retry safe?                       | Check status first?                                | Ledger                   | History       | Support                |
| ------------------------------------------ | --------------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------------------- | ------------------------ | ------------- | ---------------------- |
| Missing / malformed field                  | Field-level, specific                                                                   | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| Invalid IBAN                               | "That IBAN does not look right — check it against the account."                         | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| IBAN valid but unreachable                 | "We cannot send a euro payment to that country yet."                                    | No — different destination needed | No                                                 | Unchanged                | Not shown     | Optional               |
| Recipient not found (internal)             | "We could not find that account."                                                       | Yes, after checking               | No                                                 | Unchanged                | Not shown     | No                     |
| Identifier registered, cannot receive      | "That account cannot receive money at the moment."                                      | No                                | No                                                 | Unchanged                | Not shown     | Optional               |
| Paying yourself                            | "That is your own account — use Move money instead."                                    | n/a                               | No                                                 | Unchanged                | Not shown     | No                     |
| VoP: match                                 | "The name matches."                                                                     | n/a                               | No                                                 | Unchanged                | Not shown     | No                     |
| VoP: close match                           | "The name is close, but not exact." + the returned name                                 | Payer's choice, recorded          | No                                                 | Unchanged                | Not shown     | No                     |
| VoP: no match                              | "The name does not match." + acknowledgement required                                   | Payer's choice, recorded          | No                                                 | Unchanged                | Not shown     | No                     |
| VoP: unavailable / error                   | "We could not check this name." Explicitly **not** a warning about the payee            | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| Insufficient available funds               | "That is more than the {amount} available."                                             | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| Amount outside limits                      | "You can send up to {limit} in one payment."                                            | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| Unsupported currency/destination           | Named plainly                                                                           | No                                | No                                                 | Unchanged                | Not shown     | Optional               |
| Fee/quote expired                          | "That rate has expired. Here is the current one." + new quote                           | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| Authentication/session failure             | "Your session ended. Sign in again to finish this."                                     | Yes                               | **Yes** — a payment may have been submitted        | Unknown                  | Uncertain row | If it recurs           |
| Customer cancels the authorisation         | **Nothing.** Dismissal is normal.                                                       | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| Provider unavailable (pre-submit)          | "We cannot reach the payment service. Nothing has left your account."                   | Yes                               | No                                                 | Unchanged                | Not shown     | No                     |
| Rejected before submission                 | Reason, in words                                                                        | Conditional                       | No                                                 | Unchanged                | Not shown     | Sometimes              |
| **Timeout after submission**               | "We are checking whether this went through. **Do not send it again.**"                  | **No**                            | **Yes — always**                                   | Unknown                  | Uncertain row | **Yes**                |
| Duplicate click / refresh / restart        | Prevented by idempotency; if it slips through, show one payment                         | No                                | Yes                                                | Once                     | One row       | Yes                    |
| Payment remains pending                    | "Still on its way. It has been {duration}."                                             | No                                | Yes                                                | Reserved                 | Pending row   | Yes, after a threshold |
| Deposit has not arrived                    | "Nothing has reached your account yet." + what to check                                 | n/a                               | **Yes** — check for it before the customer worries | Unchanged                | Maybe no row  | **Yes**                |
| Withdrawal rejected or returned            | "It came back. We have put it back in your account / here is why."                      | No — investigate                  | Yes                                                | **Released / returned**  | Linked rows   | **Yes**                |
| Account frozen / restricted / under review | What the customer can still do, and what to do next                                     | No                                | Yes                                                | Unchanged                | Unchanged     | Yes                    |
| Mistaken payment reported                  | "Tell us and we will try to recall it — but a SEPA payment cannot always be recovered." | No                                | Yes                                                | Unchanged until recalled | Unchanged     | **Yes, priority**      |
| Suspected fraud reported                   | Routing to priority handling                                                            | No                                | Yes                                                | Unchanged                | Unchanged     | **Yes, priority**      |

**Two messages in that table are load-bearing and must exist verbatim in every
language:**

- _"Do not send it again."_ — after a timeout. Without it, customers double-pay.
- _"A SEPA payment cannot always be recovered."_ — because a mistaken transfer to
  a stranger genuinely may not be recoverable, and promising otherwise is a lie
  that costs a customer money.

---

# G. Open decisions

Each is labelled with a recommendation, and the recommendation is a proposal, not
a decision.

## G.1 Currency — the blocking decision

**DECISION.** The repository is GBP. `Account.currency` is literally typed
`"GBP"`; `NEXT_PUBLIC_CURRENCY` defaults to `"GBP"`; the handoff's own question 3
asks _"GBP or EUR?"_ and warns that a mismatch "is a bank telling a customer the
wrong number."
**Proposed:** EUR. **But the flip is not a variable.** Sort codes, the 8-digit
account number, "Faster Payments", Confirmation of Payee, and the deposit
protection paragraph are all UK-shaped and all over the UI. Changing the symbol
without changing those produces a bank that is wrong in a new way.

## G.2 Which payment rails are actually contracted

**DECISION.** SCT only, SCT Inst, or both? This determines whether the word
"instant" may appear anywhere. **Proposed:** publish the worst case the product
can stand behind; never promise a rail that is not contracted.

## G.3 The internal-transfer identifier

**DECISION.** See [§B.1](#b1-internal-transfer--between-caixa-de-crédito-customers).
**Proposed:** internal IBAN to begin with; phone number only when a verified
directory exists.

## G.4 The language list

**DECISION.** See [§K.1](#k1-languages).
**Proposed:** pt-PT as source and default, plus en, es, fr, de.

## G.5 Deposits: is there a receiving IBAN?

**DECISION.** Without one, all of [§C.1](#c1-bank-transfer-into-the-customers-account)
is unresolved. **Unverified** whether one has been provisioned.

## G.6 The "Withdraw" naming collision

**DECISION.** See [§D.0](#d0-the-redefinition-and-why-it-matters).
**Proposed:** Withdraw = payout to an external account; the ATM screen becomes
"Cash and PIN" or moves into Cards.

## G.7 Fees, limits and timing

**DECISION.** None may be invented. Every figure must come from the provider
agreement. The mock carries none: the per-payment, per-day and cheque caps that
were in it were placeholders and have been **removed**, because a limit the
product does not have is worse than no limit — it refuses a payment the bank
would have made. What is left is not a cap: the two thresholds that decide when a
payment is held for a check, the low-value exemption from the code, and the
18-character reference, which is a SEPA field width rather than a rail maximum.

## G.8 Cheques

**DECISION.** Keep, adapt, or drop. **Unverified** for Portugal.

## G.9 Contact-form retention and access

**DECISION.** How long are submitted messages kept? Who can read them? Under what
lawful basis? See [§I.7](#i7-retention-and-access). Not answerable here.

## G.10 Legally required business information

**DECISION — compliance review.** The brief removes all addresses and phone
numbers. Whether Portuguese or EU law _requires_ a company's registered name,
registration number, registered office, or regulator to appear on a financial
product's pages, receipts or emails is a legal question.
**Flagged, not answered.** This must not be decided silently in design.

## G.11 Whether SCA is required for internal transfers

**DECISION — compliance.** See [§B.1](#b1-internal-transfer--between-caixa-de-crédito-customers).

## G.12 VoP obligations on a no-match

**DECISION — compliance.** See [§B.2.1](#b21-verification-of-payee).

## G.13 Deposit guarantee wording

**DECISION — compliance.** The correct figure and fund for Portugal, stated once
and consistently. The repository currently says two different UK figures.

---

# H. Sources and research status

> ## Research status: INCOMPLETE — read this before relying on anything below.
>
> **Document date:** 11 October 2026.
>
> **What happened.** This document was written in a session where every network
> tool — web search and page fetch — was unavailable. The inspection of the
> repository is first-hand and reliable. **The Portuguese and EU regulatory
> context in this document is not.** It is stated from general knowledge, flagged
> inline with **Unverified**, and it has **not** been checked against a current
> official source.
>
> **What this means.** Do not implement payment rules, deadlines, thresholds,
> outcome semantics, guarantee figures or reference formats from this document.
> Treat every claim below as a hypothesis with a source attached that still has
> to be read.

## H.1 Claims that must be verified before implementation

| #   | Claim                                                                                                                                                                         | Where it matters                                       | Source to read                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| 1   | The EU instant payments framework obliges PSPs to offer **Verification of Payee** for euro credit transfers, with a compliance deadline in late 2025                          | [§B.2.1](#b21-verification-of-payee)                   | European Commission, instant payments; EBA               |
| 2   | The VoP outcome set is match / close match / no match / **result not available**                                                                                              | VoP UI                                                 | EPC Verification of Payee rulebook                       |
| 3   | The receiving obligation for euro-area PSPs and the sending obligation have **different deadlines**                                                                           | Whether instant is available at all                    | European Commission, instant payments                    |
| 4   | **SCT Inst** has a 10-second maximum execution time                                                                                                                           | "Instant" wording                                      | EPC SCT Inst rulebook                                    |
| 5   | The SCT Inst **maximum amount** and its current value and date                                                                                                                | Limits, and whether "instant" applies at large amounts | EPC rulebook                                             |
| 6   | **SCT** requires credit by the end of the next business day                                                                                                                   | The honest timing sentence                             | EPC SCT rulebook                                         |
| 7   | **IBAN-only** is mandatory for euro-area credit transfers; BIC and national account numbers are not required                                                                  | The Send form's fields                                 | SEPA Regulation                                          |
| 8   | **Portuguese IBAN** is `PT` + 2 check digits + 4-digit bank code + 4-digit branch + 11-digit account + 2 check digits, 25 characters total; the **NIB** is the BBAN inside it | IBAN validation; not asking for both                   | Banco de Portugal                                        |
| 9   | Portugal's deposit guarantee is the EU-harmonised level, applied by the Portuguese fund — **not** the UK's FSCS                                                               | Every protection claim in the product                  | Banco de Portugal; the Portuguese deposit guarantee fund |
| 10  | **MB WAY** is a SIBS service; whether a non-SIBS-member institution can integrate, and on what terms                                                                          | [§B.3](#b3-phone-number-transfer-mb-way--spin)         | MB WAY / SIBS                                            |
| 11  | **SPIN**'s actual current status — launched, dormant, or superseded                                                                                                           | Whether it should be mentioned at all                  | SIBS                                                     |
| 12  | The **reference field** rules for SEPA credit transfers                                                                                                                       | [§E.2](#e2-send--external-iban)                        | EPC rulebooks                                            |
| 13  | Whether **cheques** remain a meaningful retail instrument in Portugal                                                                                                         | [§C.4](#c4-cheque)                                     | Banco de Portugal                                        |
| 14  | The status of **PSD3 / PSR** and anything already in force affecting SCA and payment-flow UX                                                                                  | SCA design                                             | European Commission; EBA                                 |
| 15  | Banco de Portugal's **public register** of authorised institutions, and how to verify an entity                                                                               | Verifying what Caixa de Crédito may claim              | Banco de Portugal                                        |

## H.2 Primary sources to read

- Banco de Portugal — https://www.bportugal.pt/
- MB WAY — https://www.mbway.pt/
- SIBS — https://www.sibs.com/ (for MB WAY and SPIN as products)
- European Commission, instant payments —
  https://finance.ec.europa.eu/consumer-finance-and-payments/payment-services/instant-payments_en
- European Commission, payment services —
  https://finance.ec.europa.eu/consumer-finance-and-payments/payment-services_en
- European Banking Authority — https://www.eba.europa.eu/
- European Payments Council (SEPA rulebooks, including Verification of Payee) —
  https://www.epc-cep.eu/
- The actual banking/payment provider's own current documentation — **once the
  provider is known.** This is the source that matters most and it cannot be
  named yet.

## H.3 What _is_ reliable in this document

Everything in [§A](#a-existing-state-findings), and every statement about the
repository's own behaviour, is first-hand from the code and is reliable. The
four-way split in that section — confirmed / proposed / unverified / decision —
is the point of it.

**Outstanding action: a research pass against §H.1 and §H.2, then a revision of
§B.2.1, §B.3, §C.4 and §H.**

---

# I. Contact page specification

**There is no contact form in the product today.** The help page is a static FAQ
that routes people to a phone number, and the brief forbids that. This section
therefore specifies a new surface, plus the machinery behind it — and the
machinery is the expensive part, because **nothing in the product sends email**
([§A.4](#a4-what-does-not-exist-at-all)).

## I.1 Fields

| Field                             | Req.                | Source                                     | Validation                                                                                                                                 | Sensitivity         |
| --------------------------------- | ------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| Full name                         | Yes                 | Prefilled when signed in                   | Non-empty, sane length                                                                                                                     | PII                 |
| Email address                     | Yes                 | Prefilled **and verified** when signed in  | Format; must be verified for signed-in users                                                                                               | PII                 |
| Topic                             | Yes                 | Select                                     | One of: missing deposit · mistaken transfer · suspected fraud · failed or returned withdrawal · send/payment issue · account issue · other | —                   |
| Transaction reference             | No                  | **Selectable from history** when signed in | Must be a transaction the customer actually owns                                                                                           | Links PII           |
| Message                           | Yes                 | Typed                                      | Non-empty; **sensible maximum length**; plain text                                                                                         | Free text — see I.6 |
| Consent / privacy acknowledgement | Per approved policy | Checkbox                                   | Must be ticked if required                                                                                                                 | —                   |

**No phone number is collected.** The brief is explicit, and it is the right call:
a contact form that asks for a phone number invites a callback the product has
said it will not make.

## I.2 Behaviour

- **Server-side validation** on every field. Client validation is a convenience.
- **Spam and abuse protection**, **rate limiting**, and **duplicate-submission
  protection** (an idempotency key, as the payment flows already use).
- **On submit:** a clear on-screen confirmation carrying a **case reference
  number**, plus an **automatic acknowledgement email** ([§J](#j-email-alert-catalogue)).
- **Warn, never ask.** The form tells the customer never to include passwords,
  PINs, full card numbers or authentication codes, and the product **never asks
  for them** — in the form or in any reply. This mirrors a rule the product
  already states elsewhere: _"We will never send you a link asking you to sign
  in, and never a text asking for a code."_
- **Suspected-fraud topics are flagged for priority handling.** Do **not** promise
  response times unless an approved service level exists. A made-up SLA is worse
  than none.
- **Submission failure:** the customer's message **must be preserved** so they can
  retry without retyping. Losing a fraud report to a failed POST is unacceptable.
- **Unauthenticated use:** permitted, with less prefill and no transaction
  picker. Authenticated use is preferred and should be steered to.

## I.3 The fields that carry risk

- **Email.** For a signed-in customer it is prefilled _because it is verified_.
  For an anonymous submission it is unverified, and the acknowledgement is the
  only proof it works — so a bounce matters ([§J.12](#j12-bounces-and-undeliverable-mail)).
- **Transaction reference.** If the customer is signed in, this must be a picker
  over **their own** history, not a free-text box. A free-text reference invites
  both typos and probing for transactions that are not theirs.
- **Message.** Free text, therefore: length-capped, stored as text, never
  rendered as HTML in any internal tool, and scanned for the credential patterns
  the form warns about — not to block the submission, but to flag it for
  handling without ever echoing the secret back.

## I.4 What support is _not_

- No phone support, no in-person support, no branch. The contact form plus email
  is the entire route, and the copy must be written as though that is normal
  rather than as an apology. This means the **replies have to be good**, because
  there is no escalation to a human on a phone.
- In-app help linked to the **specific transaction** is the second half of the
  route, and it is the better half: most questions are "what is this line?"
  answered where the line is.

## I.5 Confirmation

On-screen confirmation states: that the message was received, the **case
reference**, what happens next, and that a copy is going to the customer's email.
It must not promise a response time that has not been approved.

## I.6 Privacy

- The **consent / privacy acknowledgement** is whatever approved policy requires —
  not invented here.
- The message contains free text a customer may fill with sensitive details
  despite the warning. Treat the store as sensitive.
- **Never log** message bodies or credentials into application logs or error
  reporting.
- Access is restricted to the people who answer support, and that access is
  auditable.

## I.7 Retention and access

**DECISION — [§G.9](#g9-contact-form-retention-and-access).** How long messages
are kept, who may read them, and on what lawful basis. Not answerable in this
document.

---

# J. Email alert catalogue

**Nothing in the product sends email today.** This catalogue specifies what must
be built, and it inherits several rules the product already states about how it
talks to customers.

## J.1 Rules that apply to every alert

1. **Authoritative status only.** An email is sent when the _trusted_ system
   confirms the state — never optimistically, never on submission.
2. **Never "completed" before the trusted system confirms it.** This is the rule
   the brief calls out and it is the one that generates the worst complaints.
3. **Idempotent.** Repeated provider events and retries must never produce
   duplicate emails. This needs an explicit dedupe key per event, not a hope.
4. **Consistent with the status model** in [§F](#f-status-and-error-matrix). If
   the app says "pending", the email says "pending".
5. **Mask IBANs.** Never a full account number. Never a password, PIN or code.
6. **Never a link that asks for credentials.** The advice is always to open the
   app directly — matching the product's existing promise.
7. **Security alerts cannot be switched off.** Preferences may control only
   non-critical alerts. Marketing stays out of scope entirely.
8. **The in-app history is authoritative.** An email is never the only record of
   anything.
9. **The customer's language**, per [§K](#k-language-and-localisation-specification).

## J.2 The catalogue

Legend for **Opt-out**: No = cannot be disabled; Yes = non-critical, a preference
may disable it.

| #   | Alert                            | Trigger (authoritative)             | To        | Subject (pt-PT example)                     | Content                                                                     | Opt-out |
| --- | -------------------------------- | ----------------------------------- | --------- | ------------------------------------------- | --------------------------------------------------------------------------- | ------- |
| 1   | Transfer sent                    | Payment reaches `completed`         | Payer     | `Enviou {amount} para {name}`               | Amount, recipient, masked IBAN, reference, date/time, transaction reference | Yes     |
| 2   | Transfer scheduled               | Payment created with a future date  | Payer     | `Pagamento agendado para {date}`            | Amount, recipient, the date, and **that it can be cancelled until then**    | Yes     |
| 3   | Transfer pending                 | Payment submitted, not final        | Payer     | `O seu pagamento está a ser processado`     | Amount, recipient, **explicitly that it has not completed**                 | Yes     |
| 4   | Transfer held / under review     | Provider or risk places a hold      | Payer     | `Estamos a verificar o seu pagamento`       | Amount, recipient, **by when a decision will be made**                      | **No**  |
| 5   | Transfer failed                  | Definitively failed                 | Payer     | `O pagamento não foi efetuado`              | Amount, recipient, the reason in words, **and that the money did not move** | Yes     |
| 6   | Transfer returned                | Money returned                      | Payer     | `O pagamento foi devolvido`                 | Amount, recipient, **that the money is back**, link to the original         | **No**  |
| 7   | Transfer received                | Incoming payment booked             | Payee     | `Recebeu {amount} de {name}`                | Amount, sender, masked IBAN, reference, date/time                           | Yes     |
| 8   | Deposit detected                 | Incoming funds seen by the provider | Payee     | `Entrou dinheiro na sua conta`              | Amount, sender if known, **available vs pending**                           | Yes     |
| 9   | Deposit credited                 | Funds become available              | Payee     | `O seu depósito está disponível`            | Amount and availability                                                     | Yes     |
| 10  | Withdrawal submitted             | Payout submitted                    | Payer     | `Pedido de transferência recebido`          | Amount, destination (masked), **that it is pending**                        | Yes     |
| 11  | Withdrawal completed             | Payout reaches `completed`          | Payer     | `A transferência foi concluída`             | Amount, destination, date/time, reference                                   | Yes     |
| 12  | Withdrawal failed                | Payout definitively failed          | Payer     | `Não foi possível concluir a transferência` | Reason, **and that the funds have been released**                           | **No**  |
| 13  | Withdrawal returned              | Payout returned                     | Payer     | `A transferência foi devolvida`             | Amount, **that it is back in the account**, link to the original            | **No**  |
| 14  | New beneficiary added            | A new recipient is saved            | Payer     | `Novo destinatário adicionado`              | Recipient, masked IBAN, **what to do if it was not you**                    | **No**  |
| 15  | New withdrawal destination added | A new payout destination is saved   | Payer     | `Nova conta de destino adicionada`          | Destination (masked), **what to do if it was not you**                      | **No**  |
| 16  | Contact form acknowledgement     | Form submitted                      | Submitter | `Recebemos a sua mensagem ({case})`         | Case reference, the topic, **what was sent**, and the credential warning    | **No**  |
| 17  | Contact form reply               | A support agent replies             | Submitter | `Resposta ao seu pedido {case}`             | The reply, the case reference, **never a credential request**               | **No**  |

Alerts 14 and 15 exist because a new destination is precisely the thing an
attacker does first, and the existing product already treats a new payee as
security-relevant and non-optional.

## J.3 Content rules per alert

- **Amount** always in EUR, formatted per the customer's locale
  ([§K](#k-language-and-localisation-specification)) — never a raw integer.
- **Date and time** in `Europe/Lisbon`, per locale, with the timezone named where
  it could be ambiguous.
- **Masked IBAN** only. Never a full one, even to the account holder — the
  account holder can open the app.
- **A transaction reference** the customer can quote, so support can find it.
- **One clear next step**, or none. An email that says "contact us" without
  saying how is a dead end; the how is the contact form.

## J.4 Subject lines

Short, factual, in the customer's language, and **never a bare "action
required"** — that phrase is the shape of a phishing email and the product should
not teach customers to trust it. Where an action genuinely is required, the
subject names the thing (e.g. "We need to check your payment").

## J.5 The security-alert set

Cannot be disabled: hold placed, returned, withdrawal failed or returned, new
beneficiary, new destination, password change, new device, contact-form
acknowledgement and reply. **Proposed:** the existing preferences grid's
"things we will always tell you" panel already names four of these; the email
channel should adopt the same list rather than invent a second one.

## J.6 Channels

The existing `Preferences` shape is `Record<NotificationChannelKey,
{ email, push, sms }>`. **Email is one column of it.** Adding a `kind` for a new
alert is a change to `NotificationKind` and is a conversation, as the handoff
already says.

## J.7–J.11 Language, formatting, links, and the app/store relationship

Covered by [§K](#k-language-and-localisation-specification) and J.1. The
governing rule: **the email is a notification, the app is the record.**

## J.12 Bounces and undeliverable mail

The brief asks for this and it is easy to forget:

- A **hard bounce** means the address is wrong or dead. Surface it in the app,
  ask the customer to confirm their email, and **do not keep sending**.
- A **soft bounce** is retried with backoff, with a cap.
- An **unverified** address (anonymous contact-form submission) is expected to
  bounce more, so the acknowledgement email is the thing that proves the address
  works.
- **A failed email never fails the transaction.** The payment happened; the
  email did not. The in-app history carries the record either way.
- Delivery failures are visible to support, because "I never got the email" is a
  support ticket and the answer must be available.

---

# K. Language and localisation specification

## K.1 Languages

**DECISION — [§G.4](#g4-the-language-list).**

|              | Language                         | Role                                                                 |
| ------------ | -------------------------------- | -------------------------------------------------------------------- |
| **Proposed** | **pt-PT** (Portuguese, Portugal) | **Source and default.** Write in pt-PT first, not translate into it. |
| **Proposed** | en (English)                     |                                                                      |
| **Proposed** | es (Spanish)                     |                                                                      |
| **Proposed** | fr (French)                      |                                                                      |
| **Proposed** | de (German)                      |                                                                      |

**The list must be confirmed before work begins**, because it determines layout
budgets, translation tooling, and the review process below. Note the brief says
"the major languages used by the expected customer base" — which, for a
Portuguese retail product, may well be pt-PT and English only at launch.

**Right-to-left support is not needed** unless an RTL language is added to the
list. It is listed here only so the decision is conscious rather than forgotten.

## K.2 Coverage

Every one of these must be translated, not just the marketing pages:

- All screens, labels, buttons and navigation.
- All **validation and error messages** — including every message in
  [§F.3](#f3-error-matrix). An untranslated error is the most common failure of
  a partial localisation and it lands exactly when the customer is already stuck.
- All **status names**.
- **Receipts** and transaction details.
- **Email alerts** ([§J](#j-email-alert-catalogue)).
- The **contact page and form**, including the acknowledgement.
- **Help text.**

## K.3 Default and fallback

- Default from the **user's profile**, then the **browser**, then **pt-PT**.
- **Persist** the choice, and persist it on the account, not only the device, so
  it follows the customer.

## K.4 The switcher

- **Visible**, and visible before sign-in too — a customer who cannot read the
  sign-in page cannot get any further.
- **Proposed:** the footer already has a locale-shaped control ("United Kingdom
  (English)") that is currently a non-functional button. That is the right place
  and it should be made real, and also reachable from settings.
- Changing it changes the interface immediately, without a reload where possible.

## K.5 Formatting

- **Currency stays EUR (€).** Localise the _format_, never the amount.
- Localise **number, date and time** per language.
- **Timezone is `Europe/Lisbon`**, and "today" for scheduling is the Lisbon day.
  The existing product uses London and this must change
  ([lib/bank/format.ts](lib/bank/format.ts#L48)).
- Formatters must be **pinned per locale** rather than left to the runtime, or
  React throws the hydration away — the existing code already knows this
  ([lib/bank/format.ts](lib/bank/format.ts#L33-L36)) and the same discipline must
  survive into multiple locales.

## K.6 What must never be translated

- **IBANs.**
- **Transaction IDs and references.**
- **Usernames** (if the product ever has them).
- Amounts.
- Provider-supplied codes and identifiers.

## K.7 Meaning must survive translation

- **"Pending" must never read as "completed"** in any language. This is the
  brief's own example and it is the right one to test with, because it is the
  assertion that carries the most money.
- Status and error wording keeps the same meaning everywhere. **Proposed:** a
  translation test that walks every status and error string in every language and
  asserts the mapping — not a proofreading pass, a check.

## K.8 Wording that needs a human

**Proposed — review required:**

- Payment wording.
- Verification of Payee wording, including the four outcomes.
- Fee wording.
- Legal and compliance wording.

**Machine translation alone is not enough for these.** They are the sentences
where a subtle mistranslation is a mis-sale or a mis-warning.

## K.9 Provider-supplied messages

**Unverified.** Some provider messages — Verification of Payee results are the
obvious case — may exist only in the provider's own language. There must be a
decided mapping: either the provider returns a code the product localises itself
(preferred, because it keeps the wording consistent and reviewable), or the
product displays the provider's text unchanged and says so. **Do not machine-
translate a provider's legal message on the fly.**

## K.10 Layout

Plan for **text expansion**. Portuguese, German and French are typically longer
than English for the same label. The existing UI has tight, carefully-tuned
spots — buttons, `Segmented` labels, the summary panel's label column, the
notification grid's headings. These need to be tested in the longest target
language, not the shortest.

---

# Acceptance criteria trace

| Criterion                                                               | Where                                                                                                                                     |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| A product owner can follow all three journeys without reading code      | [§B](#b-send-flow), [§C](#c-deposit-flow), [§D](#d-withdraw-flow)                                                                         |
| Internal transfers clearly distinct from external bank payments         | [§B.1](#b1-internal-transfer--between-caixa-de-crédito-customers), [§B.2](#b2-external-transfer-by-iban-sepa)                             |
| Deposits distinguished from incoming transfers                          | [§C.1](#c1-bank-transfer-into-the-customers-account)                                                                                      |
| Withdrawals distinct from ATM cash withdrawals                          | [§D.0](#d0-the-redefinition-and-why-it-matters)                                                                                           |
| Every journey has confirmation, trusted status, error recovery, history | [§F](#f-status-and-error-matrix)                                                                                                          |
| Unsupported features marked unresolved, not invented                    | [§B.3](#b3-phone-number-transfer-mb-way--spin), [§C.2](#c2-debit-card-deposit), [§C.3](#c3-pay-by-bank--open-banking), [§C.4](#c4-cheque) |
| Bank named Caixa de Crédito throughout                                  | This document; **not yet in the product**                                                                                                 |
| No bank address or phone number anywhere                                | **Violated today** — ~10 places, [§A.3](#a3-the-gap-the-repository-is-uk-shaped-from-end-to-end)                                          |
| Support via an online contact form                                      | [§I](#i-contact-page-specification)                                                                                                       |
| Email alerts defined for every relevant status                          | [§J](#j-email-alert-catalogue)                                                                                                            |
| All user-facing content has a multi-language approach                   | [§K](#k-language-and-localisation-specification)                                                                                          |

## What to do next, in order

1. **Answer [§G.1](#g1-currency--the-blocking-decision) (currency) and
   [§G.2](#g2-which-payment-rails-are-actually-contracted) (rails).** Nothing
   else is safe to build first.
2. **Run the research pass in [§H](#h-sources-and-research-status)**, then revise
   [§B.2.1](#b21-verification-of-payee), [§B.3](#b3-phone-number-transfer-mb-way--spin),
   [§C.4](#c4-cheque) and [§H](#h-sources-and-research-status).
3. **Establish what the service behind `NEXT_PUBLIC_API_URL` actually is**
   ([§A.1](#a1-what-the-product-actually-is)). Everything downstream depends on it.
4. **Take [§G.6](#g6-the-withdraw-naming-collision) (the Withdraw collision) and
   [§G.10](#g10-legally-required-business-information) (required legal
   information) to a decision**, and [§G.10](#g10-legally-required-business-information)
   to compliance.
5. **Then** the implementation work, in the order the flows depend on each other:
   currency and formatting, then the deposit details screen, then external send,
   then withdraw, then the contact form and the email layer, then localisation.

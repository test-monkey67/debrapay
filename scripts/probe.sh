#!/usr/bin/env bash
# Probe every customer-facing GET against the live API with a bearer token.
# Usage: bash scripts/probe.sh <access-token>
# Prints "STATUS METHOD PATH" then the body, so the real shapes can be read.
set -u
API="${API:-https://api.debrapay.com}"
TOKEN="${1:?pass an access token}"

gets=(
  "GET /health"
  "GET /auth/me"
  "GET /profile"
  "GET /settings/notifications"
  "GET /me/pin"
  "GET /auth/mfa/status"
  "GET /auth/sessions"
  "GET /account"
  "GET /account/balance"
  "GET /accounts"
  "GET /transactions"
  "GET /insights/spending"
  "GET /payments"
  "GET /pots"
  "GET /standing-orders"
  "GET /direct-debits"
  "GET /cards"
  "GET /savings"
  "GET /savings/pots"
  "GET /notifications"
  "GET /notifications/unread-count"
  "GET /v1/accounts"
  "GET /v1/transactions"
  "GET /v1/insights/spending"
  "GET /v1/payments"
  "GET /v1/pots"
  "GET /v1/standing-orders"
  "GET /v1/direct-debits"
  "GET /v1/cards"
  "GET /v1/savings"
  "GET /v1/savings/pots"
  "GET /v1/notifications"
  "GET /v1/notifications/unread-count"
  "GET /statements"
  "GET /v1/statements"
  "GET /account/statement"
  "GET /v1/account/statement"
  "GET /currency/balances"
  "GET /settings/primary-currency"
  "GET /currency/conversions"
  "GET /crypto-deposits/methods"
  "GET /crypto-deposits"
  "GET /transfers"
  "GET /kyc/status"
  "GET /admin/dashboard"
  "GET /admin/customers"
  "GET /admin/audit-logs"
  "GET /admin/notifications"
)

for row in "${gets[@]}"; do
  method="${row%% *}"
  path="${row#* }"
  body=$(mktemp)
  code=$(curl -s -o "$body" -w "%{http_code}" -X "$method" "$API$path" \
    -H "Accept: application/json" -H "Authorization: Bearer $TOKEN")
  printf '=== %s %s -> %s\n' "$method" "$path" "$code"
  head -c 700 "$body"
  printf '\n'
  rm -f "$body"
done

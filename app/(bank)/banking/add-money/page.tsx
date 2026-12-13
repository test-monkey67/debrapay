"use client";

import Link from "next/link";
import {
  CopyButton,
  ErrorState,
  Facts,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
} from "@/components/app/ui";
import { useAccounts, refreshAll } from "@/lib/api/hooks";
import { errorMessage } from "@/lib/api/client";
import { money } from "@/lib/bank/format";

/**
 * Ways to add money. The API supports money arriving from another
 * Debrapay account, which the sender makes from their own Send screen.
 * Cheques are a placeholder route and are named as one.
 */
export default function AddMoneyPage() {
  const accounts = useAccounts();
  const account = accounts.data?.data?.[0];

  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Add money" />

      <Panel>
        <PanelHead title="Your account details" />
        {accounts.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : accounts.error ? (
          <ErrorState message={errorMessage(accounts.error)} onRetry={() => void refreshAll()} />
        ) : account ? (
          <>
            <Facts
              items={[
                {
                  label: "Account number",
                  value: (
                    <span className="inline-flex items-center gap-2">
                      <span className="tnum tracking-[0.08em]">{account.account_number}</span>
                      <CopyButton value={account.account_number} label="account number" />
                    </span>
                  ),
                },
                { label: "Currency", value: account.currency },
                { label: "Balance", value: money(account.balance_minor) },
              ]}
            />
            <p className="mt-4 text-sm text-slate">
              Another Debrapay customer sends money to this number from their
              Send screen. There is no sort code or IBAN in this release.
            </p>
          </>
        ) : null}
      </Panel>

      <Panel>
        <PanelHead title="Cheques" />
        <p className="text-sm text-slate">
          Paying in a cheque is a placeholder route. There is no cheque
          processing in this release, so no cheque can be submitted or tracked.
        </p>
      </Panel>

      <Panel>
        <PanelHead title="Crypto" />
        <p className="text-sm text-slate">
          A crypto deposit is credited to your euro balance after manual review.
        </p>
        <Link href="/banking/crypto" className="mt-2 inline-block text-sm font-medium underline underline-offset-4">
          Go to crypto deposits
        </Link>
      </Panel>
    </main>
  );
}

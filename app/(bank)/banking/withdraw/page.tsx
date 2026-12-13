"use client";

import Link from "next/link";
import { CircleSlash } from "lucide-react";
import { Panel, PanelHead, ScreenHeader, StatusPill } from "@/components/app/ui";

/**
 * Withdrawing cash. There is no cash, ATM or card route in the API, so
 * this screen says that plainly. Money can leave the account by a bank
 * transfer, and it can leave a savings goal back into the account.
 */
export default function WithdrawPage() {
  return (
    <main className="flex flex-col gap-6 sm:gap-8">
      <ScreenHeader label="Withdraw" />

      <Panel>
        <PanelHead
          title="Cash withdrawal"
          action={
            <StatusPill tone="caution">
              <CircleSlash aria-hidden="true" className="size-4" data-icon="inline-start" />
              Not available yet
            </StatusPill>
          }
        />
        <p className="measure-tight text-slate">
          Cash withdrawals need a card or an ATM network. Neither exists in this
          release, so no withdrawal can be made here. Nothing has been sent.
        </p>
      </Panel>

      <Panel>
        <PanelHead title="What you can do today" />
        <ul className="flex flex-col gap-2 text-sm">
          <li>
            <Link href="/banking/send" className="font-medium underline underline-offset-4">
              Send a bank transfer
            </Link>{" "}
            to another Debrapay account.
          </li>
          <li>
            <Link href="/banking/savings" className="font-medium underline underline-offset-4">
              Withdraw from a savings goal
            </Link>{" "}
            back into your account.
          </li>
        </ul>
      </Panel>
    </main>
  );
}

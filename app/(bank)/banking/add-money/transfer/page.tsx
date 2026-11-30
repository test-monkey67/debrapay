"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CircleAlert } from "lucide-react";
import {
  CopyButton,
  EmptyState,
  Facts,
  Panel,
  PanelHead,
  ScreenHeader,
  Segmented,
  Skeleton,
} from "@/components/app/ui";
import { formatIban, formatNib } from "@/lib/bank/format";
import { useAccounts } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";

/**
 * Paying in from another bank.
 *
 * Nothing to fill in and nothing to confirm: this screen exists to be
 * read off, and the one thing it has to do perfectly is make the lines
 * easy to copy without a mistake in them — including the BIC, which is
 * the extra one a payer outside the euro area asks for.
 */
export default function TransferPage() {
  return (
    <Suspense fallback={<TransferSkeleton />}>
      <Transfer />
    </Suspense>
  );
}

function Transfer() {
  const search = useSearchParams();
  const t = useT();
  const { data: accounts } = useAccounts();
  const list = (accounts?.data ?? []).filter((a) => a.status === "active");

  const [id, setId] = useState(search.get("account") ?? "");

  useEffect(() => {
    if (id || !list.length) return;
    const everyday = list.find((a) => a.type === "current") ?? list[0];
    setId(everyday.id);
  }, [list, id]);

  const account = list.find((a) => a.id === id) ?? list[0];

  return (
    <>
      <ScreenHeader
        label={t("bank.addmoney.bankDetailsTitle")}
        back={{ href: "/banking/add-money", label: t("nav.addMoney") }}
      />

      {accounts && !list.length ? (
        <Panel>
          <EmptyState
            word={t("bank.addmoney.nothing")}
            title={t("bank.addmoney.noAccountTitle")}
            body={t("bank.addmoney.noAccountBody")}
          />
        </Panel>
      ) : null}

      {list.length > 1 ? (
        <Segmented
          label={t("bank.addmoney.whichAccount")}
          value={account?.id ?? ""}
          onChange={setId}
          items={list.map((a) => ({ value: a.id, label: a.name }))}
        />
      ) : null}

      {account ? (
        <Panel>
          <PanelHead
            title={t("bank.addmoney.yourDetails")}
            action={
              <CopyButton
                value={`${account.name}\nIBAN ${formatIban(account.iban)}\nNIB ${formatNib(account.nib)}\nBIC ${account.bic}`}
                label={t("bank.addmoney.copyDetails")}
              />
            }
          />
          <Facts
            items={[
              {
                label: t("bank.addmoney.nameOnAccount"),
                value: account.holders.join(" and "),
              },
              {
                label: t("bank.addmoney.iban"),
                value: (
                  <span className="tnum text-sm">
                    {formatIban(account.iban)}
                  </span>
                ),
                hint: t("bank.addmoney.ibanHint"),
              },
              {
                label: t("bank.addmoney.nib"),
                value: (
                  <span className="tnum text-sm">{formatNib(account.nib)}</span>
                ),
                hint: t("bank.addmoney.nibHint"),
              },
              {
                label: t("bank.addmoney.bic"),
                value: <span className="tnum">{account.bic}</span>,
                hint: t("bank.addmoney.bicHint"),
              },
            ]}
          />
          <div className="mt-6 flex items-start gap-3 rounded-btn bg-blush px-4 py-3 text-sm">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-alert"
              strokeWidth={1.75}
            />
            <p className="text-ink-soft">{t("bank.addmoney.pinWarningPlain")}</p>
          </div>
        </Panel>
      ) : null}
    </>
  );
}

function TransferSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6 sm:gap-8">
      <Skeleton className="h-10 w-48" />
      <Panel>
        <Skeleton className="h-5 w-32" />
        <div className="mt-6 flex flex-col gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex justify-between gap-6">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-36" />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

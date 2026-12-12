"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Bitcoin,
  CircleAlert,
} from "lucide-react";
import { MoveMoneySheet } from "@/components/app/move-money";
import {
  Amount,
  CopyButton,
  ErrorState,
  Facts,
  Panel,
  PanelHead,
  ScreenHeader,
  Segmented,
  Skeleton,
  StatusPill,
  TextLink,
} from "@/components/app/ui";
import { formatDate, formatIban, formatNib } from "@/lib/bank/format";
import { useAccounts, useCheques } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import type { Account, Cheque } from "@/lib/bank/types";

/**
 * The way in.
 *
 * The details come first, because the first thing anyone arrives here
 * wanting is their own account number: someone is paying them, and they
 * need to hand over two lines. So those lines are the top of the page
 * rather than a screen behind a card, and everything else — a cheque to
 * photograph, a pot to dip into — is a way of doing the same job without
 * anyone else's help.
 */
export default function AddMoneyPage() {
  return (
    <Suspense fallback={<AddMoneySkeleton />}>
      <AddMoney />
    </Suspense>
  );
}

function AddMoney() {
  const search = useSearchParams();
  const t = useT();
  const wanted = search.get("account");
  const { data: accounts, error, mutate } = useAccounts();
  const [chosen, setChosen] = useState("");
  const [move, setMove] = useState(false);

  const list = (accounts?.data ?? []).filter((a) => a.status === "active");
  const into =
    list.find((a) => a.id === (chosen || wanted)) ??
    list.find((a) => a.type === "current") ??
    list[0];

  return (
    <>
      <ScreenHeader
        label={t("nav.addMoney")}
        back={{ href: "/banking", label: t("nav.home") }}
      />

      {error ? (
        <ErrorState
          message={t("bank.addmoney.loadError")}
          onRetry={() => mutate()}
        />
      ) : null}

      {list.length > 1 ? (
        <Segmented
          label={t("bank.addmoney.whichAccount")}
          value={into?.id ?? ""}
          onChange={setChosen}
          items={list.map((a) => ({ value: a.id, label: a.name }))}
        />
      ) : null}

      {accounts && !list.length ? (
        <Panel>
          <p className="text-sm text-slate">{t("bank.addmoney.noAccounts")}</p>
        </Panel>
      ) : null}

      {into ? <Details account={into} /> : null}

      {/* Two things left to do by hand, because the third — a transfer
          from another bank — is the panel above. */}
      <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Way
          index={0}
          href="/banking/add-money/cheque"
          icon={<Banknote className="size-5" strokeWidth={1.75} />}
          title={t("bank.addmoney.depositCheque")}
          note={t("bank.addmoney.photographBoth")}
        />
        <Way
          index={1}
          href="/banking/crypto"
          icon={<Bitcoin className="size-5" strokeWidth={1.75} />}
          title={t("bank.addmoney.crypto")}
          note={t("bank.addmoney.cryptoNote")}
        />
        <Way
          index={2}
          onClick={() => setMove(true)}
          icon={<ArrowLeftRight className="size-5" strokeWidth={1.75} />}
          title={t("bank.addmoney.moveIn")}
          note={t("bank.addmoney.moveInNote")}
        />
      </ul>

      <Cheques />

      <MoveMoneySheet
        open={move}
        onClose={() => setMove(false)}
        to={into ? { type: "account", id: into.id } : undefined}
      />
    </>
  );
}

/* ---- Their own details --------------------------------------------------- */

/**
 * The lines someone else needs. They sit on the page rather than a screen
 * behind it because the moment they are wanted is the moment somebody is
 * asking for them.
 */
function Details({ account }: { account: Account }) {
  const t = useT();
  const full = `IBAN ${formatIban(account.iban)}\nNIB ${formatNib(account.nib)}`;
  return (
    <Panel aria-label={t("bank.addmoney.detailsTitle")}>
      <PanelHead
        title={t("bank.addmoney.detailsTitle")}
        action={
          <CopyButton
            value={full}
            label={t("bank.addmoney.copyDetails")}
          />
        }
      />
      <p className="-mt-2 text-sm text-slate">
        {t("bank.addmoney.giveThese")}
      </p>
      <Facts
        className="mt-5"
        items={[
          {
            label: t("bank.addmoney.nameOnAccount"),
            value: account.holders.join(" and "),
          },
          {
            label: t("bank.addmoney.iban"),
            value: (
              <span className="tnum text-lg tracking-[0.06em]">
                {formatIban(account.iban)}
              </span>
            ),
          },
          {
            label: t("bank.addmoney.nib"),
            value: (
              <span className="tnum text-lg tracking-[0.06em]">
                {formatNib(account.nib)}
              </span>
            ),
            hint: t("bank.addmoney.nibHint"),
          },
        ]}
      />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-5">
        <p className="flex items-start gap-2.5 text-sm text-slate">
          <CircleAlert
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-alert"
            strokeWidth={1.75}
          />
          {t("bank.addmoney.pinWarning")}
        </p>
        <TextLink href={`/banking/add-money/transfer?account=${account.id}`}>
          {t("bank.addmoney.fromAbroad")}
        </TextLink>
      </div>
    </Panel>
  );
}

function Way({
  href,
  onClick,
  icon,
  title,
  note,
  index,
}: {
  href?: string;
  onClick?: () => void;
  icon: ReactNode;
  title: string;
  note: string;
  index: number;
}) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-full bg-canvas text-ink transition-colors duration-200 group-hover:bg-accent group-hover:text-canvas"
      >
        {icon}
      </span>
      <span className="mt-6 flex flex-1 flex-col gap-1">
        <span className="flex items-center gap-1.5 font-medium">
          {title}
          <ArrowUpRight
            aria-hidden="true"
            className="size-4 text-slate transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
            strokeWidth={1.75}
          />
        </span>
        <span className="text-sm text-slate">{note}</span>
      </span>
    </>
  );
  const cls =
    "lift group flex h-full w-full flex-col rounded-[28px] bg-lifted p-5 text-left sm:p-6";

  return (
    <li className="row-in" style={{ "--i": index } as CSSProperties}>
      {href ? (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={cls}>
          {inner}
        </button>
      )}
    </li>
  );
}

/* ---- Cheques ------------------------------------------------------------ */

/** Only worth a heading once there is something in it. */
function Cheques() {
  const { data } = useCheques();
  const t = useT();
  const rows = data?.data ?? [];
  if (!rows.length) return null;

  return (
    <Panel>
      <PanelHead title={t("bank.addmoney.cheques")} />
      <ul className="flex flex-col divide-y divide-line">
        {rows.map((cheque, i) => (
          <ChequeRow key={cheque.id} cheque={cheque} index={i} />
        ))}
      </ul>
    </Panel>
  );
}

function ChequeRow({ cheque, index }: { cheque: Cheque; index: number }) {
  const t = useT();
  const meta = chequeMeta[cheque.status];
  return (
    <li
      className="row-in flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0"
      style={{ "--i": index } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas"
      >
        <Banknote className="size-5 text-ink-soft" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{cheque.payerName}</span>
        <span className="tnum block text-sm text-slate">
          {cheque.chequeNumber} · {formatDate(cheque.submittedAt)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        <Amount cents={cheque.amount} />
        <StatusPill tone={meta.tone} waiting={cheque.status === "submitted"}>
          {t(meta.label)}
        </StatusPill>
      </span>
    </li>
  );
}

const chequeMeta: Record<
  Cheque["status"],
  { label: string; tone: "credit" | "caution" | "alert" | "neutral" }
> = {
  submitted: { label: "bank.addmoney.clearing", tone: "caution" },
  cleared: { label: "bank.addmoney.cleared", tone: "credit" },
  returned: { label: "label.paymentStatus.returned", tone: "alert" },
};

function AddMoneySkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3 sm:gap-4">
      <Skeleton className="h-64 rounded-[28px]" />
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {Array.from({ length: 2 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-[28px]" />
        ))}
      </div>
    </div>
  );
}

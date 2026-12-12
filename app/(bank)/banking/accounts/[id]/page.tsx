"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  FileText,
  Send,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { MoveMoneySheet } from "@/components/app/move-money";
import {
  TransactionList,
  TransactionListSkeleton,
} from "@/components/app/money";
import {
  CopyButton,
  CountUp,
  ErrorState,
  Facts,
  Panel,
  PanelHead,
  ScreenHeader,
  Skeleton,
  StatusPill,
  TextLink,
  useShown,
} from "@/components/app/ui";
import {
  formatDate,
  formatIban,
  formatNib,
  money,
  moneyWhole,
} from "@/lib/bank/format";
import { useAccount, useMe, useTransactions } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";
import type { Account } from "@/lib/bank/types";

/**
 * One account, in full.
 *
 * The home screen shows the account most people use most of the time.
 * This is where the others live, and where the details that matter when
 * somebody is asking you for them, or paying you, are set out in a form
 * that can be read aloud.
 */
export default function AccountPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const { data: account, error, mutate } = useAccount(id);
  const { data: me } = useMe();
  const [move, setMove] = useState(false);

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.acct.screenLabel")}
          back={{ href: "/banking", label: t("nav.home") }}
        />
        <ErrorState
          message={t("bank.acct.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!account) {
    return (
      <>
        <ScreenHeader
          label={t("bank.acct.screenLabel")}
          title={<Skeleton className="h-9 w-52" />}
          back={{ href: "/banking", label: t("nav.home") }}
        />
        <Panel>
          <Skeleton className="h-14 w-56" />
          <Skeleton className="mt-4 h-4 w-72" />
        </Panel>
      </>
    );
  }

  const closed = account.status === "closed";
  const you = me ? `${me.firstName} ${me.lastName}` : undefined;
  const others = account.holders.filter((h) => h !== you);

  return (
    <>
      <Hero account={account} onMove={() => setMove(true)} />

      {account.status !== "active" ? (
        <div
          className={`flex items-start gap-3 rounded-[24px] px-5 py-4 text-sm ${closed ? "bg-canvas" : "bg-butter"}`}
        >
          <ShieldAlert
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-caution"
            strokeWidth={1.75}
          />
          <p>
            <span className="block font-medium">
              {closed
                ? t("bank.acct.closedTitle")
                : account.status === "frozen"
                  ? t("bank.acct.frozenTitle")
                  : t("bank.acct.restrictedTitle")}
            </span>
            <span className="text-ink-soft">
              {closed
                ? t("bank.acct.closedBody")
                : t("bank.acct.restrictedBody")}
            </span>
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Recent id={account.id} name={account.name} />

        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead
              title={t("bank.acct.yourDetails")}
              action={
                <CopyButton
                  value={`${account.name}\nIBAN ${formatIban(account.iban)}\nNIB ${formatNib(account.nib)}\nBIC ${account.bic}`}
                  label={t("bank.acct.yourAccountDetails")}
                />
              }
            />
            <Facts
              items={[
                {
                  label: t("bank.acct.nameOnAccount"),
                  value: account.holders.join(" and "),
                },
                {
                  label: "IBAN",
                  value: (
                    <span className="tnum">{formatIban(account.iban)}</span>
                  ),
                  hint: t("bank.acct.ibanHint"),
                },
                {
                  label: "NIB",
                  value: (
                    <span className="tnum text-sm">
                      {formatNib(account.nib)}
                    </span>
                  ),
                  hint: t("bank.acct.nibHint"),
                },
                {
                  label: "BIC",
                  value: <span className="tnum">{account.bic}</span>,
                  hint: t("bank.acct.bicHint"),
                },
              ]}
            />
          </Panel>

          <Panel>
            <PanelHead title={t("bank.acct.about")} />
            <Facts
              items={[
                {
                  label: t("bank.acct.kind"),
                  value:
                    account.type === "current"
                      ? t("bank.acct.kindCurrent")
                      : account.type === "joint"
                        ? t("bank.acct.kindJoint")
                        : t("bank.acct.kindSavings"),
                  hint:
                    account.type === "joint" && others.length
                      ? t("bank.acct.sharedWith", { names: others.join(" and ") })
                      : undefined,
                },
                { label: t("bank.acct.opened"), value: formatDate(account.openedAt) },
                {
                  label: t("bank.acct.interest"),
                  value:
                    account.interestAer === null ? (
                      <span className="text-slate">
                        {t("bank.acct.noInterest")}
                      </span>
                    ) : (
                      <span className="tnum">{account.interestAer}% AER</span>
                    ),
                },
                {
                  label: t("export.status"),
                  value: (
                    <StatusPill tone={statusTone[account.status]}>
                      {t(statusLabel[account.status])}
                    </StatusPill>
                  ),
                },
              ]}
            />
          </Panel>

          {account.overdraft ? (
            <Panel>
              <PanelHead title={t("bank.acct.yourOverdraft")} />
              <Facts
                items={[
                  {
                    label: t("bank.acct.agreedLimit"),
                    value: (
                      <span className="tnum">
                        {moneyWhole(account.overdraft.limit)}
                      </span>
                    ),
                  },
                  {
                    label: t("bank.acct.interest"),
                    value: (
                      <span className="tnum">{account.overdraft.ear}% EAR</span>
                    ),
                    hint: t("bank.acct.overdraftInterestHint"),
                  },
                  {
                    label: t("bank.acct.leftToUse"),
                    value: (
                      <span className="tnum">
                        {moneyWhole(
                          Math.max(
                            0,
                            account.overdraft.limit -
                              Math.max(0, -account.balance.current),
                          ),
                        )}
                      </span>
                    ),
                  },
                ]}
              />
              <p className="mt-6 border-t border-line pt-5 text-sm text-slate">
                {t("bank.acct.overdraftNote")}
              </p>
            </Panel>
          ) : null}
        </div>
      </div>

      <MoveMoneySheet
        open={move}
        onClose={() => setMove(false)}
        from={{ type: "account", id: account.id }}
      />
    </>
  );
}

/* ---- Hero -------------------------------------------------------------- */

function Hero({ account, onMove }: { account: Account; onMove: () => void }) {
  const t = useT();
  const shown = useShown();
  return (
    <section
      aria-label={t("bank.acct.balanceOf", { name: account.name })}
      data-shown={shown}
      className="relative isolate overflow-hidden rounded-[32px] bg-ink px-6 pt-7 pb-6 text-canvas sm:rounded-card sm:px-10 sm:pt-10 sm:pb-8"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 800 300"
        fill="none"
        preserveAspectRatio="none"
        className="arc-draw pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-70"
      >
        <path
          d="M-20 250C160 70 420 20 610 70c90 24 150 70 210 150"
          pathLength="1"
          stroke="var(--color-accent-lit)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>

      <div className="flex flex-wrap items-start justify-end gap-4">
        <p className="tnum flex items-center gap-2 text-sm text-canvas/60">
          <span>{formatIban(account.iban)}</span>
          <CopyButton
            value={`IBAN ${formatIban(account.iban)}`}
            label={t("bank.acct.accountDetails")}
            tone="canvas"
          />
        </p>
      </div>

      <div className="mt-8 sm:mt-10">
        {/* The page's heading, set at the size it was already set at: the
            balance is the large thing here, and this is what it is the
            balance of. Said once, where it can be read. */}
        <h1 className="text-sm text-canvas/60">
          {t("bank.acct.balanceOf", { name: account.name })}
        </h1>
        <div className="mt-2 min-h-[clamp(2.75rem,1.6rem+3.6vw,4rem)]">
          <CountUp cents={account.balance.current} size="xl" hideable />
        </div>
        <p className="tnum mt-3 text-sm text-canvas/70">
          <span className="hideable inline-block">
            {money(account.balance.available)}
          </span>{" "}
          {t("bank.home.available")}
          {account.overdraft ? (
            <span className="text-canvas/50">
              {t("bank.home.overdraftNote", {
                amount: moneyWhole(account.overdraft.limit),
              })}
            </span>
          ) : null}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-4 gap-2 sm:mt-10 sm:flex sm:gap-6">
        <Satellite
          href={`/banking/send?from=${account.id}`}
          label={t("nav.sendShort")}
          icon={<Send className="size-5" strokeWidth={1.75} />}
        />
        <Satellite
          onClick={onMove}
          label={t("bank.acct.move")}
          icon={<ArrowLeftRight className="size-5" strokeWidth={1.75} />}
        />
        <Satellite
          href={`/banking/add-money?account=${account.id}`}
          label={t("nav.addMoney")}
          icon={<Wallet className="size-5" strokeWidth={1.75} />}
        />
        <Satellite
          href={`/banking/statements?accountId=${account.id}`}
          label={t("nav.statements")}
          icon={<FileText className="size-5" strokeWidth={1.75} />}
        />
      </div>
    </section>
  );
}

function Satellite({
  label,
  icon,
  href,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-full bg-lifted text-ink transition-[background-color,color,transform] duration-200 ease-out-soft group-hover:bg-accent group-hover:text-canvas group-active:scale-95"
      >
        {icon}
      </span>
      <span className="text-sm font-medium text-canvas/85 transition-colors group-hover:text-canvas">
        {label}
      </span>
    </>
  );
  const cls = "group flex flex-col items-center gap-2 sm:min-w-16";
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

/* ---- Recent ------------------------------------------------------------ */

function Recent({ id, name }: { id: string; name: string }) {
  const t = useT();
  const { data, error, mutate } = useTransactions({
    accountId: id,
    limit: "12",
  });
  return (
    <Panel aria-label={t("bank.acct.recentOn", { name })}>
      <PanelHead
        title={t("bank.home.recentActivity")}
        action={
          <TextLink href={`/banking/transactions?accountId=${id}`}>
            {t("bank.home.seeAll")}
          </TextLink>
        }
      />
      {error ? (
        <ErrorState
          message={t("bank.acct.txnsError")}
          onRetry={() => mutate()}
        />
      ) : data ? (
        <TransactionList
          items={data.data}
          emptyNote={t("bank.acct.txnsEmpty")}
        />
      ) : (
        <TransactionListSkeleton />
      )}
    </Panel>
  );
}

/* ---- Words for the states ---------------------------------------------- */

const statusLabel: Record<Account["status"], string> = {
  active: "bank.acct.statusActive",
  restricted: "bank.acct.statusRestricted",
  frozen: "card.frozen",
  closed: "bank.acct.statusClosed",
};

const statusTone: Record<
  Account["status"],
  "credit" | "caution" | "alert" | "neutral"
> = {
  active: "credit",
  restricted: "caution",
  frozen: "alert",
  closed: "neutral",
};

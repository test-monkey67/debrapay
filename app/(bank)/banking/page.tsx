"use client";

import Link from "next/link";
import { useMemo, type CSSProperties, type ReactNode } from "react";
import {
  Banknote,
  CreditCard,
  Plus,
  Send,
  Wallet,
} from "lucide-react";
import {
  TransactionList,
  TransactionListSkeleton,
} from "@/components/app/money";
import {
  Amount,
  Bar,
  CopyButton,
  CountUp,
  ErrorState,
  Panel,
  PanelHead,
  Skeleton,
  TextLink,
  useShown,
} from "@/components/app/ui";
import {
  categoryLabel,
  formatDayMonth,
  formatIban,
  greeting,
  money,
  moneyWhole,
} from "@/lib/bank/format";
import {
  useAccounts,
  useDirectDebits,
  useMe,
  useSpending,
  useStandingOrders,
  useTransactions,
} from "@/lib/bank/hooks";
import { useSavingsGoals } from "@/lib/api/hooks";
import { useT } from "@/lib/i18n";
import type { Account } from "@/lib/bank/types";

/**
 * Home. The one thing people open it for is the balance, so the balance
 * is the only large thing on the screen; everything else is set a step
 * back and answers the next question someone tends to have.
 */
export default function HomePage() {
  const t = useT();
  const { data: me } = useMe();
  const { data: accounts, error: accountsError, mutate } = useAccounts();

  const everyday = accounts?.data.find((a) => a.type === "current");

  return (
    <>
      {accountsError ? (
        <ErrorState
          message={t("bank.home.accountsError")}
          onRetry={() => mutate()}
        />
      ) : (
        <Hero name={me?.preferredName ?? me?.firstName} account={everyday} />
      )}

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Recent />
        <div className="side-col flex flex-col gap-6 sm:gap-8">
          <Spending />
          <ComingUp />
        </div>
      </div>

      <Pots />
    </>
  );
}

/* ---- Hero ----------------------------------------------------------- */

function Hero({ name, account }: { name?: string; account?: Account }) {
  const t = useT();
  const shown = useShown();
  return (
    <section
      aria-label={t("bank.home.everydayBalance")}
      data-shown={shown}
      className="relative isolate overflow-hidden rounded-[32px] bg-ink px-6 pt-7 pb-6 text-canvas sm:rounded-card sm:px-10 sm:pt-10 sm:pb-8"
    >
      {/* The orbit, drawing itself across the hero: the home page's arcs,
          here tracing the path money takes out of the account and back. */}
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
        <path
          d="M-40 300C200 150 420 120 820 180"
          pathLength="1"
          stroke="var(--color-accent-lit)"
          strokeOpacity="0.35"
          strokeWidth="1"
          strokeLinecap="round"
          style={{ "--reveal-delay": "200ms" } as CSSProperties}
        />
      </svg>

      {/* The greeting and the account number are the first things to go
          on a phone: neither is what the card is opened for, and both
          were pushing the balance down the card to make room. */}
      <div className="hidden flex-wrap items-start justify-between gap-4 sm:flex">
        {name ? (
          <p className="text-canvas/80">{t("bank.home.greeting", { greeting: greeting(), name })}</p>
        ) : null}
        {account && (account.iban || account.accountNumber) ? (
          <p className="tnum flex items-center gap-2 text-sm text-canvas/60">
            {/* The service identifies an account by its number and sends no
                IBAN, so the number is what is shown and copied. An IBAN is
                only ever printed when one was sent. */}
            <span>
              {account.iban
                ? formatIban(account.iban)
                : account.accountNumber}
            </span>
            <CopyButton
              value={
                account.iban
                  ? `IBAN ${formatIban(account.iban)}`
                  : (account.accountNumber ?? "")
              }
              label={t("bank.acct.accountDetails")}
              tone="canvas"
            />
          </p>
        ) : null}
      </div>

      <div className="sm:mt-10">
        {/* The page's heading, set at the size it was already set at: the
            balance is the large thing here, and this is what it is the
            balance of. Said once, where it can be read. Until the account
            has landed it holds its own height as a grey bar named for a
            reader, rather than naming a default account that, for anyone
            who renamed theirs, would be the wrong one to state. */}
        <h1 className="text-sm text-canvas/60">
          {account ? (
            t("bank.acct.balanceOf", { name: account.name })
          ) : (
            <>
              <span className="sr-only">{t("nav.home")}</span>
              <Skeleton className="h-5 w-28 bg-canvas/10" />
            </>
          )}
        </h1>
        <div className="mt-2 min-h-[clamp(2.75rem,1.6rem+3.6vw,4rem)]">
          {account ? (
            <CountUp cents={account.balance.current} size="xl" hideable />
          ) : (
            <Skeleton className="h-14 w-64 bg-canvas/10" />
          )}
        </div>
        {account ? (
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
        ) : null}
      </div>

      {/* Quick actions as the guide's satellite circles: a white disc
          holding one glyph, the word underneath */}
      <div className="mt-8 grid grid-cols-4 gap-2 sm:mt-10 sm:flex sm:gap-6">
        <Satellite
          href="/banking/send"
          label={t("nav.sendShort")}
          icon={<Send className="size-5" strokeWidth={1.75} />}
        />
        <Satellite
          href="/banking/add-money"
          label={t("nav.addMoney")}
          shortLabel={t("bank.home.addShort")}
          icon={<Wallet className="size-5" strokeWidth={1.75} />}
        />
        <Satellite
          href="/banking/withdraw"
          label={t("nav.withdraw")}
          icon={<Banknote className="size-5" strokeWidth={1.75} />}
        />
        <Satellite
          href="/banking/cards"
          label={t("nav.cards")}
          icon={<CreditCard className="size-5" strokeWidth={1.75} />}
        />
      </div>
    </section>
  );
}

function Satellite({
  label,
  shortLabel,
  icon,
  href,
}: {
  label: string;
  /** What the label comes down to in a phone's quarter of the row, the
   *  same way `shortLabel` works in the nav: four equal slots on a 360px
   *  screen leave about five characters each, and "Add money" wraps onto
   *  a second line while "Add" does not — which drops one word out of a
   *  row of four and leaves it looking broken. Only the label that is
   *  painted is in the tree, so the link is announced as "Add" on a
   *  phone and as "Add money" everywhere else. */
  shortLabel?: string;
  icon: ReactNode;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col items-center gap-2 sm:min-w-16"
    >
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-full bg-canvas text-ink transition-[background-color,color,transform] duration-200 ease-out-soft group-hover:bg-accent group-hover:text-canvas group-active:scale-95"
      >
        {icon}
      </span>
      <span className="text-sm font-medium text-canvas/85 transition-colors group-hover:text-canvas">
        {shortLabel ? (
          <>
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        ) : (
          label
        )}
      </span>
    </Link>
  );
}

/* ---- Recent ---------------------------------------------------------- */

function Recent() {
  const t = useT();
  const { data, error, mutate } = useTransactions({ limit: "9" });
  return (
    <Panel aria-label={t("bank.home.recentActivity")}>
      <PanelHead
        title={t("bank.home.recentActivity")}
        action={<TextLink href="/banking/transactions">{t("bank.home.seeAll")}</TextLink>}
      />
      {error ? (
        <ErrorState
          message={t("bank.home.transactionsError")}
          onRetry={() => mutate()}
        />
      ) : data ? (
        <TransactionList
          items={data.data}
          emptyNote={t("bank.home.txnsEmptyNote")}
        />
      ) : (
        <TransactionListSkeleton />
      )}
    </Panel>
  );
}

/* ---- Spending -------------------------------------------------------- */

/**
 * One series of magnitudes, so one hue: ink bars on paper, ranked, each
 * labelled directly so no legend is needed. The headline figure is the
 * total, and the comparison to last month is a sentence rather than a
 * second chart.
 */
function Spending() {
  const month = new Date().toISOString().slice(0, 7);
  const { data, error, mutate } = useSpending(month);
  const t = useT();
  const shown = useShown();
  const top = data?.byCategory.slice(0, 5) ?? [];
  const max = top[0]?.amount ?? 1;
  const dayOfMonth = new Date().getDate();
  const delta =
    data && data.previousMonthOut
      ? data.moneyOut - Math.round((data.previousMonthOut * dayOfMonth) / 30)
      : null;

  return (
    <Panel aria-label={t("bank.home.spendingThisMonth")}>
      <PanelHead
        title={t("bank.home.spendingThisMonth")}
        action={
          <TextLink href="/banking/transactions?direction=out">
            {t("bank.home.details")}
          </TextLink>
        }
      />
      {error ? (
        <ErrorState
          message={t("bank.home.spendingError")}
          onRetry={() => mutate()}
        />
      ) : data ? (
        <>
          <Amount cents={data.moneyOut} size="lg" hideable />
          <p className="mt-2 text-sm text-slate">
            {delta === null
              ? t("bank.home.spendingNoDelta")
              : delta > 0
                ? t("bank.home.spendingMore", { amount: money(delta) })
                : t("bank.home.spendingLess", { amount: money(Math.abs(delta)) })}
          </p>
          <ul data-shown={shown} className="mt-6 flex flex-col gap-4">
            {top.map((c, i) => {
              return (
                <li key={c.category} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium">
                        {t(categoryLabel[c.category])}
                      </span>
                      <span className="tnum hideable text-ink-soft">
                        {money(c.amount)}
                      </span>
                    </div>
                    <Bar value={c.amount / max} index={i} />
                  </div>
                </li>
              );
            })}
            {!top.length ? (
              <li className="text-sm text-slate">
                {t("bank.home.noSpending")}
              </li>
            ) : null}
          </ul>
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-32" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      )}
    </Panel>
  );
}

/* ---- Coming up -------------------------------------------------------- */

function ComingUp() {
  const t = useT();
  const { data: so, error: soError, mutate: reloadSo } = useStandingOrders();
  const { data: dd, error: ddError, mutate: reloadDd } = useDirectDebits();
  const soon = useMemo(() => {
    const horizon = new Date(Date.now() + 14 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const rows = [
      ...(so?.data ?? [])
        .filter((s) => s.status === "active" && s.nextPaymentDate <= horizon)
        .map((s) => ({
          id: s.id,
          name: s.payee.name,
          date: s.nextPaymentDate,
          amount: s.amount,
          kind: "label.txnType.standing_order",
        })),
      ...(dd?.data ?? [])
        .filter(
          (d) =>
            d.status === "active" &&
            d.nextCollection &&
            d.nextCollection.date <= horizon,
        )
        .map((d) => ({
          id: d.id,
          name: d.originator,
          date: d.nextCollection!.date,
          amount: d.nextCollection!.amount,
          kind: "bank.home.directDebit",
        })),
    ];
    return rows.sort((a, b) => a.date.localeCompare(b.date));
  }, [so, dd]);
  const total = soon.reduce((s, r) => s + r.amount, 0);

  return (
    <Panel aria-label={t("bank.home.comingUp")}>
      <PanelHead
        title={t("bank.home.nextTwoWeeks")}
        action={<TextLink href="/banking/scheduled">{t("bank.home.manage")}</TextLink>}
      />
      {soError || ddError ? (
        <ErrorState
          message={t("bank.home.scheduledError")}
          onRetry={() => {
            reloadSo();
            reloadDd();
          }}
        />
      ) : so && dd ? (
        soon.length ? (
          <>
            <p className="-mt-2 mb-4 text-sm text-slate">
              <span className="tnum hideable inline-block font-medium text-ink">
                {money(total)}
              </span>{" "}
              {t("bank.home.goingOut", { count: soon.length })}
            </p>
            <ul className="flex flex-col divide-y divide-line">
              {soon.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-center gap-4 py-3">
                  <span className="tnum w-12 shrink-0 text-sm leading-tight text-slate">
                    {formatDayMonth(r.date)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.name}</span>
                    <span className="text-sm text-slate">{t(r.kind)}</span>
                  </span>
                  <Amount cents={r.amount} hideable />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-slate">
            {t("bank.home.nothingScheduled")}
          </p>
        )
      ) : (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      )}
    </Panel>
  );
}

/* ---- Pots ------------------------------------------------------------ */

/**
 * Savings goals, from `GET /v1/savings`. Pots are not built in the API,
 * so this panel shows the one savings account that exists and never
 * offers a pot the backend cannot create.
 */
function Pots() {
  const { data, error, mutate } = useSavingsGoals();
  const goals = (data?.data ?? []).filter((goal) => goal.status === "active");
  return (
    <section aria-label="Savings goals" className="pt-2">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-h3">Your savings goals</h2>
        <TextLink href="/banking/savings">All savings</TextLink>
      </div>
      {error ? (
        <ErrorState
          message="Savings goals could not be read."
          onRetry={() => mutate()}
        />
      ) : null}
      <ul
        hidden={Boolean(error)}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {data
          ? goals.map((goal, i) => (
              <li
                key={goal.id}
                className="row-in"
                style={{ "--i": i } as CSSProperties}
              >
                <Link
                  href={`/banking/savings/${goal.id}`}
                  className="block rounded-btn border border-ink/10 p-4 transition-colors hover:border-ink/30 hover:bg-canvas/60"
                >
                  <span className="block font-medium">{goal.name}</span>
                  <span className="tnum mt-1 block text-sm text-slate">
                    {money(goal.saved_amount_minor)} of{" "}
                    {money(goal.target_amount_minor)}
                  </span>
                  <span className="mt-3 block">
                    <Bar value={goal.progressBasisPoints / 10_000} index={i} />
                  </span>
                </Link>
              </li>
            ))
          : Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="flex flex-col gap-3">
                <Skeleton className="h-24 w-full" />
              </li>
            ))}
        {data && goals.length === 0 ? (
          <li className="text-sm text-slate sm:col-span-2 lg:col-span-3">
            No savings goals yet. A goal puts money aside for something you
            have named.
          </li>
        ) : null}
        {data ? (
          <li className="row-in" style={{ "--i": goals.length } as CSSProperties}>
            <Link
              href="/banking/savings"
              className="group flex h-full min-h-24 items-center justify-center gap-2 rounded-btn border-[1.5px] border-dashed border-ink/20 text-slate transition-colors duration-200 hover:border-ink/50 hover:text-ink"
            >
              <Plus
                aria-hidden="true"
                className="size-5 transition-transform duration-300 ease-out-strong group-hover:rotate-90"
                strokeWidth={1.5}
              />
              <span className="text-sm font-medium">New goal</span>
            </Link>
          </li>
        ) : null}
      </ul>
    </section>
  );
}

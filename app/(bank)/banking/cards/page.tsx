"use client";

import Link from "next/link";
import { CreditCard } from "lucide-react";
import { CardFace, CardState } from "@/components/app/card";
import {
  ActionLink,
  EmptyState,
  ErrorState,
  Panel,
  ScreenHeader,
  Skeleton,
} from "@/components/app/ui";
import { formatDate, formatIban } from "@/lib/bank/format";
import { useAccounts, useCards } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";

/**
 * Cards, as cards.
 *
 * A list of rows with four digits at the end would be shorter and would
 * make every question harder: which one is frozen, which one is the
 * virtual one, which one belongs to the joint account. So the face is
 * drawn, and the words underneath carry the rest.
 */
export default function CardsPage() {
  const t = useT();
  const { data: cards, error, mutate } = useCards();
  const { data: accounts } = useAccounts();
  const list = cards?.data ?? [];

  return (
    <>
      <ScreenHeader label={t("nav.cards")} />

      {error ? (
        <ErrorState
          message={t("bank.cards.loadError")}
          onRetry={() => mutate()}
        />
      ) : !cards ? (
        <div className="grid gap-6 sm:gap-8 xl:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <Panel key={i}>
              <Skeleton className="aspect-[1.586/1] w-full max-w-104 rounded-[1.4rem]" />
              <Skeleton className="mt-5 h-4 w-40" />
            </Panel>
          ))}
        </div>
      ) : !list.length ? (
        <Panel>
          <EmptyState
            word={t("nav.cards")}
            title={t("bank.cards.emptyTitle")}
            body={t("bank.cards.emptyBody")}
            action={
              <ActionLink href="/help">{t("bank.cards.askAboutCard")}</ActionLink>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-6 sm:gap-8 xl:grid-cols-2">
          {list.map((card) => {
            const account = accounts?.data.find((a) => a.id === card.accountId);
            return (
              <Panel key={card.id}>
                <CardFace card={card} />
                <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      <CreditCard
                        aria-hidden="true"
                        className="size-4 text-slate"
                        strokeWidth={1.75}
                      />
                      {card.kind === "virtual"
                        ? t("bank.cards.virtual")
                        : t("bank.cards.ending", { last4: card.last4 })}
                      <CardState card={card} />
                    </p>
                    <p className="tnum mt-1 text-sm text-slate">
                      {account
                        ? `${account.name} · ${formatIban(account.iban)}`
                        : t("bank.cards.noAccount")}
                    </p>
                    {card.status === "ordered" && card.arrivesBy ? (
                      <p className="mt-1 text-sm text-slate">
                        {t("bank.cards.arriving", {
                          date: formatDate(card.arrivesBy),
                        })}
                      </p>
                    ) : null}
                  </div>
                  <Link
                    href={`/banking/cards/${card.id}`}
                    className="shrink-0 rounded-btn border-[1.5px] border-ink/12 px-4 py-2 text-sm font-medium transition-colors duration-200 hover:border-ink/35 hover:bg-canvas"
                  >
                    {card.status === "ordered"
                      ? t("bank.cards.activate")
                      : t("bank.cards.manage")}
                  </Link>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {/* <p className="measure-tight text-sm text-slate">
        Freezing a card stops new payments straight away. It does not stop a subscription that has already been set up
        on the card, so cancel those with the company as well.
      </p> */}
    </>
  );
}

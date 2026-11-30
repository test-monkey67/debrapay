"use client";

import { useState } from "react";
import { ArrowLeftRight, Lock } from "lucide-react";
import { useAuthorise } from "@/components/app/authorise";
import { MoveMoneySheet } from "@/components/app/move-money";
import { useToast } from "@/components/app/toast";
import {
  Action,
  Facts,
  Panel,
  PanelHead,
  ScreenHeader,
  Segmented,
  Skeleton,
} from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";
import { useAccounts, useCards } from "@/lib/bank/hooks";
import { useT } from "@/lib/i18n";

/**
 * Taking money out.
 *
 * Cash and a move to another account are the two ways money leaves, and
 * they are two panels because they need different things from you: one a
 * card and a code, the other nothing at all. The PIN is never sent to the
 * screen until it is asked for, one card at a time.
 */
export default function WithdrawPage() {
  const { data: cardsData } = useCards();
  const { data: accountsData } = useAccounts();

  const cards = (cardsData?.data ?? []).filter(
    (c) => c.kind === "physical" && c.status !== "ordered",
  );
  const everyday = (accountsData?.data ?? []).find((a) => a.type === "current");

  const [wanted, setWanted] = useState("");
  const [pin, setPin] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [move, setMove] = useState(false);

  const toast = useToast();
  const authorise = useAuthorise();
  const t = useT();

  const card = cards.find((c) => c.id === wanted) ?? cards[0];

  async function showPin() {
    if (!card) return;
    setBusy(true);
    try {
      const got = await authorise<{ pin: string }>(() =>
        api.post(`/v1/cards/${card.id}/pin`),
      );
      if (got) setPin(got.pin);
    } catch (e) {
      toast.error(t("bank.withdraw.pinError"), errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ScreenHeader
        label={t("nav.withdraw")}
        back={{ href: "/banking", label: t("nav.home") }}
      />

      <Panel>
        <PanelHead title={t("bank.withdraw.cash")} />

        {cards.length > 1 ? (
          <div className="mb-6">
            <Segmented
              label={t("bank.withdraw.whichCard")}
              value={card?.id ?? ""}
              onChange={(next) => {
                setWanted(next);
                setPin(undefined);
              }}
              items={cards.map((c) => ({
                value: c.id,
                label: `•••• ${c.last4}`,
              }))}
            />
          </div>
        ) : null}

        {!cardsData ? (
          <div aria-hidden="true" className="flex flex-col gap-4">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className="flex justify-between gap-6">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
        ) : card ? (
          <>
            <Facts
              items={[
                {
                  label: t("export.card"),
                  value: <span className="tnum">•••• {card.last4}</span>,
                  hint: t("bank.withdraw.expires", { date: card.expiry }),
                },
                {
                  label: t("bank.withdraw.where"),
                  value: t("bank.withdraw.freeAtm"),
                },
              ]}
            />

            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-line pt-6">
              {pin ? (
                <p className="tnum flex items-center gap-3">
                  <span className="text-sm text-slate">{t("bank.withdraw.pin")}</span>
                  <span className="text-lg font-medium tracking-[0.3em]">
                    {pin}
                  </span>
                </p>
              ) : (
                <Action
                  tone="outline"
                  size="sm"
                  busy={busy}
                  onClick={showPin}
                  icon={
                    <Lock
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.75}
                    />
                  }
                >
                  {t("bank.withdraw.showPin")}
                </Action>
              )}
              {pin ? (
                <Action
                  tone="quiet"
                  size="sm"
                  onClick={() => setPin(undefined)}
                >
                  {t("bank.withdraw.hide")}
                </Action>
              ) : null}
            </div>
          </>
        ) : (
          <p className="text-sm text-slate">{t("bank.withdraw.noCard")}</p>
        )}
      </Panel>

      <Panel>
        <PanelHead title={t("bank.withdraw.toAnother")} />
        <p className="text-sm text-slate">{t("bank.withdraw.toAnotherBody")}</p>
        <div className="mt-5">
          <Action
            tone="outline"
            onClick={() => setMove(true)}
            icon={
              <ArrowLeftRight
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.75}
              />
            }
          >
            {t("bank.withdraw.moveOut")}
          </Action>
        </div>
      </Panel>

      <MoveMoneySheet
        open={move}
        onClose={() => setMove(false)}
        from={everyday ? { type: "account", id: everyday.id } : undefined}
      />
    </>
  );
}

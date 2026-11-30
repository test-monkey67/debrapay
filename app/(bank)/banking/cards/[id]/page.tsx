"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Power,
  Snowflake,
  TriangleAlert,
} from "lucide-react";
import { CardFace, CardState } from "@/components/app/card";
import { useAuthorise } from "@/components/app/authorise";
import { useConfirm } from "@/components/app/overlay";
import { useToast } from "@/components/app/toast";
import {
  Action,
  CopyButton,
  ErrorState,
  Panel,
  PanelHead,
  ScreenHeader,
  Select,
  Skeleton,
  Switch,
  useNow,
} from "@/components/app/ui";
import { api, errorMessage } from "@/lib/bank/client";
import { formatDate } from "@/lib/bank/format";
import { refreshAll, useCards } from "@/lib/bank/hooks";
import type { Card, CardControls, CardSecrets } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";

/**
 * One card, and every switch that changes it.
 *
 * The two things people come here to do are freeze a card they have
 * mislaid and turn something off, and both act immediately, so both are
 * one press with no form in front of them. What the card can be used for
 * is a row of switches rather than a settings page, because the state of
 * each one is the interesting part and a settings page would hide it
 * behind a click.
 *
 * The number, the CVC and the PIN are the only things here behind a code.
 * They are also the only things that put themselves away again.
 */
export default function CardPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const authorise = useAuthorise();
  const confirm = useConfirm();
  const toast = useToast();
  const t = useT();

  const { data: cards, error, mutate } = useCards();
  const card = cards?.data.find((c) => c.id === id);

  const [secrets, setSecrets] = useState<CardSecrets | null>(null);
  const [pin, setPin] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [reporting, setReporting] = useState("");
  const now = useNow(1000);

  // The API says how long a reveal lasts; this only counts it down and
  // hides the value when it is over, so a card left open on a desk is not
  // a card left readable.
  const revealLeft =
    secrets && now
      ? Math.max(
          0,
          Math.round((new Date(secrets.revealUntil).getTime() - now) / 1000),
        )
      : 0;

  useEffect(() => {
    if (secrets && now && revealLeft === 0) setSecrets(null);
  }, [secrets, now, revealLeft]);

  if (error) {
    return (
      <>
        <ScreenHeader
          label={t("bank.card.label")}
          back={{ href: "/banking/cards", label: t("nav.cards") }}
        />
        <ErrorState
          message={t("bank.card.loadError")}
          onRetry={() => mutate()}
        />
      </>
    );
  }

  if (!card) {
    return (
      <>
        <ScreenHeader
          label={t("bank.card.label")}
          title={<Skeleton className="h-9 w-40" />}
          back={{ href: "/banking/cards", label: t("nav.cards") }}
        />
        <Panel>
          <Skeleton className="aspect-[1.586/1] w-full max-w-104 rounded-[1.4rem]" />
        </Panel>
      </>
    );
  }

  const blocked = card.status === "blocked";

  async function act(key: string, run: () => Promise<unknown>, said: string) {
    setBusy(key);
    try {
      await run();
      await refreshAll();
      toast.success(said);
    } catch (e) {
      toast.error(t("bank.card.genericError"), errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  // Both of these can be refused, and one of them is: a card cancelled
  // since the screen was drawn answers "This card has been cancelled."
  // rather than a number. An unhandled refusal here took the whole screen
  // down, so the ask is wrapped and the answer is said out loud.
  async function showDetails() {
    setBusy("details");
    try {
      const got = await authorise<CardSecrets>(() =>
        api.post(`/v1/cards/${card!.id}/details`),
      );
      if (got) setSecrets(got);
    } catch (e) {
      toast.error(t("bank.card.detailsError"), errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function showPin() {
    setBusy("pin");
    try {
      const got = await authorise<{ pin: string }>(() =>
        api.post(`/v1/cards/${card!.id}/pin`),
      );
      if (got) setPin(got.pin);
    } catch (e) {
      toast.error(t("bank.card.pinError"), errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function report() {
    const answer = await confirm({
      title:
        reporting === "damaged"
          ? t("bank.card.orderReplacementConfirm")
          : t("bank.card.cancelConfirm"),
      body:
        reporting === "damaged"
          ? t("bank.card.orderReplacementBody")
          : t("bank.card.cancelBody"),
      confirmLabel:
        reporting === "damaged"
          ? t("bank.card.orderReplacementLabel")
          : t("bank.card.cancelLabel"),
      tone: "danger",
    });
    if (!answer.confirmed) return;
    setBusy("report");
    try {
      await api.post(`/v1/cards/${card!.id}/report`, { reason: reporting });
      await refreshAll();
      toast.success(
        t("bank.card.replacementOnItsWay"),
        t("bank.card.replacementBody"),
      );
      router.push("/banking/cards");
    } catch (e) {
      toast.error(t("bank.card.reportError"), errorMessage(e));
      setBusy(null);
    }
  }

  return (
    <>
      <ScreenHeader
        title={
          card.kind === "virtual"
            ? t("bank.cards.virtual")
            : t("bank.cards.ending", { last4: card.last4 })
        }
        label={t("bank.card.label")}
        back={{ href: "/banking/cards", label: t("nav.cards") }}
        actions={<CardState card={card} />}
      />

      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <Panel>
            <CardFace card={card} secrets={secrets} />

            {card.status === "ordered" ? (
              <div className="mt-6">
                <p className="measure-tight text-sm text-slate">
                  {card.arrivesBy
                    ? t("bank.card.onItsWayBodyDated", {
                        date: formatDate(card.arrivesBy),
                      })
                    : t("bank.card.onItsWayBody")}
                </p>
                <div className="mt-4">
                  <Action
                    busy={busy === "activate"}
                    onClick={() =>
                      act(
                        "activate",
                        () => api.post(`/v1/cards/${card.id}/activate`),
                        t("bank.card.activated"),
                      )
                    }
                  >
                    {t("bank.card.activateCard")}
                  </Action>
                </div>
              </div>
            ) : blocked ? (
              /* Nothing left to reveal on a cancelled card, and asking
                 anyway is what the service refuses. */
              <p className="measure-tight mt-6 border-t border-line pt-6 text-sm text-slate">
                {t("bank.card.cancelledBody")}
              </p>
            ) : (
              <>
                {/* The number is only ever on screen because the customer
                    asked for it, so the ask is a code and the answer puts
                    itself away. */}
                <div className="mt-6 flex flex-col gap-4 border-t border-line pt-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <Action
                      tone="outline"
                      size="sm"
                      busy={busy === "details"}
                      onClick={secrets ? () => setSecrets(null) : showDetails}
                      icon={
                        secrets ? (
                          <EyeOff
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                          />
                        ) : (
                          <Eye
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                          />
                        )
                      }
                    >
                      {secrets ? t("bank.card.hideDetails") : t("bank.card.showDetails")}
                    </Action>
                    {card.kind === "physical" ? (
                      <Action
                        tone="outline"
                        size="sm"
                        busy={busy === "pin"}
                        onClick={pin ? () => setPin(null) : showPin}
                        icon={
                          <Lock
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                          />
                        }
                      >
                        {pin ? t("bank.card.hidePin") : t("bank.card.showPin")}
                      </Action>
                    ) : null}
                  </div>

                  {secrets ? (
                    <p className="tnum flex flex-wrap items-center gap-x-6 gap-y-2 rounded-btn bg-canvas px-4 py-3 text-sm">
                      <span>
                        <span className="text-slate">{t("card.cvc")} </span>
                        <span className="font-medium">{secrets.cvc}</span>
                      </span>
                      <span className="text-slate">
                        {t("bank.card.hiddenIn", { seconds: revealLeft })}
                      </span>
                      <CopyButton
                        value={secrets.pan}
                        label={t("bank.card.copyNumber")}
                      />
                    </p>
                  ) : null}

                  {pin ? (
                    <p className="tnum flex flex-wrap items-center gap-x-6 gap-y-2 rounded-btn bg-canvas px-4 py-3 text-sm">
                      <span>
                        <span className="text-slate">
                          {t("bank.card.pinLabel")}{" "}
                        </span>
                        <span className="text-lg font-medium tracking-[0.3em]">
                          {pin}
                        </span>
                      </span>
                      <span className="text-slate">
                        {t("bank.card.hiddenOnLeave")}
                      </span>
                    </p>
                  ) : null}
                </div>
              </>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6 sm:gap-8">
          <Panel>
            <PanelHead title={t("bank.card.freezeTitle")} />
            <p className="measure-tight text-sm text-slate">
              {card.status === "frozen"
                ? t("bank.card.frozenBody")
                : t("bank.card.unfreezeBody")}
            </p>
            <div className="mt-5">
              <Action
                tone={card.status === "frozen" ? "ink" : "outline"}
                busy={busy === "freeze"}
                disabled={blocked}
                onClick={() =>
                  act(
                    "freeze",
                    () =>
                      api.post(
                        `/v1/cards/${card.id}/${card.status === "frozen" ? "unfreeze" : "freeze"}`,
                      ),
                    card.status === "frozen"
                      ? t("bank.card.unfrozen")
                      : t("bank.card.frozen"),
                  )
                }
                icon={
                  card.status === "frozen" ? (
                    <Power
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Snowflake
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.75}
                    />
                  )
                }
              >
                {card.status === "frozen"
                  ? t("bank.card.unfreezeAction")
                  : t("bank.card.freezeAction")}
              </Action>
            </div>
          </Panel>

          {!blocked && card.status !== "ordered" ? (
            <Panel>
              <PanelHead title={t("bank.card.controlsTitle")} />
              <div className="flex flex-col divide-y divide-line">
                {(Object.keys(controlCopy) as (keyof CardControls)[]).map(
                  (key) => (
                    <ControlRow
                      key={key}
                      name={key}
                      checked={card.controls[key]}
                      pendingLift={
                        key === "gamblingBlock"
                          ? card.gamblingBlockLiftsAt
                          : null
                      }
                      busy={busy === `control:${key}`}
                      onToggle={(next) =>
                        act(
                          `control:${key}`,
                          () =>
                            api.patch(`/v1/cards/${card.id}/controls`, {
                              [key]: next,
                            }),
                          t(
                            next
                              ? controlCopy[key].onKey
                              : controlCopy[key].offKey,
                          ),
                        )
                      }
                    />
                  ),
                )}
              </div>
            </Panel>
          ) : null}

          <Panel>
            <PanelHead
              title={
                blocked
                  ? t("bank.card.cancelledTitle")
                  : t("bank.card.lostTitle")
              }
            />
            {blocked ? (
              <p className="measure-tight text-sm text-slate">
                {t("bank.card.cancelledNote")}
              </p>
            ) : (
              <>
                <p className="measure-tight text-sm text-slate">
                  {t("bank.card.reportNote")}
                </p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <label className="flex flex-1 flex-col gap-2">
                    <span className="text-sm text-slate">
                      {t("bank.card.whatHappened")}
                    </span>
                    <Select
                      value={reporting}
                      onChange={(e) => setReporting(e.target.value)}
                    >
                      <option value="">{t("bank.txn.chooseOne")}</option>
                      <option value="lost">{t("bank.card.lostIt")}</option>
                      <option value="stolen">{t("bank.card.stolen")}</option>
                      <option value="damaged">{t("bank.card.damaged")}</option>
                    </Select>
                  </label>
                  <Action
                    tone="danger"
                    busy={busy === "report"}
                    disabled={!reporting}
                    onClick={report}
                    className="shrink-0"
                  >
                    {t("bank.card.reportIt")}
                  </Action>
                </div>
              </>
            )}
          </Panel>
          {/* 
          <p className="flex items-start gap-2 text-sm text-slate">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            If someone has your card details, freeze it before you do anything else. That takes a second and can be undone.
          </p> */}
        </div>
      </div>
    </>
  );
}

/* ---- Controls ---------------------------------------------------------- */

/**
 * What each switch means, and what to say once it has moved. The gambling
 * block is the odd one out: switching it on is instant, switching it off
 * waits, and the copy has to explain why, because a switch that does not
 * respond is a switch people press twice.
 */
const controlCopy: Record<
  keyof CardControls,
  { labelKey: string; bodyKey: string; onKey: string; offKey: string }
> = {
  online: {
    labelKey: "bank.card.control.onlineLabel",
    bodyKey: "bank.card.control.onlineBody",
    onKey: "bank.card.control.onlineOn",
    offKey: "bank.card.control.onlineOff",
  },
  contactless: {
    labelKey: "bank.card.control.contactlessLabel",
    bodyKey: "bank.card.control.contactlessBody",
    onKey: "bank.card.control.contactlessOn",
    offKey: "bank.card.control.contactlessOff",
  },
  atm: {
    labelKey: "bank.card.control.atmLabel",
    bodyKey: "bank.card.control.atmBody",
    onKey: "bank.card.control.atmOn",
    offKey: "bank.card.control.atmOff",
  },
  abroad: {
    labelKey: "bank.card.control.abroadLabel",
    bodyKey: "bank.card.control.abroadBody",
    onKey: "bank.card.control.abroadOn",
    offKey: "bank.card.control.abroadOff",
  },
  magstripe: {
    labelKey: "bank.card.control.magstripeLabel",
    bodyKey: "bank.card.control.magstripeBody",
    onKey: "bank.card.control.magstripeOn",
    offKey: "bank.card.control.magstripeOff",
  },
  wallet: {
    labelKey: "bank.card.control.walletLabel",
    bodyKey: "bank.card.control.walletBody",
    onKey: "bank.card.control.walletOn",
    offKey: "bank.card.control.walletOff",
  },
  gamblingBlock: {
    labelKey: "bank.card.control.gamblingLabel",
    bodyKey: "bank.card.control.gamblingBody",
    onKey: "bank.card.control.gamblingOn",
    offKey: "bank.card.control.gamblingOff",
  },
};

function ControlRow({
  name,
  checked,
  busy,
  pendingLift,
  onToggle,
}: {
  name: keyof CardControls;
  checked: boolean;
  busy: boolean;
  pendingLift: string | null;
  onToggle: (next: boolean) => void;
}) {
  const t = useT();
  const copy = controlCopy[name];
  return (
    <div className="flex items-start justify-between gap-6 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="font-medium">{t(copy.labelKey)}</p>
        <p className="text-sm text-slate">{t(copy.bodyKey)}</p>
        {pendingLift ? (
          <p className="mt-1 text-sm text-caution">
            {t("bank.card.liftingOn", { date: formatDate(pendingLift) })}
          </p>
        ) : null}
      </div>
      <Switch
        checked={checked}
        busy={busy}
        disabled={busy}
        label={t(copy.labelKey)}
        onChange={onToggle}
      />
    </div>
  );
}

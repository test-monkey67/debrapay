"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatDayMonth, moneyWhole } from "@/lib/bank/format";
import type { Pot } from "@/lib/bank/types";
import { useT } from "@/lib/i18n";
import { Amount, ProgressRing } from "./ui";

export const potTint: Record<Pot["tint"], string> = {
  blush: "bg-blush",
  butter: "bg-butter",
  sky: "bg-sky",
  mint: "bg-mint",
  lilac: "bg-lilac",
};

/**
 * A pot as the guide's circular portrait: a ring that fills toward its
 * target on the tint the customer picked for it, with a satellite docked
 * on the perimeter that leads into it.
 */
export function PotPortrait({ pot, index = 0 }: { pot: Pot; index?: number }) {
  const t = useT();
  const progress = pot.target ? pot.balance / pot.target : 1;
  return (
    <div className="group flex flex-col items-center text-center">
      <div className="relative w-full max-w-40">
        <div
          className={`flex aspect-square w-full items-center justify-center rounded-full ${potTint[pot.tint]} text-ink`}
        >
          <ProgressRing
            value={progress}
            size={160}
            stroke={4}
            delay={200 + index * 80}
            className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
          >
            <span className="flex flex-col items-center px-3">
              <Amount cents={pot.balance} hideable className="text-lg" />
              {pot.target ? (
                <span className="tnum mt-0.5 text-xs text-ink-soft">
                  {t("pots.percentOf", {
                    percent: Math.round(progress * 100),
                    amount: moneyWhole(pot.target),
                  })}
                </span>
              ) : (
                <span className="mt-0.5 text-xs text-ink-soft">
                  {t("pots.noTarget")}
                </span>
              )}
            </span>
          </ProgressRing>
        </div>
        <Link
          href={`/banking/savings/pots/${pot.id}`}
          aria-label={t("pots.open", { name: pot.name })}
          className="absolute end-0 bottom-1 inline-flex size-11 translate-x-1/4 items-center justify-center rounded-full bg-lifted text-ink shadow-[var(--shadow-float)] transition-[background-color,transform] duration-200 ease-out-soft group-hover:scale-105 hover:bg-accent hover:text-canvas"
        >
          <span className="arrow-swap w-5">
            <span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.75}
              />
              <ArrowUpRight
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.75}
              />
            </span>
          </span>
        </Link>
      </div>
      <p className="mt-4 font-medium">{pot.name}</p>
      {pot.targetDate ? (
        <p className="text-sm text-slate">
          {t("pots.byDate", { date: formatDayMonth(pot.targetDate) })}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  Bell,
  CreditCard,
  Eye,
  EyeOff,
  Search,
  Send,
  Wallet,
} from "lucide-react";

/**
 * A live preview of the online banking overview, for the home page.
 *
 * It is the dashboard's own layout and wording, drawn from fixed data so
 * it can run on the marketing site with no service behind it. The money
 * counts, the bars fill and the pots travel round on a loop, and the loop
 * stops while a pointer or a keyboard is on it, so a visitor can read a
 * figure without it moving. Anyone who asks for less motion gets a still
 * frame of the same screen.
 */

const CYCLE_MS = 4200;

const money = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
});

/** Cents in, "€4,286.50" out. */
function fmt(cents: number) {
  return money.format(Math.abs(cents) / 100);
}

function parts(cents: number) {
  const whole = Math.trunc(Math.abs(cents) / 100);
  const fraction = String(Math.abs(cents) % 100).padStart(2, "0");
  return { whole: whole.toLocaleString("en-GB"), fraction };
}

const txns = [
  { name: "Luna Coffee", meta: "Eating out · Today", cents: -420 },
  { name: "Nova Atelier", meta: "Income · Yesterday", cents: 245000 },
  { name: "Rent", meta: "Housing · 24 Jan", cents: -90000 },
  { name: "Continente", meta: "Groceries · 23 Jan", cents: -6480 },
  { name: "Galp", meta: "Transport · 22 Jan", cents: -5530 },
];

const spend = [
  { label: "Housing", cents: 90000 },
  { label: "Groceries", cents: 48630 },
  { label: "Eating out", cents: 21420 },
  { label: "Transport", cents: 12980 },
];

const coming = [
  { date: "28 Jan", name: "Rent", kind: "Standing order", cents: 90000 },
  { date: "30 Jan", name: "EDP", kind: "Direct Debit", cents: 6300 },
  { date: "02 Feb", name: "Spotify", kind: "Direct Debit", cents: 1099 },
];

const pots = [
  { name: "Holiday", target: 500000, fill: 0.74, tone: "var(--color-accent)" },
  { name: "New car", target: 1200000, fill: 0.38, tone: "var(--color-accent-deep)" },
  { name: "Emergency", target: 900000, fill: 0.58, tone: "var(--color-accent-lit)" },
];

/** A figure that travels to its next value instead of jumping to it. */
function useCountUp(cents: number, animate: boolean) {
  const [shown, setShown] = useState(cents);
  const from = useRef(cents);

  useEffect(() => {
    if (!animate) {
      from.current = cents;
      setShown(cents);
      return;
    }
    const start = from.current;
    if (start === cents) {
      setShown(cents);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 900);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(Math.round(start + (cents - start) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
      else from.current = cents;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [cents, animate]);

  return shown;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function DashboardPreview() {
  const [phase, setPhase] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduced = useReducedMotion();
  const moving = !reduced && !paused;

  useEffect(() => {
    if (!moving) return;
    const id = window.setInterval(() => setPhase((p) => p + 1), CYCLE_MS);
    return () => window.clearInterval(id);
  }, [moving]);

  const balance = [428650, 439120, 418740, 432010][phase % 4];
  const available = balance - 27440;
  const shownBalance = useCountUp(balance, moving);
  const shownAvailable = useCountUp(available, moving);
  const total = 168530 + [0, 1240, 3080, 1960][phase % 4];
  const shownTotal = useCountUp(total, moving);
  const activeRow = phase % txns.length;
  const maxSpend = spend[0].cents;

  const ringTravel = 2 * Math.PI * 24;

  const rows = useMemo(() => txns, []);

  return (
    <div
      className="relative mx-auto w-full max-w-[1000px] overflow-hidden rounded-t-[24px] border border-b-0 border-line bg-[#f7f8f9] text-left"
      style={{
        maskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-4 border-b border-line bg-white/70 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-red-600/40 bg-red-500" />
          <span className="size-2.5 rounded-full border border-amber-500/40 bg-amber-400" />
          <span className="size-2.5 rounded-full border border-emerald-600/40 bg-emerald-500" />
        </div>
        <div className="mx-auto hidden w-full max-w-[220px] items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 py-1 text-[11px] text-slate sm:flex">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          debrapay.com/banking
        </div>
        <div className="ml-auto flex items-center gap-2 text-slate/60 sm:ml-0">
          <span className="size-1.5 rounded-full bg-current" />
          <span className="size-1.5 rounded-full bg-current" />
          <span className="size-1.5 rounded-full bg-current" />
        </div>
      </div>

      {/* Rail */}
      <div className="flex">
        <div className="hidden w-36 shrink-0 flex-col gap-1 border-r border-line bg-white p-3 md:flex">
          <span className="mb-2 px-2 text-[12px] font-extrabold tracking-[-0.04em] text-ink">
            debrapay<span className="text-accent">.</span>
          </span>
          {[
            ["Home", true],
            ["Send", false],
            ["Add money", false],
            ["Cards", false],
            ["Savings", false],
            ["Transactions", false],
            ["Settings", false],
          ].map(([label, active]) => (
            <span
              key={String(label)}
              className={`flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[10px] ${
                active ? "bg-ink font-medium text-white" : "text-ink-soft"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${active ? "bg-accent-lit" : "bg-ink/15"}`}
              />
              {label}
            </span>
          ))}
          <span className="mt-3 flex items-center gap-2 rounded-full bg-ink px-3 py-2 text-[10px] font-medium text-white">
            <Send className="size-3" aria-hidden="true" />
            Send money
          </span>
        </div>

        {/* Screen */}
        <div className="min-w-0 flex-1 p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] text-slate">
              <Search className="size-3" aria-hidden="true" />
              <span className="truncate">Search, pay, freeze a card…</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHidden((v) => !v)}
                aria-label={hidden ? "Show balances" : "Hide balances"}
                aria-pressed={hidden}
                className="flex size-6 items-center justify-center rounded-full border border-line bg-white text-slate transition-colors hover:text-ink"
              >
                {hidden ? (
                  <EyeOff className="size-3" aria-hidden="true" />
                ) : (
                  <Eye className="size-3" aria-hidden="true" />
                )}
              </button>
              <span className="relative flex size-6 items-center justify-center rounded-full border border-line bg-white text-slate">
                <Bell className="size-3" aria-hidden="true" />
                <span className="absolute -top-0.5 -right-0.5 size-2 animate-pulse rounded-full border border-white bg-accent" />
              </span>
              <span className="flex size-6 items-center justify-center rounded-full bg-accent text-[7px] font-semibold text-white">
                AW
              </span>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-3">
              {/* Balance card, as the overview draws it */}
              <div className="relative isolate overflow-hidden rounded-[16px] bg-ink px-4 pt-4 pb-4 text-canvas">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 800 300"
                  fill="none"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-70"
                >
                  <path
                    className="chart-line"
                    pathLength={1}
                    d="M-20 250C160 70 420 20 610 70c90 24 150 70 210 150"
                    stroke="var(--color-accent-lit)"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                  <path
                    className="chart-line chart-line-slow"
                    pathLength={1}
                    d="M-40 300C200 150 420 120 820 180"
                    stroke="var(--color-accent-lit)"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[10px] text-canvas/75">Good afternoon, Amélia</p>
                  <p className="tnum hidden text-[9px] text-canvas/55 sm:block">
                    PT50 0035 0000 1234 5678 9
                  </p>
                </div>
                <p className="mt-3 text-[9px] text-canvas/55">Balance of Everyday</p>
                <p
                  className={`tnum mt-0.5 flex items-baseline text-[clamp(1.6rem,1.1rem+2vw,2.4rem)] leading-none font-medium tracking-[-0.035em] transition-[filter] duration-200 ${
                    hidden ? "blur-[7px] select-none" : ""
                  }`}
                >
                  €{parts(shownBalance).whole}
                  <span className="ml-[0.06em] self-start pt-[0.18em] text-[0.42em] opacity-60">
                    .{parts(shownBalance).fraction}
                  </span>
                </p>
                <p className="tnum mt-2 text-[9px] text-canvas/65">
                  <span className={hidden ? "blur-[5px] select-none" : ""}>
                    {fmt(shownAvailable)}
                  </span>{" "}
                  available
                </p>
                <div className="mt-4 flex gap-3">
                  {[
                    { label: "Send", icon: <Send className="size-3" aria-hidden="true" /> },
                    { label: "Add", icon: <Wallet className="size-3" aria-hidden="true" /> },
                    { label: "Withdraw", icon: <Banknote className="size-3" aria-hidden="true" /> },
                    { label: "Cards", icon: <CreditCard className="size-3" aria-hidden="true" /> },
                  ].map((action) => (
                    <span key={action.label} className="group flex flex-col items-center gap-1">
                      <span className="flex size-7 items-center justify-center rounded-full bg-canvas text-ink transition-colors duration-200 group-hover:bg-accent group-hover:text-white">
                        {action.icon}
                      </span>
                      <span className="text-[8px] text-canvas/80">{action.label}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Recent activity */}
              <div className="rounded-[14px] border border-line bg-white p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-[10px] font-semibold text-ink">Recent activity</p>
                  <span className="text-[9px] font-medium text-accent-deep">See all</span>
                </div>
                <ul className="flex flex-col">
                  {rows.map((row, index) => (
                    <li
                      key={row.name}
                      className={`flex items-center gap-2 rounded-[8px] px-1.5 py-1.5 transition-colors duration-500 ${
                        index === activeRow && moving ? "bg-accent/6" : ""
                      }`}
                    >
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-lifted text-[8px] font-semibold text-ink-soft">
                        {row.name.slice(0, 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[9.5px] font-medium text-ink">
                          {row.name}
                        </span>
                        <span className="block truncate text-[8px] text-slate">
                          {row.meta}
                        </span>
                      </span>
                      <span
                        className={`tnum text-[9.5px] font-medium ${
                          row.cents > 0 ? "text-credit" : "text-ink"
                        } ${hidden ? "blur-[4px] select-none" : ""}`}
                      >
                        {row.cents > 0 ? "+" : "−"}
                        {fmt(row.cents)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {/* Spending */}
              <div className="rounded-[14px] border border-line bg-white p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold text-ink">
                    Spending this month
                  </p>
                  <span className="text-[9px] font-medium text-accent-deep">Details</span>
                </div>
                <p
                  className={`tnum mt-1 text-[15px] leading-none font-medium tracking-[-0.02em] text-ink transition-[filter] duration-200 ${
                    hidden ? "blur-[5px] select-none" : ""
                  }`}
                >
                  {fmt(shownTotal)}
                </p>
                <p className="mt-1 text-[8px] text-slate">€124 less than last month</p>
                <ul className="mt-2.5 flex flex-col gap-2">
                  {spend.map((row, index) => (
                    <li key={row.label}>
                      <div className="mb-1 flex items-baseline justify-between gap-2 text-[8.5px]">
                        <span className="font-medium text-ink">{row.label}</span>
                        <span className={`tnum text-slate ${hidden ? "blur-[4px] select-none" : ""}`}>
                          {fmt(row.cents)}
                        </span>
                      </div>
                      <span className="block h-1.5 overflow-hidden rounded-full bg-ink/8">
                        <span
                          className="block h-full rounded-full bg-ink transition-[width] duration-1000 ease-out-soft"
                          style={{
                            width: `${Math.round(
                              (row.cents / maxSpend) * 100,
                            ) - (moving && index === phase % spend.length ? 6 : 0)}%`,
                          }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Coming up */}
              <div className="rounded-[14px] border border-line bg-white p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-[10px] font-semibold text-ink">Next two weeks</p>
                  <span className="text-[9px] font-medium text-accent-deep">Manage</span>
                </div>
                <ul className="flex flex-col divide-y divide-line">
                  {coming.map((row) => (
                    <li key={row.name} className="flex items-center gap-2 py-1.5">
                      <span className="tnum w-8 shrink-0 text-[8px] leading-tight text-slate">
                        {row.date}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[9px] font-medium text-ink">
                          {row.name}
                        </span>
                        <span className="block truncate text-[8px] text-slate">
                          {row.kind}
                        </span>
                      </span>
                      <span className={`tnum text-[9px] font-medium text-ink ${hidden ? "blur-[4px] select-none" : ""}`}>
                        {fmt(row.cents)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Pots */}
          <div className="mt-3 hidden items-center justify-between gap-2 rounded-[14px] border border-line bg-white px-3 py-2 sm:flex">
            <p className="text-[10px] font-semibold text-ink">Your pots</p>
            <div className="flex items-center gap-4">
              {pots.map((pot, index) => {
                const fill = Math.min(
                  0.94,
                  pot.fill + (moving ? (phase % 4) * 0.02 : 0),
                );
                return (
                  <span key={pot.name} className="flex items-center gap-1.5">
                    <span className="relative inline-flex size-7 items-center justify-center">
                      <svg viewBox="0 0 56 56" className="size-7 -rotate-90" aria-hidden="true">
                        <circle cx="28" cy="28" r="24" fill="none" stroke="var(--color-lifted)" strokeWidth="4" />
                        <circle
                          cx="28"
                          cy="28"
                          r="24"
                          fill="none"
                          stroke={pot.tone}
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={ringTravel}
                          strokeDashoffset={ringTravel * (1 - fill)}
                          className="transition-[stroke-dashoffset] duration-1000 ease-out-soft"
                        />
                      </svg>
                      <span className="absolute text-[6px] font-semibold text-ink">
                        {Math.round(fill * 100)}%
                      </span>
                    </span>
                    <span>
                      <span className="block text-[8.5px] font-medium text-ink">
                        {pot.name}
                      </span>
                      <span className={`tnum block text-[8px] text-slate ${hidden ? "blur-[4px] select-none" : ""}`}>
                        {fmt(pot.target * fill)}
                      </span>
                    </span>
                    {index === pots.length - 1 ? (
                      <span className="rounded-full border border-dashed border-ink/20 px-1.5 text-[8px] text-slate">
                        + New pot
                      </span>
                    ) : null}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

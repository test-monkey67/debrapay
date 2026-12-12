"use client";

import Link from "next/link";
import { useState } from "react";
import { Faq } from "@/components/faq";
import { MarketsPanel } from "@/components/markets-panel";
import { PartnerLogos } from "@/components/partner-logos";
import { Photo } from "@/components/photo";
import { RevealGroup } from "@/components/reveal";
import { WordReveal } from "@/components/word-reveal";

/**
 * Home page.
 *
 * The section order, the floating pill header, the centred 56px
 * headline with one italic word, the dissolve-framed product shot under
 * the hero, the three-column card grid, the ruled feature grid, the
 * scrolling testimonial wall, the plan cards and the dashed CTA frame
 * all follow the reference layout. The words, the numbers and the
 * dashboard are Debrapay's own.
 */

const plans = [
  {
    name: "Standard",
    priceMonthly: 0,
    priceYearly: 0,
    body: "For the everyday — a current account with no monthly fee.",
    features: [
      "Current account with no monthly fee",
      "Instant access savings at 4.30% AER",
      "Up to 20 savings pots",
      "Spending insights and budgeting",
      "Support in writing, answered by a person",
    ],
    cta: "Open an account",
    href: "/open-account",
  },
  {
    name: "Plus",
    priceMonthly: 5,
    priceYearly: 4,
    body: "For the smart spender — better limits abroad and purchase protection.",
    features: [
      "Everything in Standard",
      "Better spending limits abroad",
      "Purchase protection on eligible items",
      "Five currency exchanges a month",
      "Priority in-app support",
    ],
    cta: "Choose Plus",
    href: "/premium",
  },
  {
    name: "Premium",
    priceMonthly: 17,
    priceYearly: 14,
    body: "For elevating every day — a better savings rate and unlimited exchange.",
    features: [
      "Everything in Plus",
      "Higher savings rate on your plan",
      "Unlimited currency exchange",
      "Fee-free spending outside the euro area",
      "Travel insurance up to €2,000",
    ],
    cta: "Choose Premium",
    href: "/premium",
  },
];

const testimonials = [
  {
    quote:
      "Debrapay gives me one clear view of my cash flow. I stopped checking three different apps every morning.",
    name: "Ana Ribeiro",
    role: "Freelance designer, Lisbon",
    photo: "/images/photos/person-ana.jpg",
  },
  {
    quote:
      "Setting up my savings pots took a few minutes. Payday splits the money before I can spend it.",
    name: "Tomás Silva",
    role: "Product manager, Porto",
    photo: "/images/photos/person-tomas.jpg",
  },
  {
    quote:
      "Everything feels considered. The app gives me the flexibility I need without adding noise.",
    name: "Marta Costa",
    role: "Restaurant owner, Braga",
    photo: "/images/photos/person-marta.jpg",
  },
  {
    quote:
      "I finally have a simple way to see where my money goes. Reviewing a month takes about a minute.",
    name: "Rui Almeida",
    role: "Architect, Coimbra",
    photo: "/images/photos/person-rui.jpg",
  },
  {
    quote:
      "The spending insights catch unusual activity before I notice it. That alone earns its place.",
    name: "Inês Ferreira",
    role: "Nurse, Aveiro",
    photo: "/images/photos/person-ines.jpg",
  },
  {
    quote:
      "Moving my salary across took one afternoon. The early payday is the part I did not expect to like.",
    name: "Diogo Santos",
    role: "Teacher, Setúbal",
    photo: "/images/photos/person-diogo.jpg",
  },
];

const faqs = [
  {
    q: "How do I open a Debrapay account?",
    a: "Start from the app or the website and have a photo ID ready. It takes about ten minutes and you will have your IBAN before you finish.",
  },
  {
    q: "Is my money protected?",
    a: "Deposits are protected up to €100,000 under the Portuguese deposit guarantee scheme. Card payments use a fresh code for each transaction, and you can freeze a card from the app at any time.",
  },
  {
    q: "Does the current account cost anything?",
    a: "The Standard plan has no monthly fee and no minimum balance. Paid plans add limits abroad, protection and extras; you can change plan from settings whenever you want.",
  },
  {
    q: "How does the 4.30% AER savings rate work?",
    a: "The rate applies to balances up to €25,000 for the first six months on new accounts. After that, and above €25,000, your plan rate applies. Interest is calculated daily and paid monthly.",
  },
  {
    q: "Can I use my card outside Portugal?",
    a: "Yes. Standard gives you a monthly allowance at the interbank rate; Plus and above raise it, and Premium removes the exchange fee for spending abroad entirely.",
  },
];

const features = [
  {
    title: "Expense tracking",
    body: "Every transaction is categorised as it clears, so you can see where the money went without a spreadsheet.",
    visual: <ChartVisual />,
  },
  {
    title: "Smart budgets",
    body: "Set a limit per category. Debrapay paces it through the month and warns you before you cross it.",
    visual: <BudgetVisual />,
  },
  {
    title: "Standing orders",
    body: "Set a standing order once and it repeats on its own. Direct Debits are listed with their next date, and you can stop either from one screen.",
    visual: <FlowVisual />,
  },
  {
    title: "Savings pots",
    body: "Twenty pots, each with its own goal and its own transfer rule. Interest is paid on all of them.",
    visual: <PotVisual />,
  },
  {
    title: "Instant payments",
    body: "Send to a phone number or an IBAN and the money lands in seconds, in Portugal or across the EU.",
    visual: <OrbitVisual />,
  },
  {
    title: "Bank-level security",
    body: "256-bit encryption, a code for every payment and a freeze control that works from the lock screen.",
    visual: <ShieldVisual />,
  },
];

/* The six pictures in the features grid: the product drawn from its own
   parts — a line, a bar, a card, a split. They are diagrams, not
   photographs, so each one shows the thing its sentence describes. */

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] leading-none font-medium text-ink">
      {children}
    </span>
  );
}

function ChartVisual() {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between">
        <Pill>
          <span className="size-1.5 rounded-full bg-accent" />
          <span className="tnum">€14,840.50</span>
        </Pill>
        <span className="tnum rounded-full bg-accent/10 px-2 py-1 text-[10px] leading-none font-semibold text-accent-deep">
          +24.8%
        </span>
      </div>
      <svg
        viewBox="0 0 240 74"
        fill="none"
        aria-hidden="true"
        className="mt-3 w-full"
      >
        <path
          d="M2 60C22 54 40 42 62 44s40-14 62-18 44-6 56-14 28-6 58-6"
          stroke="var(--color-accent)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {[
          [62, 44],
          [124, 26],
          [186, 12],
        ].map(([cx, cy]) => (
          <circle
            key={cx}
            cx={cx}
            cy={cy}
            r="2.6"
            fill="var(--color-accent)"
            stroke="#fff"
            strokeWidth="1.4"
          />
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-[9px] text-slate">
        <span>Mon</span>
        <span>Wed</span>
        <span>Fri</span>
        <span>Sun</span>
      </div>
    </div>
  );
}

function BudgetVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium text-ink">Eating out</span>
        <span className="tnum text-[10px] text-slate">€420 of €600</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-ink/10">
        <span className="block h-full w-[70%] rounded-full bg-accent" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Pill>€180 left</Pill>
        <Pill>12 days to go</Pill>
      </div>
      <p className="text-[10px] text-slate">
        On pace at about €20 a day.
      </p>
    </div>
  );
}

function FlowVisual() {
  return (
    <div className="flex h-full flex-col justify-center">
      <Pill>
        <span className="size-1.5 rounded-full bg-accent" />
        <span className="tnum">Salary · +€2,450.00</span>
      </Pill>
      <div className="mt-2 ml-3 flex flex-col gap-1.5 border-l border-dashed border-ink/25 pl-4">
        {[
          { label: "Rent", value: "€900.00" },
          { label: "Savings", value: "€300.00" },
          { label: "Bills", value: "€250.00" },
        ].map((row) => (
          <span
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-white px-2.5 py-1.5"
          >
            <span className="text-[10px] text-slate">{row.label}</span>
            <span className="tnum text-[10px] font-medium text-ink">
              {row.value}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function PotVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-3">
      <div className="rounded-[12px] border border-line bg-white p-3">
        <p className="text-[10px] text-slate">Holiday pot</p>
        <p className="tnum mt-1 text-[20px] leading-none font-semibold tracking-[-0.02em] text-ink">
          €3,250.00
        </p>
        <p className="mt-1.5 text-[10px] text-slate">4.30% AER · paid monthly</p>
      </div>
      <div>
        <div className="flex justify-between text-[9px] text-slate">
          <span>Goal €5,000</span>
          <span className="tnum">65%</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/10">
          <span className="block h-full w-[65%] rounded-full bg-accent" />
        </div>
      </div>
    </div>
  );
}

function OrbitVisual() {
  return (
    <div className="relative h-full">
      <span
        aria-hidden="true"
        className="absolute inset-0 m-auto size-[104px] rounded-full border border-dashed border-ink/15"
      />
      <span className="absolute inset-0 m-auto flex size-10 items-center justify-center rounded-full bg-accent text-white">
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 12 12 4M6 4h6v6" />
        </svg>
      </span>
      <span className="absolute top-0.5 left-1/2 -translate-x-1/2 text-[10px] font-medium text-slate">
        Phone
      </span>
      <span className="absolute top-1/2 left-0 text-[10px] font-medium text-slate -translate-y-1/2">
        IBAN
      </span>
      <span className="absolute top-1/2 right-0 text-[10px] font-medium text-slate -translate-y-1/2">
        Card
      </span>
      <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[10px] font-medium text-slate">
        SEPA
      </span>
    </div>
  );
}

function ShieldVisual() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2.5">
      <Pill>
        <span className="size-1.5 rounded-full bg-accent" />
        New device blocked
      </Pill>
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-white">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
      </span>
      <Pill>256-bit encryption</Pill>
    </div>
  );
}

function Arrow({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M3 8h10m0 0-4-4m4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2.5 rounded-pill border border-line bg-white px-3.5 py-2 text-xs text-ink-soft">
      <span className="inline-flex size-1.5 rounded-full bg-accent" />
      {children}
    </span>
  );
}

const overviewCards = [
  {
    title: "Real-time analytics",
    body: "Watch spending and income as they move, so a month never arrives as a surprise.",
    image: "/images/photos/team-work.jpg",
    alt: "A team working together at laptops in a bright office",
  },
  {
    title: "One account hub",
    body: "Your current account, savings and investments, side by side with live balances.",
    image: "/images/photos/office-interior.jpg",
    alt: "An open-plan banking office",
  },
  {
    title: "Instant transfers",
    body: "Send and receive in seconds, in Portugal or anywhere in the euro area.",
    image: "/images/photos/handshake.jpg",
    alt: "Two colleagues shaking hands across a desk",
  },
  {
    title: "Smart guardrails",
    body: "Upcoming payments are taken off your balance, so you see what is free to spend and get a warning before a bill takes you under.",
    image: "/images/photos/desk-phone.jpg",
    alt: "A laptop and a desk phone in an office",
  },
  {
    title: "Automated rules",
    body: "Split your salary on arrival: rent, savings, spending and bills, in one rule.",
    image: "/images/photos/team-table.jpg",
    alt: "A team meeting around a table",
  },
  {
    title: "Goals and milestones",
    body: "Set a target and let Debrapay pace the deposits and mark the waypoints.",
    image: "/images/photos/whiteboard.jpg",
    alt: "A woman planning at a whiteboard",
  },
];

/* The everyday money a banking app is really about: cash, the machine and
   the tap. Photographs do that better than another icon row. */
const everydayMoney = [
  {
    image: "/images/photos/cash-euros.jpg",
    alt: "A hand holding euro banknotes",
    title: "Cash when you need it",
    body: "Withdraw fee-free at any ATM in the euro area, up to €500 a day.",
  },
  {
    image: "/images/photos/atm-keypad.jpg",
    alt: "A hand entering a PIN on an ATM keypad",
    title: "The nearest free machine",
    body: "The app lists the free ATMs around you, with the walk in minutes.",
  },
  {
    image: "/images/photos/card-tap.jpg",
    alt: "A card tap on a payment terminal in a shop",
    title: "Tap to pay anywhere",
    body: "One card for the shop, the phone and the commute. Freeze it in a tap.",
  },
];

/** A quiet photograph behind a section: full bleed, then a white veil, so
    the section keeps its white paper and the picture is only a warmth in
    it. */
function GroundPhoto({ src, veil = "bg-white/90" }: { src: string; veil?: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
      <div className={`absolute inset-0 ${veil}`} />
    </div>
  );
}

/** The product shot under the hero: browser chrome, then the app. */
function ProductFrame() {
  return (
    <div className="frame-fade relative mx-auto w-full max-w-[1000px] overflow-hidden rounded-t-[24px] border border-b-0 border-line bg-[#f7f8f9]">
      {/* Browser chrome */}
      <div className="flex items-center gap-4 border-b border-line bg-white/70 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-red-600/40 bg-red-500" />
          <span className="size-2.5 rounded-full border border-amber-500/40 bg-amber-400" />
          <span className="size-2.5 rounded-full border border-emerald-600/40 bg-emerald-500" />
        </div>
        <div className="mx-auto hidden w-full max-w-[220px] items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 py-1 text-[11px] text-slate sm:flex">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          debrapay.com
        </div>
        <div className="ml-auto flex items-center gap-2 text-slate/60 sm:ml-0">
          <span className="size-1.5 rounded-full bg-current" />
          <span className="size-1.5 rounded-full bg-current" />
          <span className="size-1.5 rounded-full bg-current" />
        </div>
      </div>

      {/* App bar */}
      <div className="flex items-center justify-between gap-4 border-b border-line bg-white px-4 py-3 sm:px-6">
        <span className="text-[13px] font-extrabold tracking-[-0.04em] text-ink">
          debrapay<span className="text-accent">.</span>
        </span>
        <div className="hidden items-center gap-1 rounded-full border border-line bg-[#f7f8f9] p-1 md:flex">
          <span className="rounded-full px-3 py-1.5 text-[11px] text-slate">Overview</span>
          <span className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-[11px] font-semibold text-white">
            <span className="size-1.5 rounded-full bg-white" />
            Cashflow
          </span>
          <span className="rounded-full px-3 py-1.5 text-[11px] text-slate">Spending</span>
          <span className="rounded-full px-3 py-1.5 text-[11px] text-slate">Savings</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full border border-line text-slate">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          <span className="flex size-7 items-center justify-center rounded-full bg-lifted text-[9px] font-bold text-ink">
            DR
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex bg-[#f7f8f9]">
        <div className="hidden w-40 shrink-0 flex-col gap-1 border-r border-line bg-white p-3 lg:flex">
          {[
            ["Dashboard", true],
            ["Cashflow", false],
            ["Accounts", false],
            ["Savings", false],
            ["Cards", false],
            ["Statements", false],
          ].map(([label, active]) => (
            <span
              key={String(label)}
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-[11px] ${
                active
                  ? "bg-accent/8 font-semibold text-accent-deep"
                  : "text-slate"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${active ? "bg-accent" : "bg-ink/15"}`}
              />
              {label}
            </span>
          ))}
        </div>

        <div className="flex-1 p-3.5 sm:p-5">
          <div className="mb-3.5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "Total balance", value: "€24,850", note: "+4.2% this month" },
              { label: "Monthly cashflow", value: "+€1,820", note: "Net after expenses" },
              { label: "Savings rate", value: "4.30%", note: "AER, variable" },
              { label: "Investments", value: "+14.8%", note: "Year to date" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-[14px] border border-line bg-white p-3"
              >
                <p className="text-[10px] text-slate">{stat.label}</p>
                <p className="tnum mt-1 text-base font-semibold tracking-tight text-ink">
                  {stat.value}
                </p>
                <p className="mt-1 text-[9px] text-slate">{stat.note}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3.5 lg:grid-cols-12">
            <div className="rounded-[14px] border border-line bg-white p-4 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[11px] font-semibold text-ink">
                  Scheduled payments
                </p>
                <span className="rounded-full border border-line px-2 py-0.5 text-[9px] text-slate">
                  This week
                </span>
              </div>
              <div className="grid grid-cols-7 border-b border-line pb-2 text-center">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => (
                  <span key={day} className="flex flex-col items-center">
                    <span className="text-[9px] text-slate">{day}</span>
                    <span className="text-[10px] font-semibold text-ink">
                      {16 + i}
                    </span>
                  </span>
                ))}
              </div>
              <div className="relative mt-3 flex flex-col gap-4 pb-2 text-[9px] text-slate">
                {["9:00", "11:00", "13:00"].map((time) => (
                  <span key={time} className="flex items-center gap-3">
                    <span className="w-8 shrink-0">{time}</span>
                    <span className="flex-1 border-b border-dashed border-line" />
                  </span>
                ))}
                <div className="absolute top-1 right-4 left-14 flex items-center justify-between rounded-[10px] bg-ink p-2.5 text-white">
                  <span>
                    <span className="block text-[10px] font-medium">
                      Salary
                    </span>
                    <span className="block text-[9px] text-accent-lit">
                      +€2,450 · Cleared
                    </span>
                  </span>
                  <span className="h-5 w-1 rounded-full bg-accent" />
                </div>
                <div className="absolute right-6 bottom-0 left-24 flex items-center justify-between rounded-[10px] border border-line bg-white p-2">
                  <span>
                    <span className="block text-[10px] font-medium text-ink">
                      Rent
                    </span>
                    <span className="block text-[9px] text-slate">
                      €900 · Friday
                    </span>
                  </span>
                  <span className="rounded-full bg-lifted px-1.5 py-0.5 text-[8px] text-ink">
                    Set
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-[14px] border border-line bg-white p-4 lg:col-span-5">
              <p className="text-[11px] font-semibold text-ink">
                Weekly spending
              </p>
              <p className="mt-1 flex items-center gap-2">
                <span className="tnum text-sm font-semibold text-ink">
                  €428.50
                </span>
                <span className="rounded-full border border-accent/20 bg-accent/8 px-1.5 py-0.5 text-[9px] font-semibold text-accent-deep">
                  -8.4%
                </span>
              </p>
              <div className="mt-4 flex h-24 items-end justify-between gap-2">
                {[35, 28, 65, 45, 92, 60, 75].map((height, index) => (
                  <span
                    key={index}
                    style={{ height: `${height}%` }}
                    className={`w-full max-w-5 rounded ${
                      index === 4 ? "bg-accent" : "bg-accent/15"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [yearly, setYearly] = useState(false);

  return (
    <div className="home-ref bg-white text-ink">
      {/* ---- Hero ---------------------------------------------------- */}
      <section className="relative w-full overflow-hidden bg-[#eaf2fe] px-4 pt-36 pb-6 md:pt-40">
        {/* Photograph ground. The building is held far back: the picture sits
            under a blue-white wash, then a vertical veil that is opaque at the
            top and the bottom, so it meets the white page with no seam and the
            headline keeps its contrast. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <picture>
            <source
              media="(min-width: 768px)"
              srcSet="/images/hero-building-desktop.webp"
            />
            <img
              src="/images/hero-building-mobile.webp"
              alt=""
              fetchPriority="high"
              className="h-full w-full scale-105 object-cover object-[50%_38%] blur-[1.5px]"
            />
          </picture>
          {/* The photograph runs to the very top edge. Only the foot of the
              section lifts to white, where the page beyond it begins, and a
              soft veil behind the headline keeps the type clear. */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.26)_0%,rgba(255,255,255,0.46)_22%,rgba(255,255,255,0.58)_44%,rgba(255,255,255,0.74)_64%,rgba(255,255,255,0.9)_82%,#ffffff_100%)] md:hidden" />
          <div className="absolute inset-0 hidden bg-[linear-gradient(to_bottom,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.34)_18%,rgba(255,255,255,0.52)_38%,rgba(255,255,255,0.66)_56%,rgba(255,255,255,0.84)_78%,#ffffff_100%)] md:block" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_56%_38%_at_50%_28%,rgba(255,255,255,0.7)_0%,rgba(255,255,255,0.26)_58%,transparent_100%)]" />
        </div>

        <div className="relative mx-auto max-w-[1040px] text-center">
          <div className="enter">
            <Badge>
              Trusted by <strong className="font-medium text-ink">2 million</strong>{" "}
              customers worldwide
            </Badge>
          </div>

          <h1 className="mx-auto mt-5 max-w-[720px] text-[clamp(2.25rem,1.2rem+3.6vw,3.5rem)] leading-[1.08] font-medium tracking-[-0.028em] text-ink">
            <WordReveal
              mode="load"
              parts={[
                { text: "Build a smarter" },
                { text: "financial future", serif: true },
                { text: "with Debrapay" },
              ]}
            />
          </h1>

          <p className="enter mx-auto mt-3 max-w-[480px] text-sm leading-[1.55] text-slate [--enter-delay:160ms]">
            Bring your spending, savings, investments and everyday banking
            together in one simple, intelligent app.
          </p>

          <div className="enter mt-8 flex flex-wrap items-center justify-center gap-3 md:gap-4 [--enter-delay:240ms]">
            <Link
              href="/open-account"
              className="group/btn inline-flex items-center gap-2 rounded-pill bg-ink px-6 py-3 text-sm text-white transition-colors duration-200 hover:bg-black"
            >
              Open an account
              <Arrow />
            </Link>
            <Link
              href="/current-account"
              className="inline-flex items-center gap-2 rounded-pill border border-ink/10 bg-white/90 px-6 py-3 text-sm text-ink transition-colors duration-200 hover:border-accent/30 hover:bg-white"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M5 5a2 2 0 0 1 3-1.73l12 7a2 2 0 0 1 0 3.46l-12 7A2 2 0 0 1 5 19z" />
              </svg>
              Explore Debrapay
            </Link>
          </div>

          {/* The score sits where a reader looks for a reason to trust the
              page: just under the two buttons, before the product shot. */}
          <div className="enter mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-[12px] text-slate [--enter-delay:300ms]">
            <span className="inline-flex items-center gap-2.5">
              {/* The Trustpilot mark: its green tile and its name, then the
                  score the way the site prints it. */}
              <span className="inline-flex items-center gap-2">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <rect width="24" height="24" rx="4" fill="#00b67a" />
                  <path
                    d="M12 4.6l2.3 4.9 5.2.7-3.8 3.6 1 5.2-4.7-2.6-4.7 2.6 1-5.2L4.5 10.2l5.2-.7z"
                    fill="#fff"
                  />
                </svg>
                <span className="text-[12px] font-semibold tracking-[-0.01em] text-ink">
                  Trustpilot
                </span>
              </span>
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((star) => (
                  <svg
                    key={star}
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="#00b67a"
                  >
                    <path d="M12 2.2l2.9 6.2 6.8.7-5.1 4.6 1.5 6.7-6.1-3.5-6.1 3.5 1.5-6.7L2.3 9.1l6.8-.7z" />
                  </svg>
                ))}
              </span>
              <span>
                <strong className="font-semibold text-ink">4.8</strong>{" "}
                · Excellent
              </span>
            </span>
            <span aria-hidden="true" className="hidden h-3 w-px bg-ink/12 sm:block" />
            <span>
              <strong className="font-semibold text-ink">12,431</strong>{" "}
              reviews, rated Excellent
            </span>
            <span aria-hidden="true" className="hidden h-3 w-px bg-ink/12 sm:block" />
            <span>Deposits protected up to €100,000</span>
          </div>

          <div className="frame-rise mx-auto mt-12 max-w-[1000px] [--d:420ms] md:mt-16">
            <ProductFrame />
          </div>
        </div>
      </section>

      {/* ---- Overview ------------------------------------------------ */}
      <section id="overview" className="mt-24 px-4 md:mt-32">

        <div className="mx-auto mb-12 max-w-[820px] text-center md:mb-16">
          <span className="inline-flex rounded-pill border border-line px-4 py-1.5 text-[13px] text-ink-soft">
            Financial overview
          </span>
          <h2 className="mt-5 text-[clamp(2rem,1.2rem+2.9vw,3rem)] leading-[1.06] font-medium tracking-[-0.03em] text-ink">
            <WordReveal
              parts={[
                { text: "Your finances," },
                { text: "clearer than ever.", serif: true },
              ]}
            />
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate">
            One view of the accounts you actually use, built from the money
            that moves through them every day.
          </p>
        </div>

        <RevealGroup className="mx-auto grid max-w-[1080px] grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {overviewCards.map((card, index) => (
            <div
              key={card.title}
              style={{ "--i": index } as React.CSSProperties}
              className="reveal-item lift-soft group flex flex-col"
            >
              <Photo
                src={card.image}
                alt={card.alt}
                className="aspect-[4/3] w-full rounded-[18px]"
              />
              <div className="mt-5 pr-2">
                <h3 className="text-[16px] font-medium tracking-[-0.01em] text-ink">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-relaxed text-slate">
                  {card.body}
                </p>
              </div>
            </div>
          ))}
        </RevealGroup>
      </section>

      {/* ---- Markets ------------------------------------------------- */}
      <section id="markets" className="mt-16 px-4 md:mt-24">
        <div className="mx-auto max-w-[1080px]">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex rounded-pill border border-line px-4 py-1.5 text-[13px] text-ink-soft">
                Markets
              </span>
              <h2 className="mt-4 max-w-[24ch] text-[clamp(1.6rem,1.1rem+2vw,2.4rem)] leading-[1.1] font-medium tracking-[-0.03em] text-ink">
                The prices you check, in the open.
              </h2>
            </div>
            <Link
              href="/investments"
              className="arrow-link inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink"
            >
              Invest with Debrapay
              <span className="arrow-link-glyph" aria-hidden="true">
                →
              </span>
            </Link>
          </div>

          <MarketsPanel />
        </div>
      </section>

      {/* ---- Everyday money ------------------------------------------ */}
      <section id="money" className="mt-20 px-4 md:mt-28">
        <div className="mx-auto max-w-[1080px]">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex rounded-pill border border-line px-4 py-1.5 text-[13px] text-ink-soft">
                Everyday money
              </span>
              <h2 className="mt-4 max-w-[22ch] text-[clamp(1.6rem,1.1rem+2vw,2.4rem)] leading-[1.1] font-medium tracking-[-0.03em] text-ink">
                Cash, card and the corner ATM.
              </h2>
            </div>
            <p className="max-w-[38ch] text-sm leading-relaxed text-slate">
              The parts of banking you still do with your hands, kept as simple
              as the parts you do on a screen.
            </p>
          </div>

          <RevealGroup className="grid gap-5 sm:grid-cols-3">
            {everydayMoney.map((moment, index) => (
              <figure
                key={moment.title}
                style={{ "--i": index } as React.CSSProperties}
                className="reveal-item lift-soft group relative isolate overflow-hidden rounded-[20px] bg-night"
              >
                <img
                  src={moment.image}
                  alt={moment.alt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-linear-to-t from-ink/85 via-ink/25 to-transparent"
                />
                <figcaption className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <h3 className="text-[15px] font-medium">{moment.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-white/70">
                    {moment.body}
                  </p>
                </figcaption>
              </figure>
            ))}
          </RevealGroup>
        </div>
      </section>

      <PartnerLogos />

      {/* ---- Features ------------------------------------------------ */}
      <section
        id="features"
        className="mt-24 flex flex-col items-center px-4 py-16 sm:mt-32"
      >
        <span className="rounded-pill border border-line bg-white px-4 py-1.5 text-[13px] text-ink-soft">
          Features
        </span>
        <h2 className="mt-5 max-w-[460px] text-center text-[clamp(2rem,1.2rem+2.9vw,3rem)] leading-[1.06] font-medium tracking-[-0.03em] text-ink">
          <WordReveal
            parts={[
              { text: "Everything you need," },
              { text: "all in one place.", serif: true },
            ]}
          />
        </h2>

        <RevealGroup className="mt-12 grid w-full max-w-[1080px] grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              style={{ "--i": index } as React.CSSProperties}
              className="reveal-item lift-soft flex flex-col rounded-[20px] border border-line bg-white p-4"
            >
              <div className="h-[188px] overflow-hidden rounded-[14px] border border-line bg-lifted/45 p-4">
                {feature.visual}
              </div>
              <div className="px-1.5 pt-5 pb-2">
                <h3 className="text-[16px] font-medium tracking-[-0.015em] text-ink">
                  {feature.title}
                </h3>
                <p className="mt-2.5 max-w-[36ch] text-[13px] leading-relaxed text-slate">
                  {feature.body}
                </p>
              </div>
            </div>
          ))}
        </RevealGroup>
      </section>

      {/* ---- How it works -------------------------------------------- */}
      <section
        id="how-it-works"
        className="relative isolate mt-24 w-full overflow-hidden px-4 py-16 sm:mt-32"
      >
        <GroundPhoto src="/images/photos/team-table.jpg" veil="bg-white/95" />
        <div className="mx-auto max-w-[1080px]">
          <div className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
            <span className="inline-flex rounded-pill border border-line px-4 py-1.5 text-[13px] text-ink-soft">
              How it works
            </span>
            <h2 className="mt-5 text-[clamp(2rem,1.2rem+2.9vw,3rem)] leading-[1.06] font-medium tracking-[-0.03em] text-ink">
              <WordReveal
                parts={[
                  { text: "From first application to" },
                  { text: "first payment", serif: true },
                ]}
              />
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate">
              Apply → verify → bank
            </p>
          </div>

          <div className="relative mx-auto max-w-[900px]">
            <RevealGroup className="grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-14">
              {[
                {
                  title: "Apply",
                  body: "Tell us who you are and what you need. The form takes about ten minutes on a phone.",
                  image: "/images/photos/support-phone.jpg",
                  alt: "A woman applying from her laptop in a call",
                  icon: <path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8" />,
                },
                {
                  title: "Get verified",
                  body: "Take a photo of your ID. A person reviews anything the check flags, usually the same day.",
                  image: "/images/photos/portrait-man.jpg",
                  alt: "A man in a blazer, verified in the app",
                  icon: <path d="M12 21v-9M12 8V3M17 16h4M19 12V3M19 21v-5M3 14h4M5 10V3M5 21v-7" />,
                },
                {
                  title: "Start banking",
                  body: "Your IBAN is ready immediately. Move your salary, set your pots and add a card to your phone.",
                  image: "/images/photos/celebrate.jpg",
                  alt: "Two colleagues celebrating at their desks",
                  icon: <path d="M11 2.8 12 8l5.2 1-5.2 1-1 5.2-1-5.2L5 9l5-1 1-5.2ZM20 2v4M22 4h-4" />,
                },
              ].map((step, index) => (
                <div
                  key={step.title}
                  style={{ "--i": index } as React.CSSProperties}
                  className="reveal-item group flex flex-col items-center text-center"
                >
                  <Photo
                    src={step.image}
                    alt={step.alt}
                    className="mb-7 aspect-[4/3] w-full rounded-[18px]"
                  />
                  <span className="relative z-10 mb-5 flex size-10 items-center justify-center rounded-full bg-accent/8 text-accent ring-8 ring-white transition-all duration-300 group-hover:scale-110 group-hover:bg-accent/15">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {step.icon}
                    </svg>
                  </span>
                  <h3 className="mb-2.5 text-[16px] font-medium tracking-[-0.01em] text-ink">
                    {step.title}
                  </h3>
                  <p className="max-w-[34ch] text-[13px] leading-relaxed text-slate">
                    {step.body}
                  </p>
                </div>
              ))}
            </RevealGroup>
          </div>
        </div>
      </section>

      {/* ---- Testimonials -------------------------------------------- */}
      <section
        id="testimonials"
        className="mt-24 flex flex-col items-center px-4 sm:mt-32"
      >
        <div className="mb-12 text-center md:mb-16">
          <span className="inline-flex rounded-pill border border-line px-4 py-1.5 text-[13px] text-ink-soft">
            Testimonials
          </span>
          <h2 className="mt-5 text-[clamp(2rem,1.2rem+2.9vw,3rem)] leading-[1.06] font-medium tracking-[-0.03em] text-ink">
            <WordReveal
              parts={[{ text: "People love" }, { text: "Debrapay", serif: true }]}
            />
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate">
            Real experiences from people using Debrapay to simplify their money
            and make clearer decisions.
          </p>
        </div>

        <div className="marquee-wall relative h-[560px] w-full max-w-[1080px] overflow-hidden">
          <div className="grid h-full grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((column) => {
              const rows = [...testimonials.slice(column * 2, column * 2 + 2)];
              const loop = [...rows, ...rows, ...rows, ...rows];
              const hiddenOn = ["", "hidden md:block", "hidden lg:block"][column];
              return (
                <div key={column} className={hiddenOn}>
                  <div
                    className="marquee-col flex flex-col gap-6"
                    data-dir={column === 1 ? "down" : "up"}
                  >
                    {loop.map((item, index) => (
                      <figure
                        key={`${item.name}-${index}`}
                        className="lift-soft rounded-[20px] border border-line bg-white p-6 hover:border-ink/12 hover:shadow-[var(--shadow-float)]"
                      >
                        <svg width="21" height="15" viewBox="0 0 21 15" fill="none" aria-hidden="true" className="mb-4">
                          <path
                            d="M0 15V8.6C0 3.4 2.6.6 7.3 0l.9 2.4C5.6 3.3 4.4 4.8 4.2 7H7v8H0Zm13 0V8.6C13 3.4 15.6.6 20.3 0l.7 2.4C18.6 3.3 17.4 4.8 17.2 7H20v8h-7Z"
                            fill="#0c74fb"
                            fillOpacity="0.8"
                          />
                        </svg>
                        <blockquote className="mb-5 text-[13px] leading-relaxed text-slate">
                          {item.quote}
                        </blockquote>
                        <figcaption className="flex items-center gap-2.5">
                          <img
                            src={item.photo}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-line"
                          />
                          <span>
                            <span className="block text-[13px] text-ink">
                              {item.name}
                            </span>
                            <span className="block text-[11px] text-slate">
                              {item.role}
                            </span>
                          </span>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---- Pricing ------------------------------------------------- */}
      <section
        id="pricing"
        className="relative isolate mt-24 flex flex-col items-center overflow-hidden px-4 py-16 sm:mt-32"
      >
        <GroundPhoto src="/images/photos/celebrate.jpg" veil="bg-white/95" />
        <span className="rounded-pill border border-line bg-white px-4 py-1.5 text-[13px] text-ink-soft">
          Pricing
        </span>
        <h2 className="mt-5 text-center text-[clamp(2rem,1.2rem+2.9vw,3rem)] leading-[1.06] font-medium tracking-[-0.03em] text-ink">
          <WordReveal
            parts={[
              { text: "Start free." },
              { text: "Grow with confidence.", serif: true },
            ]}
          />
        </h2>
        <p className="mt-3 text-center text-sm text-slate">
          Open an account today. Upgrade when you need more.
        </p>

        <div className="relative mt-8 mb-16 inline-flex w-60 items-center rounded-pill border border-line bg-white p-1">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -z-0 top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-pill bg-accent transition-transform duration-300 ease-in-out ${
              yearly ? "translate-x-full" : "translate-x-0"
            }`}
          />
          {[
            { label: "Monthly", value: false },
            { label: "Yearly", value: true },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={yearly === option.value}
              onClick={() => setYearly(option.value)}
              className={`relative z-10 flex flex-1 items-center justify-center gap-1 rounded-pill py-2.5 text-sm font-medium transition-colors duration-300 ${
                yearly === option.value ? "text-white" : "text-slate hover:text-ink"
              }`}
            >
              {option.label}
              {option.value ? (
                <span className="text-[10px] opacity-80">15% off</span>
              ) : null}
            </button>
          ))}
        </div>

        <RevealGroup className="grid w-full max-w-[1000px] grid-cols-1 items-end gap-6 md:grid-cols-3">
          {plans.map((plan, index) => {
            const popular = index === 1;
            const price = yearly ? plan.priceYearly : plan.priceMonthly;
            return (
              <div
                key={plan.name}
                style={{ "--i": index } as React.CSSProperties}
                className={`reveal-item ${
                  popular
                    ? "rounded-[22px] bg-linear-to-r from-accent-deep via-accent to-accent-lit p-[2px]"
                    : "lift-soft"
                }`}
              >
                {popular ? (
                  <p className="py-1.5 text-center text-[13px] font-medium tracking-wide text-white">
                    Most popular
                  </p>
                ) : null}
                <div
                  className={`flex h-full flex-col rounded-[20px] p-6 ${
                    popular
                      ? "bg-white"
                      : "border border-line bg-white transition-shadow duration-300 hover:shadow-[var(--shadow-float)]"
                  }`}
                >
                  <h3 className="mb-6 text-sm font-medium text-ink">{plan.name}</h3>
                  <div className="mb-1 flex items-baseline gap-1">
                    <span className="tnum text-[32px] font-semibold tracking-[-0.03em] text-ink">
                      {price === 0 ? "Free" : `€${price}`}
                    </span>
                    {price === 0 ? null : (
                      <span className="text-xs text-slate">/ month</span>
                    )}
                  </div>
                  <p className="mb-6 text-[12px] leading-relaxed text-slate">
                    {plan.body}
                  </p>
                  <ul className="mb-8 space-y-4">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-[13px] text-slate"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-accent">
                          <circle cx="12" cy="12" r="10" />
                          <path d="m9 12 2 2 4-4" />
                        </svg>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={plan.href}
                    className={`mt-auto w-full rounded-pill py-3 text-center text-sm font-medium transition-colors duration-200 ${
                      popular
                        ? "bg-accent text-white hover:bg-accent-deep"
                        : "bg-ink text-white hover:bg-black"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            );
          })}
        </RevealGroup>
        <p className="mt-6 max-w-[52ch] text-center text-[11px] leading-relaxed text-slate">
          Rates shown are variable. AER applies to balances up to €25,000 for
          the first six months on new accounts. Plan fees are billed monthly.
        </p>
      </section>

      {/* ---- FAQ ----------------------------------------------------- */}
      <section
        id="faqs"
        className="mt-24 flex flex-col items-center px-4 sm:mt-32"
      >
        <span className="rounded-pill border border-line px-4 py-1.5 text-[13px] text-ink-soft">
          FAQs
        </span>
        <h2 className="mt-5 text-center text-[clamp(2rem,1.2rem+2.9vw,3rem)] leading-[1.06] font-medium tracking-[-0.03em] text-ink">
          <WordReveal
            parts={[{ text: "Frequently asked" }, { text: "questions", serif: true }]}
          />
        </h2>
        <p className="mx-auto mt-3 max-w-md text-center text-sm text-slate">
          Everything you need to know about accounts, savings and how Debrapay
          protects your money.
        </p>
        <div className="mt-12 w-full max-w-[680px]">
          <Faq items={faqs} />
        </div>
      </section>

      {/* ---- CTA ----------------------------------------------------- */}
      <section id="cta" className="mt-24 w-full overflow-hidden px-4 sm:mt-32">
        <div className="mx-auto w-full max-w-[1080px] border-y border-dashed border-line px-6 sm:px-14">
          <div className="relative isolate -mt-8 -mb-8 flex w-full flex-col items-center justify-between gap-8 overflow-hidden border-x border-dashed border-line bg-[#f4f7fc] px-4 py-14 text-center sm:-mt-10 sm:-mb-10 sm:px-8 sm:py-20 md:flex-row md:items-center md:px-12 md:text-left">
            <img
              src="/images/photos/towers.jpg"
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 -z-20 h-full w-full object-cover"
            />
            <span aria-hidden="true" className="absolute inset-0 -z-10 bg-white/93" />
            <div className="flex flex-col items-center md:items-start">
              <span className="mb-3 inline-flex items-center gap-2 rounded-pill border border-line bg-white px-3 py-1 text-xs font-medium text-slate">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 2.8 12 8l5.2 1-5.2 1-1 5.2-1-5.2L5 9l5-1 1-5.2ZM20 2v4M22 4h-4" />
                </svg>
                Smart money management
              </span>
              <h2 className="max-w-lg text-[clamp(1.75rem,1.2rem+2.2vw,2.5rem)] leading-[1.1] font-medium tracking-[-0.03em] text-ink">
                <WordReveal
                  parts={[
                    { text: "Take complete control of your" },
                    { text: "financial future", serif: true },
                  ]}
                />
              </h2>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate">
                Join the millions of people tracking, saving and growing their
                money with Debrapay.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-3 md:items-end">
              <Link
                href="/open-account"
                className="group/btn inline-flex items-center gap-3 rounded-pill bg-ink py-2.5 pr-2 pl-5 text-sm font-medium text-white transition-colors duration-200 hover:bg-black"
              >
                <span>Get started for free</span>
                <span
                  aria-hidden="true"
                  className="flex size-6 items-center justify-center rounded-full bg-white text-ink transition-transform duration-200 ease-out-soft group-hover/btn:translate-x-0.5"
                >
                  <Arrow size={13} />
                </span>
              </Link>
              <span className="text-xs text-slate">
                Free forever plan · No credit card required
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ---- Small print --------------------------------------------- */}
      <section className="mt-20 px-4">
        <div className="mx-auto w-full max-w-[1080px] text-[11px] leading-[1.7] text-slate">
          <p>
            <sup>1</sup>4.30% AER (variable) is one of the top easy-access
            savings rates in the Portuguese market, for balances up to €25,000
            for the first six months on new accounts. Thereafter, and above
            €25,000, your plan rate applies. 18+, promotional terms and
            eligibility apply. Personal Instant Access Savings product terms
            and summary box apply.
          </p>
          <p className="mt-3">
            <sup>2</sup>Investing puts your capital at risk. The value of
            investments can go up as well as down and you may receive less than
            your original investment. Debrapay does not provide investment
            advice or personal recommendations.
          </p>
        </div>
      </section>
    </div>
  );
}

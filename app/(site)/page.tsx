"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/**
 * Home page, rebuilt against the reference page's section order and rhythm:
 * full-bleed hero, salary, awards, savings, spend, virtual cards, AI,
 * security, investing, join band, small print, plans. Copy is Debrapay's.
 */

const media = "/media/revolut";

const awards = [
  "#3 most downloaded finance app",
  "4.8 out of 5 on Trustpilot",
  "World's Best Digital Bank",
  "World's Best Banks List",
  "Best International Payments Provider 2025",
  "Customer Satisfaction — Gold",
  "Consumer Guardian Badge 2025",
  "Best Banking App 2025",
];

const plans = [
  {
    name: "Standard",
    price: "Free",
    body: "For the financial basics — everything you need for better money management in one place.",
    tone: "bg-[#141418] text-white",
  },
  {
    name: "Plus",
    price: "€5/month",
    body: "For the smart spender — better limits for spending abroad and purchase protection on an affordable paid plan.",
    tone: "bg-[#e6e6ec] text-[#1a1a1a]",
  },
  {
    name: "Premium",
    price: "€17/month",
    body: "For elevating every day — exclusive subscriptions, better savings rates, and unlimited currency exchange.",
    tone: "bg-[#d9c7a4] text-[#1a1a1a]",
  },
  {
    name: "Metal",
    price: "€25/month",
    body: "For global travellers and traders — travel insurance, enhanced limits, and subscriptions worth €3,100 a year.",
    tone: "bg-[#3b3b44] text-white",
  },
  {
    name: "Ultra",
    price: "€45/month",
    body: "For the best of Debrapay — unlimited airport lounge access, monthly global data, partner subscriptions, and cancellation cover.",
    tone: "bg-[#1b1230] text-white",
  },
];

const savingsTabs = [
  { label: "Adventure", amount: "€1,326", note: "New adventure" },
  { label: "Wedding", amount: "€8,500", note: "The big day" },
  { label: "Moving", amount: "€640", note: "Home deposit" },
];

const spendTabs = [
  { label: "Physical cards", video: `${media}/spend-1.mp4` },
  { label: "Virtual cards", video: `${media}/spend-2.mp4` },
];

function Shell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mx-auto w-full max-w-[1440px] px-5 sm:px-10 ${className}`}
    >
      {children}
    </div>
  );
}

function Pill({
  href,
  children,
  tone = "dark",
}: {
  href: string;
  children: React.ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <Link
      href={href}
      className={`inline-flex w-fit items-center rounded-full px-6 py-3 text-[15px] font-medium transition-colors duration-200 ${
        tone === "dark"
          ? "bg-[#1a1a1a] text-white hover:bg-black"
          : "bg-white text-[#1a1a1a] hover:bg-white/90"
      }`}
    >
      {children}
    </Link>
  );
}

function FeatureCopy({
  title,
  lead,
  small,
  cta,
  href,
  dark,
}: {
  title: React.ReactNode;
  lead: string;
  small?: string;
  cta: string;
  href: string;
  dark: boolean;
}) {
  return (
    <div className="relative z-10 max-w-[820px]">
      <h2 className="text-[clamp(2rem,4vw,3.25rem)] font-medium leading-[1.04] tracking-[-0.02em]">
        {title}
      </h2>
      <p className="mt-5 max-w-[720px] text-[17px] leading-[1.45] font-normal sm:text-[19px]">
        {lead}
      </p>
      {small ? (
        <p
          className={`mt-2 text-[13px] leading-[1.5] ${dark ? "text-white/65" : "text-[#555]"}`}
        >
          {small}
        </p>
      ) : null}
      <div className="mt-8">
        <Pill href={href} tone={dark ? "light" : "dark"}>
          {cta}
        </Pill>
      </div>
    </div>
  );
}

function Video({
  src,
  className = "",
}: {
  src: string;
  className?: string;
}) {
  return (
    <video
      className={className}
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
    />
  );
}

function GlassCard({
  amount,
  note,
}: {
  amount: string;
  note: string;
}) {
  return (
    <div className="flex aspect-[4/5] w-[210px] flex-col items-center justify-center rounded-[24px] border border-white/45 bg-gradient-to-b from-white/15 via-white/5 to-white/[0.02] px-4 text-center text-white shadow-[0_20px_60px_rgba(0,0,0,0.18)] backdrop-blur-[1px] sm:w-[250px]">
      <p className="text-[11px] font-medium tracking-wide text-white/85">
        {note}
      </p>
      <p className="mt-1 text-[32px] font-semibold leading-none tracking-[-0.03em] sm:text-[38px]">
        {amount}
      </p>
      <span className="mt-3 rounded-full bg-white px-4 py-1.5 text-[13px] font-medium text-[#1a1a1a]">
        Accounts
      </span>
      <div className="mt-auto flex w-full items-center justify-center gap-3 pb-1">
        {[
          <path key="plus" d="M12 5v14M5 12h14" />,
          <path key="send" d="M4 12l16-8-5 16-3-7-8-1z" />,
          <path key="card" d="M3 7h18v10H3zM3 11h18" />,
          <circle key="more" cx="5" cy="12" r="1.4" />,
          <circle key="more2" cx="12" cy="12" r="1.4" />,
          <circle key="more3" cx="19" cy="12" r="1.4" />,
        ].map((icon, i) => (
          <span
            key={i}
            className="flex size-9 items-center justify-center rounded-full bg-white/25"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {icon}
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}

function Tabs({
  items,
  active,
  onChange,
  dark,
  label,
}: {
  items: string[];
  active: number;
  onChange: (index: number) => void;
  dark: boolean;
  label: string;
}) {
  return (
    <div
      className="flex flex-wrap items-center justify-center gap-2"
      role="tablist"
      aria-label={label}
    >
      {items.map((item, i) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={i === active}
          onClick={() => onChange(i)}
          className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
            i === active
              ? dark
                ? "bg-white text-[#1a1a1a]"
                : "bg-[#1a1a1a] text-white"
              : dark
                ? "border border-white/40 text-white hover:bg-white/10"
                : "border border-[#1a1a1a]/20 text-[#1a1a1a] hover:bg-black/5"
          }`}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export default function HomePage() {
  const [savingsTab, setSavingsTab] = useState(0);
  const [spendTab, setSpendTab] = useState(0);

  return (
    <div className="home-ref bg-white text-[#1f1f1f]">
      {/* ---- Hero --------------------------------------------------- */}
      <section className="relative isolate min-h-[720px] overflow-hidden bg-[#3d82c4] sm:min-h-[800px]">
        <Image
          src={`${media}/hero-woman.png`}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <Image
          src={`${media}/hero-salary.png`}
          alt=""
          width={1080}
          height={506}
          priority
          className="absolute bottom-0 left-1/2 -z-10 hidden w-[min(1300px,150vw)] max-w-none -translate-x-1/2 sm:left-[43%] sm:block"
        />

        <Shell className="relative z-10 pt-12 sm:pt-16">
          <h1 className="max-w-[16ch] text-[clamp(2.5rem,5vw,5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-white">
            Banking &amp; Beyond
          </h1>
          <p className="mt-6 max-w-[560px] text-[17px] leading-[1.45] text-white sm:text-[19px]">
            This is your bank, redefined. Get powerful daily banking and global
            freedom. Sign up for free in a tap.
          </p>
          <div className="mt-7">
            <Pill href="/open-account" tone="dark">
              Open an account
            </Pill>
          </div>
        </Shell>

        <div className="absolute bottom-[72px] left-1/2 z-10 -translate-x-1/2 sm:left-auto sm:right-[8%] sm:translate-x-0">
          <GlassCard note="Personal" amount="€6,012" />
        </div>
      </section>

      {/* ---- Salary ------------------------------------------------- */}
      <section className="bg-white">
        <Shell className="pt-16 pb-14 sm:pt-20">
          <h2 className="text-[clamp(1.9rem,3.6vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.02em]">
            Your salary, reimagined
          </h2>
          <p className="mt-4 max-w-[700px] text-[17px] leading-[1.45] sm:text-[19px]">
            Spend smartly, send quickly, sort your salary automatically, and
            watch your savings grow — all with a Debrapay bank account.
          </p>
          <div className="mt-7">
            <Pill href="/current-account" tone="dark">
              Move your salary
            </Pill>
          </div>

          <div className="mt-10 grid max-w-[620px] grid-cols-2 gap-4">
            <div className="relative aspect-[3/4] overflow-hidden rounded-[20px] bg-[#1d1d22]">
              <Image
                src={`${media}/salary-card-2.png`}
                alt=""
                fill
                sizes="(max-width: 640px) 46vw, 300px"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[3/4] overflow-hidden rounded-[20px] bg-[#28c4c4]">
              <Image
                src={`${media}/hero-salary.png`}
                alt=""
                width={1080}
                height={506}
                style={{ width: "170%", maxWidth: "none" }}
                className="absolute bottom-0 left-1/2 -translate-x-1/2"
              />
            </div>
          </div>
        </Shell>
      </section>

      {/* ---- Customers / awards ------------------------------------- */}
      <section className="bg-white">
        <Shell className="py-14 sm:py-16">
          <h2 className="mx-auto max-w-[720px] text-center text-[17px] font-normal text-[#717173] sm:text-[19px]">
            Join 2 million customers worldwide and 1 million in Portugal
          </h2>
          <ul className="mx-auto mt-10 grid max-w-[1040px] grid-cols-2 gap-x-6 gap-y-10 text-center sm:grid-cols-4">
            {awards.map((award) => (
              <li key={award} className="flex flex-col items-center">
                <span className="flex aspect-square w-full max-w-[150px] flex-col items-center justify-center rounded-[10px] border border-[#e6e6e6] bg-[#fafafa] px-3">
                  <svg
                    width="28"
                    height="34"
                    viewBox="0 0 28 34"
                    fill="none"
                    aria-hidden="true"
                    className="text-[#2b2b2f]"
                  >
                    <circle
                      cx="14"
                      cy="13"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M10 21l-2 11 6-3 6 3-2-11"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M14 8l1.6 3.2 3.5.5-2.5 2.5.6 3.5-3.2-1.7-3.2 1.7.6-3.5-2.5-2.5 3.5-.5L14 8Z"
                      fill="currentColor"
                    />
                  </svg>
                  <span className="mt-2 text-[18px] font-semibold leading-none text-[#2b2b2f]">
                    2025
                  </span>
                </span>
                <span className="mt-3 max-w-[18ch] text-[14px] leading-[1.3] text-[#555]">
                  {award}
                </span>
              </li>
            ))}
          </ul>
        </Shell>
      </section>

      {/* ---- Savings ------------------------------------------------ */}
      <section className="relative isolate min-h-[700px] overflow-hidden bg-black text-white">
        <Image
          src={`${media}/savings-1.png`}
          alt=""
          fill
          sizes="100vw"
          className="-z-20 object-cover object-[50%_55%]"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.15)_45%,rgba(0,0,0,0.35)_100%)]" />

        <Shell className="pt-16 sm:pt-20">
          <FeatureCopy
            dark
            title="Get a market-leading rate on your savings"
            lead="Grow your money with 4.30% AER (variable) on Instant Access Savings, paid every day."
            small="Open from €1. No monthly fee. Protected up to €100,000. T&Cs apply."
            cta="Explore savings"
            href="/savings"
          />
        </Shell>

        <div className="mt-10 flex flex-col items-center pb-12">
          <GlassCard
            note={savingsTabs[savingsTab].note}
            amount={savingsTabs[savingsTab].amount}
          />
          <div className="mt-6">
            <Tabs
              dark
              label="Savings goals"
              items={savingsTabs.map((tab) => tab.label)}
              active={savingsTab}
              onChange={setSavingsTab}
            />
          </div>
        </div>
      </section>

      {/* ---- Spend -------------------------------------------------- */}
      <section className="bg-black pt-16 text-white sm:pt-20">
        <Shell>
          <FeatureCopy
            dark
            title="Elevate your spend"
            lead="Earn points on your purchases with one of our debit cards. Then redeem them for airline miles and other rewards."
            small="Some cards available on paid plans only. Fees may apply."
            cta="Start earning"
            href="/current-account"
          />
        </Shell>

        <div
          className="mt-10 w-full overflow-hidden"
          style={{ height: "clamp(320px, 42vw, 560px)" }}
        >
          <Video
            src={spendTabs[spendTab].video}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="pb-12">
          <Tabs
            dark
            label="Card type"
            items={spendTabs.map((tab) => tab.label)}
            active={spendTab}
            onChange={setSpendTab}
          />
        </div>
      </section>

      {/* ---- Go virtual --------------------------------------------- */}
      <section className="bg-black pt-4 text-white sm:pt-8">
        <Shell className="border-t border-white/10 pt-14 sm:pt-16">
          <FeatureCopy
            dark
            title="Go virtual"
            lead="Create a virtual card for subscriptions or one-off payments, add it to your wallet, and keep the real card number out of sight."
            cta="Create a card"
            href="/current-account"
          />
        </Shell>
      </section>

      {/* ---- AI ----------------------------------------------------- */}
      <section className="bg-black pt-16 text-white sm:pt-20">
        <Shell>
          <FeatureCopy
            dark
            title="Ask, and AI makes it happen"
            lead="Debrapay AI is your 24/7 personal assistant. Just open your app, swipe, and ask away."
            cta="Learn more"
            href="/help"
          />
        </Shell>
        <div
          className="mx-auto mt-8 flex max-w-[720px] justify-center overflow-hidden px-5 pb-6 sm:px-0"
          style={{ height: "clamp(380px, 42vw, 560px)" }}
        >
          <Video
            src={`${media}/air.mp4`}
            className="h-full w-auto max-w-full object-contain"
          />
        </div>
      </section>

      {/* ---- Security ----------------------------------------------- */}
      <section className="bg-white pt-16 text-[#1f1f1f] sm:pt-20">
        <Shell>
          <FeatureCopy
            dark={false}
            title="Your money’s safe space"
            lead="With Debrapay Secure, you’re entering the new era of money security — where your bank account has 24/7 protection through proactive, purpose-built defences and a team of specialists."
            cta="Learn more"
            href="/help"
          />
        </Shell>
        <div
          className="mx-auto mt-8 flex max-w-[620px] justify-center overflow-hidden px-5 pb-6 sm:px-0"
          style={{ height: "clamp(320px, 36vw, 480px)" }}
        >
          <Video
            src={`${media}/secure.mp4`}
            className="h-full w-auto max-w-full object-contain"
          />
        </div>
      </section>

      {/* ---- Investing ---------------------------------------------- */}
      <section className="bg-black pt-16 text-white sm:pt-20">
        <Shell>
          <FeatureCopy
            dark
            title="Explore 5,000+ stocks and ETFs"
            lead="From Apple to Zoom, invest in some of the biggest and most influential companies in the world, commission-free within your monthly allowance."
            small="Other fees may apply. Capital at risk."
            cta="Try it out"
            href="/investments"
          />
        </Shell>
        <div
          className="mx-auto mt-8 w-full max-w-[1100px] overflow-hidden"
          style={{ height: "clamp(320px, 34vw, 420px)" }}
        >
          <Image
            src={`${media}/stocks-poster.png`}
            alt=""
            width={750}
            height={776}
            sizes="(max-width: 1100px) 100vw, 1100px"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* ---- Join --------------------------------------------------- */}
      <section className="bg-black text-white">
        <Shell className="flex flex-col gap-5 border-t border-white/10 py-10 sm:flex-row sm:items-center sm:justify-between sm:py-12">
          <h2 className="text-[clamp(1.5rem,3vw,2rem)] font-medium tracking-[-0.02em]">
            Join the 2 million using Debrapay
          </h2>
          <Pill href="/open-account" tone="light">
            Open an account
          </Pill>
        </Shell>
      </section>

      {/* ---- Small print -------------------------------------------- */}
      <section className="bg-white">
        <Shell className="py-10 text-[11px] leading-[1.55] text-[#555]">
          <p>
            <sup>1</sup>Source: one of the top easy-access savings rates in the
            Portuguese market for balances up to €25,000, correct as of
            02/11/2026, publicly available data. 4.30% AER (variable) for new
            customers, on balances up to €25,000 for 6 months. Thereafter, and
            on balances over €25,000, the plan rate applies. 18+, promotional
            terms and eligibility apply. Personal Instant Access Savings
            product terms and summary box apply.
          </p>
          <p className="mt-4">
            <sup>2</sup>Investing puts your capital at risk. The value of
            investments can go up as well as down and you may receive less than
            your original investment. Past performance and forecasts are not
            reliable indicators of future results. Currency rate fluctuations
            can adversely impact the overall returns on your original
            investment. Debrapay does not provide investment advice or personal
            recommendations.
          </p>
        </Shell>
      </section>

      {/* ---- Plans -------------------------------------------------- */}
      <section className="bg-white pb-20 pt-6">
        <Shell>
          <h2 className="text-[clamp(1.6rem,3vw,2.25rem)] font-medium tracking-[-0.02em]">
            Choose your plan
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {plans.map((plan) => (
              <li key={plan.name}>
                <Link
                  href="/premium"
                  className="group flex h-full flex-col rounded-[18px] border border-[#e8e8ec] p-4 transition-colors hover:border-[#c9c9cf]"
                >
                  <span
                    className={`relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-[12px] p-4 ${plan.tone}`}
                  >
                    <span className="text-[13px] font-semibold tracking-[-0.01em]">
                      {plan.name}
                    </span>
                    <span className="text-[11px] font-medium opacity-60">
                      debrapay
                    </span>
                  </span>
                  <span className="mt-4 block text-[19px] font-medium">
                    {plan.name}
                  </span>
                  <span className="mt-1 block text-[15px] font-medium text-[#555]">
                    {plan.price}
                  </span>
                  <span className="mt-3 block flex-1 text-[13px] leading-[1.5] text-[#6b6b70]">
                    {plan.body}
                  </span>
                  <span className="mt-5 text-[13px] font-medium text-[#1a1a1a] underline-offset-4 group-hover:underline">
                    Learn more
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Shell>
      </section>
    </div>
  );
}

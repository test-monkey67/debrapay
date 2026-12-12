"use client";

import { useEffect, useState } from "react";

/**
 * Markets: the numbers a bank puts on its front page.
 *
 * The prices come from `/api/markets`, which reads two free services on
 * the server and caches them for a minute. This component never talks to
 * a third party and holds no key. When a row has no price the cell shows a
 * dash, because a made-up figure is worse than an empty one.
 */

type Stock = {
  symbol: string;
  name: string;
  domain: string;
  price: number | null;
  change: number | null;
  currency: string;
};

type Rate = {
  code: string;
  name: string;
  flag: string;
  rate: number | null;
  inverse: number | null;
};

type Payload = { asOf: string; stocks: Stock[]; rates: Rate[] };

const money = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function Brand({ domain, name }: { domain: string; name: string }) {
  const [broken, setBroken] = useState(false);

  if (broken) {
    return (
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-lifted text-[10px] font-semibold text-ink-soft">
        {name.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
      alt=""
      width={28}
      height={28}
      loading="lazy"
      decoding="async"
      onError={() => setBroken(true)}
      className="size-7 shrink-0 rounded-full bg-white object-contain"
    />
  );
}

function Change({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="tnum text-[12px] text-slate">—</span>;
  }
  const up = value >= 0;
  return (
    <span
      className={`tnum inline-flex items-center gap-1 text-[12px] font-medium ${
        up ? "text-emerald-600" : "text-red-500"
      }`}
    >
      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
        <path
          d={up ? "M4 1l3 6H1z" : "M4 7L1 1h6z"}
          fill="currentColor"
        />
      </svg>
      {up ? "+" : ""}
      {value.toFixed(2)}%
    </span>
  );
}

export function MarketsPanel() {
  const [data, setData] = useState<Payload | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/markets")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("bad"))))
      .then((body: Payload) => {
        if (live) setData(body);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const stamps = data?.asOf
    ? new Date(data.asOf).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className={`grid gap-5 transition-opacity duration-500 lg:grid-cols-[1.25fr_1fr] ${
        data ? "opacity-100" : "opacity-70"
      }`}
    >
      {/* Shares */}
      <div className="overflow-hidden rounded-[22px] border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7">
          <div>
            <h3 className="text-sm font-medium text-ink">Stock prices</h3>
            <p className="mt-0.5 text-[11px] text-slate">
              {stamps ? `Delayed quotes, updated ${stamps}` : "Delayed quotes"}
            </p>
          </div>
          <span className="rounded-pill border border-line px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-slate uppercase">
            Live feed
          </span>
        </div>

        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Latest share prices for well-known companies
          </caption>
          <thead>
            <tr className="text-[10px] tracking-[0.09em] text-slate uppercase">
              <th scope="col" className="px-5 py-2.5 font-medium sm:px-7">
                Company
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">
                Price
              </th>
              <th scope="col" className="px-5 py-2.5 text-right font-medium sm:px-7">
                Change
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(data?.stocks ?? placeholderStocks).map((stock) => (
              <tr
                key={stock.symbol}
                className="transition-colors duration-200 hover:bg-lifted/60"
              >
                <th scope="row" className="px-5 py-3 font-normal sm:px-7">
                  <span className="flex items-center gap-3">
                    <Brand domain={stock.domain} name={stock.name} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {stock.name}
                      </span>
                      <span className="block text-[10px] tracking-[0.04em] text-slate">
                        {stock.symbol}
                      </span>
                    </span>
                  </span>
                </th>
                <td className="tnum px-3 py-3 text-right text-[13px] text-ink">
                  {stock.price === null ? (
                    "—"
                  ) : (
                    <>
                      <span className="text-[10px] text-slate">
                        {stock.currency}{" "}
                      </span>
                      {money.format(stock.price)}
                    </>
                  )}
                </td>
                <td className="px-5 py-3 text-right sm:px-7">
                  <Change value={stock.change} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Exchange rates */}
      <div className="overflow-hidden rounded-[22px] border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-sm font-medium text-ink">Exchange rates</h3>
            <p className="mt-0.5 text-[11px] text-slate">
              ECB reference rate, one euro
            </p>
          </div>
          <span className="rounded-pill border border-line px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-slate uppercase">
            Daily
          </span>
        </div>

        <ul className="divide-y divide-line">
          {(data?.rates ?? placeholderRates).map((rate) => (
            <li
              key={rate.code}
              className="flex items-center justify-between gap-4 px-5 py-3 transition-colors duration-200 hover:bg-lifted/60 sm:px-6"
            >
              <span className="flex min-w-0 items-center gap-3">
                <img
                  src={`https://flagcdn.com/w40/${rate.flag}.png`}
                  alt=""
                  width={28}
                  height={21}
                  loading="lazy"
                  decoding="async"
                  className="h-[21px] w-7 shrink-0 rounded-[3px] object-cover ring-1 ring-ink/10"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-ink">
                    EUR / {rate.code}
                  </span>
                  <span className="block truncate text-[11px] text-slate">
                    {rate.name}
                  </span>
                </span>
              </span>
              <span className="tnum shrink-0 text-right text-[13px] text-ink">
                {rate.rate === null ? "—" : rate.rate.toFixed(4)}
                {rate.inverse === null ? null : (
                  <span className="block text-[10px] text-slate">
                    1 {rate.code} = {rate.inverse.toFixed(4)} EUR
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {failed ? (
        <p className="text-[11px] text-slate lg:col-span-2">
          The market feed could not be reached. Prices will return on the next
          load.
        </p>
      ) : null}
    </div>
  );
}

/* The table's shape before its first row arrives, so the section does not
   jump when the feed answers. */
const placeholderStocks: Stock[] = [
  { symbol: "AAPL", name: "Apple", domain: "apple.com", price: null, change: null, currency: "USD" },
  { symbol: "MSFT", name: "Microsoft", domain: "microsoft.com", price: null, change: null, currency: "USD" },
  { symbol: "NVDA", name: "NVIDIA", domain: "nvidia.com", price: null, change: null, currency: "USD" },
  { symbol: "AMZN", name: "Amazon", domain: "amazon.com", price: null, change: null, currency: "USD" },
  { symbol: "SAP.DE", name: "SAP", domain: "sap.com", price: null, change: null, currency: "EUR" },
  { symbol: "ASML.AS", name: "ASML", domain: "asml.com", price: null, change: null, currency: "EUR" },
  { symbol: "MC.PA", name: "LVMH", domain: "lvmh.com", price: null, change: null, currency: "EUR" },
  { symbol: "TSLA", name: "Tesla", domain: "tesla.com", price: null, change: null, currency: "USD" },
];

const placeholderRates: Rate[] = [
  { code: "USD", name: "US dollar", flag: "us", rate: null, inverse: null },
  { code: "GBP", name: "Pound sterling", flag: "gb", rate: null, inverse: null },
  { code: "CHF", name: "Swiss franc", flag: "ch", rate: null, inverse: null },
  { code: "JPY", name: "Japanese yen", flag: "jp", rate: null, inverse: null },
  { code: "SEK", name: "Swedish krona", flag: "se", rate: null, inverse: null },
  { code: "PLN", name: "Polish złoty", flag: "pl", rate: null, inverse: null },
  { code: "BRL", name: "Brazilian real", flag: "br", rate: null, inverse: null },
];

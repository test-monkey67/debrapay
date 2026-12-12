import { NextResponse } from "next/server";

/**
 * The one place the public site asks the outside world for a number.
 *
 * Two free sources, both key-less, both read on the server so the browser
 * never talks to them and no credential sits in the page:
 *
 * - Frankfurter serves the European Central Bank's daily reference rates.
 * - Yahoo's chart endpoint serves the last price and the previous close
 *   for one symbol per call, which is all the table draws.
 *
 * Everything is cached for a minute. When a source is down the response
 * says so per row instead of inventing a price, and the page draws a dash.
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

const STOCKS = [
  { symbol: "AAPL", name: "Apple", domain: "apple.com" },
  { symbol: "MSFT", name: "Microsoft", domain: "microsoft.com" },
  { symbol: "NVDA", name: "NVIDIA", domain: "nvidia.com" },
  { symbol: "AMZN", name: "Amazon", domain: "amazon.com" },
  { symbol: "SAP.DE", name: "SAP", domain: "sap.com" },
  { symbol: "ASML.AS", name: "ASML", domain: "asml.com" },
  { symbol: "MC.PA", name: "LVMH", domain: "lvmh.com" },
  { symbol: "TSLA", name: "Tesla", domain: "tesla.com" },
];

const RATES = [
  { code: "USD", name: "US dollar", flag: "us" },
  { code: "GBP", name: "Pound sterling", flag: "gb" },
  { code: "CHF", name: "Swiss franc", flag: "ch" },
  { code: "JPY", name: "Japanese yen", flag: "jp" },
  { code: "SEK", name: "Swedish krona", flag: "se" },
  { code: "PLN", name: "Polish złoty", flag: "pl" },
  { code: "BRL", name: "Brazilian real", flag: "br" },
];

export const revalidate = 60;

async function quote(entry: (typeof STOCKS)[number]): Promise<Stock> {
  const empty: Stock = {
    ...entry,
    price: null,
    change: null,
    currency: "USD",
  };
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        entry.symbol,
      )}?range=1d&interval=1d`,
      {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; Debrapay/1.0)" },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!res.ok) return empty;
    const body = await res.json();
    const meta = body?.chart?.result?.[0]?.meta;
    const price = Number(meta?.regularMarketPrice);
    const previous = Number(meta?.chartPreviousClose ?? meta?.previousClose);
    if (!Number.isFinite(price)) return empty;
    return {
      ...entry,
      price,
      change:
        Number.isFinite(previous) && previous > 0
          ? ((price - previous) / previous) * 100
          : null,
      currency: typeof meta?.currency === "string" ? meta.currency : "USD",
    };
  } catch {
    return empty;
  }
}

async function rates(): Promise<Rate[]> {
  const blank: Rate[] = RATES.map((entry) => ({
    ...entry,
    rate: null,
    inverse: null,
  }));
  try {
    const res = await fetch(
      "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=" +
        RATES.map((entry) => entry.code).join(","),
      { next: { revalidate: 60 }, signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return blank;
    const body = await res.json();
    const found = (body?.rates ?? {}) as Record<string, number>;
    return RATES.map((entry) => {
      const rate = Number(found[entry.code]);
      return {
        ...entry,
        rate: Number.isFinite(rate) ? rate : null,
        inverse: Number.isFinite(rate) && rate > 0 ? 1 / rate : null,
      };
    });
  } catch {
    return blank;
  }
}

export async function GET() {
  const [stocks, exchanges] = await Promise.all([
    Promise.all(STOCKS.map(quote)),
    rates(),
  ]);

  return NextResponse.json(
    {
      asOf: new Date().toISOString(),
      stocks,
      rates: exchanges,
    },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } },
  );
}

import type { Metadata } from "next";
import Script from "next/script";
import { Instrument_Serif, Manrope } from "next/font/google";
import { SkipLink } from "@/components/skip-link";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  // The variable face carries every weight the site uses, from the body
  // at 500 to the display headings at 800.
  variable: "--font-manrope",
  display: "swap",
});

/* One italic serif, used for a word or two inside a headline. Its
   contrast with Manrope is the whole point, so nothing else uses it. */
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-instrument",
  display: "swap",
});

/**
 * The origin every absolute URL in the metadata is resolved against, the
 * share card included. Next builds `og:image` by hanging the generated
 * /opengraph-image route off this, so whatever sits here is the domain a
 * scraper goes to.
 *
 * A preview deployment points at itself, so a link pasted out of one
 * shows that build's card rather than production's. Everything else,
 * local included, points at production.
 */
const PRODUCTION_ORIGIN = "https://debrapay.com";

const siteUrl =
  process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : PRODUCTION_ORIGIN;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Debrapay: banking that stays out of your way",
    template: "%s | Debrapay",
  },
  description:
    "Debrapay is a bank built for how people actually handle money: a current account with no monthly fee, savings at 4.30% AER, and support answered by a person, in writing, from the Help centre.",
  openGraph: {
    title: "Debrapay: banking that stays out of your way",
    description:
      "A current account with no monthly fee, savings at 4.30% AER, and support answered by a person, in writing, from the Help centre.",
    url: siteUrl,
    siteName: "Debrapay",
    type: "website",
    locale: "pt_PT",
  },
  /* The card itself comes from app/opengraph-image.tsx; this only says
     how to frame it. */
  twitter: {
    card: "summary_large_image",
    title: "Debrapay: banking that stays out of your way",
    description:
      "A current account with no monthly fee, savings at 4.30% AER, and support answered by a person, in writing, from the Help centre.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    /* Next 16 no longer drops smooth scrolling for the length of a route
       change on its own. */
    <html
      lang="en"
      className={`${manrope.variable} ${instrument.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-dvh antialiased">
        <SkipLink />
        {/* Each route group brings its own chrome: the marketing header and
            footer, the sign-in frame, or the online banking shell. */}
        {children}
        {/* The support chat. The key is set before the loader runs, and the
            loader itself waits until the page is interactive, so the first
            paint does not wait on a third party. */}
        <Script id="smartsupp-settings" strategy="beforeInteractive">
          {`var _smartsupp = _smartsupp || {};
_smartsupp.key = 'd45e9a8840b6392f9ff4521a9959b667440e5fe6';`}
        </Script>
        <Script
          id="smartsupp-loader"
          src="https://www.smartsuppchat.com/loader.js?"
          strategy="afterInteractive"
        />
        <noscript>
          Powered by{" "}
          <a href="https://www.smartsupp.com" target="_blank" rel="noreferrer">
            Smartsupp
          </a>
        </noscript>
      </body>
    </html>
  );
}

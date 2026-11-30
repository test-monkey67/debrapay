import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { LocaleWidget } from "@/components/locale-widget";
import { SkipLink } from "@/components/skip-link";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  // Omitting `weight` loads DM Sans as a true variable font, so the
  // half-step body weight (450) interpolates instead of rounding to 400.
  axes: ["opsz"],
  variable: "--font-dm-sans",
  display: "swap",
});

/**
 * The origin every absolute URL in the metadata is resolved against, the
 * share card included. Next builds `og:image` by hanging the generated
 * /opengraph-image route off this, so whatever sits here is the domain a
 * scraper goes to: a placeholder is a card that exists, renders, and is
 * never fetched, and WhatsApp falls back to a bare text preview.
 *
 * A preview deployment points at itself, so a link pasted out of one
 * shows that build's card rather than production's. Everything else,
 * local included, points at production: a dev machine has no public URL
 * worth advertising, and a card resolved from the live site beats no
 * card at all.
 */
const PRODUCTION_ORIGIN = "https://caixadecredito.vercel.app";

const siteUrl =
  process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : PRODUCTION_ORIGIN;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Caixa de Crédito: banking that stays out of your way",
    template: "%s | Caixa de Crédito",
  },
  description:
    "Caixa de Crédito is a bank built for how people actually handle money: a current account with no monthly fee, savings at 4.30% AER, and support answered by a person, in writing, from the Help centre.",
  openGraph: {
    title: "Caixa de Crédito: banking that stays out of your way",
    description:
      "A current account with no monthly fee, savings at 4.30% AER, and support answered by a person, in writing, from the Help centre.",
    type: "website",
    locale: "pt_PT",
    siteName: "Caixa de Crédito",
  },
  /* The card itself comes from app/opengraph-image.tsx; this only says
     how to frame it. Without `summary_large_image` the image is cropped
     into a small square thumbnail beside the text instead of running the
     full width of the post. */
  twitter: {
    card: "summary_large_image",
    title: "Caixa de Crédito: banking that stays out of your way",
    description:
      "A current account with no monthly fee, savings at 4.30% AER, and support answered by a person, in writing, from the Help centre.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    /* Next 16 no longer drops smooth scrolling for the length of a route
       change on its own. Without the attribute every move between banking
       screens would glide back to the top instead of arriving there, which
       reads as the app being slow rather than the page being long. */
    <html
      lang="en"
      className={dmSans.variable}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-dvh antialiased">
        <SkipLink />
        {/* Each route group brings its own chrome: the marketing header and
            footer, the sign-in frame, or the online banking shell. */}
        {children}
        {/* One language switch for the whole product, mounted here so it is
            on the public pages and inside online banking alike. */}
        <LocaleWidget />
      </body>
    </html>
  );
}

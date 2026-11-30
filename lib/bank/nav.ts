import {
  Banknote,
  Bell,
  Bitcoin,
  Coins,
  CreditCard,
  FileText,
  House,
  PiggyBank,
  ReceiptText,
  Send,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "@/lib/i18n/messages";

export type AppNavItem = {
  /** A key into the catalogue, not the words themselves: the rail is in
   *  Portuguese, and this file is not the place to decide that. */
  key: MessageKey;
  href: string;
  icon: LucideIcon;
  /** A plainer label for the phone's dock, where a slot is only a few
   *  characters wide. Read by the tab bar alone. */
  shortKey?: MessageKey;
  /** shortcut: English only. The palette matches on this and on the
   *  translated label, so a Portuguese speaker finds a screen by its
   *  Portuguese name but not by a Portuguese synonym. Translate these
   *  when the palette is next touched. */
  keywords?: string;
};

/**
 * The rail, the phone tab bar, the "More" sheet and the command palette
 * all read from here. The rail carries icons because it collapses to them
 * and because they are how a frequent visitor finds things without
 * reading; the screens themselves mostly do not.
 *
 * The order is the order money moves, then the things that hold it, then
 * the record of what happened: the three ways it leaves or arrives
 * (send, add, withdraw) sit together because someone looking for one of
 * them is looking for one of the three, and transactions and statements
 * sit together because they are the same question over different lengths
 * of time. Anything that is a setting rather than a thing to look at is
 * below the line.
 *
 * Scheduled payments are deliberately not here. Setting one up happens on
 * the Send screen, and changing one happens from the "Next two weeks"
 * panel on Home, which is the only page that ever asks the question. A
 * rail entry would be a page most people visit twice a year.
 */
export const primaryNav: AppNavItem[] = [
  {
    key: "nav.home",
    href: "/banking",
    icon: House,
    keywords: "overview balance dashboard",
  },
  {
    key: "nav.sendMoney",
    shortKey: "nav.sendShort",
    href: "/banking/send",
    icon: Send,
    keywords: "pay someone transfer sepa payment new payee iban",
  },
  {
    key: "nav.addMoney",
    href: "/banking/add-money",
    icon: Wallet,
    keywords: "deposit cheque pay in top up receive bank transfer details iban",
  },
  {
    key: "nav.crypto",
    shortKey: "nav.cryptoShort",
    href: "/banking/crypto",
    icon: Bitcoin,
    keywords: "bitcoin usdt coin deposit wallet address transaction",
  },
  {
    key: "nav.withdraw",
    href: "/banking/withdraw",
    icon: Banknote,
    keywords: "cash machine atm pin take out",
  },
  {
    key: "nav.cards",
    href: "/banking/cards",
    icon: CreditCard,
    keywords: "freeze pin lost stolen controls",
  },
  {
    key: "nav.savings",
    href: "/banking/savings",
    icon: PiggyBank,
    keywords: "pots fixed saver interest",
  },
  {
    key: "nav.currency",
    href: "/banking/currency",
    icon: Coins,
    keywords: "exchange convert rate usd dollars foreign balances",
  },
  {
    key: "nav.transactions",
    href: "/banking/transactions",
    icon: ReceiptText,
    keywords: "spending history search statement line",
  },
  {
    key: "nav.statements",
    href: "/banking/statements",
    icon: FileText,
    keywords: "pdf download monthly",
  },
];

export const secondaryNav: AppNavItem[] = [
  {
    key: "nav.notifications",
    href: "/banking/notifications",
    icon: Bell,
    keywords: "alerts inbox",
  },
  {
    key: "nav.settings",
    href: "/banking/settings",
    icon: Settings,
    keywords: "profile security password preferences",
  },
];

/**
 * The three that earn a place on the phone's tab bar, named rather than
 * counted so reordering the rail cannot quietly reshuffle them. With
 * "More" beside them the dock holds four, which is as many as it takes
 * before the slots press the labels against their icons. It is the close
 * hand: the balance you opened the app for, the way money leaves, and what
 * you are putting aside. Adding money, taking it out, and the record of
 * where it went are things you do sitting down, so they live under
 * "More" — which is also where anything the dock displaces ends up, since
 * the sheet lists whatever is not on the bar.
 *
 * The bar reads a `shortLabel` where an entry has one; the full names stay
 * for the rail and the sheet, which have the room for them.
 */
export const tabNav = ["/banking", "/banking/send", "/banking/savings"].map(
  (href) => primaryNav.find((item) => item.href === href)!,
);

/** The longest matching prefix wins, so a nested screen still lights its parent. */
export function activeHref(
  pathname: string,
  items: AppNavItem[] = [...primaryNav, ...secondaryNav],
) {
  if (pathname === "/banking") return "/banking";
  return items
    .filter(
      (item) =>
        item.href !== "/banking" &&
        (pathname === item.href || pathname.startsWith(`${item.href}/`)),
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

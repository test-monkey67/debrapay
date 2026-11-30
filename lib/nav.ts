import type { MessageKey } from "@/lib/i18n/messages";

export type NavLink = {
  /** A key into the catalogue. See `lib/i18n/messages.ts`. */
  key: MessageKey;
  href: string;
  descKey?: MessageKey;
};

export type NavGroup = {
  key: MessageKey;
  /** Rendered as a mega-menu column heading. */
  columns: {
    key: MessageKey;
    links: NavLink[];
  }[];
};

/**
 * Single source of truth for the header mega-menu and the footer sitemap.
 * Personal and Business overview pages are intentionally not built yet,
 * their dropdown entries point at the individual product pages instead.
 *
 * The words live in the catalogue rather than here, so a new language is
 * a new column of that file and never a second copy of this one.
 */
export const personal: NavGroup = {
  key: "site.nav.personal",
  columns: [
    {
      key: "site.nav.everyday",
      links: [
        {
          key: "site.nav.currentAccount",
          href: "/current-account",
          descKey: "site.nav.currentAccountDesc",
        },
        {
          key: "site.nav.jointAccounts",
          href: "/joint-accounts",
          descKey: "site.nav.jointAccountsDesc",
        },
        {
          key: "site.nav.premium",
          href: "/premium",
          descKey: "site.nav.premiumDesc",
        },
      ],
    },
    {
      key: "site.nav.grow",
      links: [
        {
          key: "site.nav.savings",
          href: "/savings",
          descKey: "site.nav.savingsDesc",
        },
        {
          key: "site.nav.investments",
          href: "/investments",
          descKey: "site.nav.investmentsDesc",
        },
      ],
    },
    {
      key: "site.nav.borrow",
      links: [
        {
          key: "site.nav.loans",
          href: "/loans",
          descKey: "site.nav.loansDesc",
        },
      ],
    },
  ],
};

export const business: NavGroup = {
  key: "site.nav.business",
  columns: [
    {
      key: "site.nav.accounts",
      links: [
        {
          key: "site.nav.businessAccount",
          href: "/business-account",
          descKey: "site.nav.businessAccountDesc",
        },
      ],
    },
    {
      key: "site.nav.support",
      links: [
        {
          key: "site.helpCentre",
          href: "/help",
          descKey: "site.nav.helpCentreDesc",
        },
      ],
    },
  ],
};

export const navGroups: NavGroup[] = [personal, business];

export const flatLinks: NavLink[] = navGroups.flatMap((group) =>
  group.columns.flatMap((column) => column.links),
);

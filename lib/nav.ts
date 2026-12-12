import type { MessageKey } from "@/lib/i18n/messages";

export type NavLink = {
  /** A key into the catalogue. See `lib/i18n/messages.ts`. */
  key: MessageKey;
  href: string;
  descKey?: MessageKey;
  /** A small photograph for the menu row, treated in the brand's blue. */
  image?: string;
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
          image: "/images/photos/handshake.jpg",
        },
        {
          key: "site.nav.jointAccounts",
          href: "/joint-accounts",
          descKey: "site.nav.jointAccountsDesc",
          image: "/images/photos/team-table.jpg",
        },
        {
          key: "site.nav.premium",
          href: "/premium",
          descKey: "site.nav.premiumDesc",
          image: "/images/photos/advisor.jpg",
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
          image: "/images/photos/whiteboard.jpg",
        },
        {
          key: "site.nav.investments",
          href: "/investments",
          descKey: "site.nav.investmentsDesc",
          image: "/images/photos/towers.jpg",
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
          image: "/images/photos/desk-phone.jpg",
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
          image: "/images/photos/office-interior.jpg",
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
          image: "/images/photos/support-phone.jpg",
        },
      ],
    },
  ],
};

export const navGroups: NavGroup[] = [personal, business];

export const flatLinks: NavLink[] = navGroups.flatMap((group) =>
  group.columns.flatMap((column) => column.links),
);

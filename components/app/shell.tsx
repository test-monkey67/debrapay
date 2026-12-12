"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Bell,
  EllipsisVertical,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  Search,
  Send,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { api, SESSION_EXPIRED_EVENT, setAccessToken } from "@/lib/bank/client";
import { initials } from "@/lib/bank/format";
import {
  clearCache,
  useMe,
  usePreferences,
  useUnreadCount,
} from "@/lib/bank/hooks";
import { activeHref, primaryNav, secondaryNav, tabNav } from "@/lib/bank/nav";
import { adoptProfileLocale, useT } from "@/lib/i18n";
import { Wordmark } from "@/components/wordmark";
import { AuthoriseProvider } from "./authorise";
import { CommandPalette } from "./command-palette";
import { ConfirmProvider, Sheet } from "./overlay";
import { ToastProvider } from "./toast";
import { ActionLink, Skeleton } from "./ui";

/**
 * Online banking's frame.
 *
 * On a desk: a rail of lifted paper floating off the left edge, and a
 * slim pill across the top for the things you reach for from anywhere
 * (search, notifications, you). On a phone: a pill carrying only the
 * name of the bank, your notifications and a menu holding the rest, and
 * a floating pill of tabs at the thumb. Both keep the marketing site's
 * rule that chrome floats and never docks flush to an edge.
 *
 * The shell owns the session. It asks who you are before it draws
 * anything with money in it, and sends you to sign in if the answer is
 * that you are nobody.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthoriseProvider>
          <Session>{children}</Session>
        </AuthoriseProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}

function Session({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: me, error } = useMe();
  const { data: prefs } = usePreferences();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const toLogin = useCallback(() => {
    router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [router, pathname]);

  useEffect(() => {
    if (error && (error as { status?: number }).status === 401) toLogin();
  }, [error, toLogin]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, toLogin);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, toLogin);
  }, [toLogin]);

  // The language saved on the account follows the customer to a new
  // device. A choice made in this browser wins, so signing in never
  // overrides the switcher under their hand.
  useEffect(() => {
    adoptProfileLocale((prefs as { locale?: unknown } | undefined)?.locale);
  }, [prefs]);

  // And a choice made here is written back to the account, best effort:
  // an older service that does not know the field answers 4xx, which is
  // not a reason to undo a switch that already happened locally.
  useEffect(() => {
    const onLocale = (event: Event) => {
      const locale = (event as CustomEvent<string>).detail;
      api.patch("/v1/me/preferences", { locale }).catch(() => {});
    };
    window.addEventListener("cdc:locale", onLocale);
    return () => window.removeEventListener("cdc:locale", onLocale);
  }, []);

  // ⌘K / Ctrl+K from anywhere. Not while typing a code or an amount,
  // where K is not a shortcut, it is a letter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Nothing overlaying the page survives a route change
  useEffect(() => {
    setMoreOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  const hidden = Boolean(prefs?.hideBalances);

  return (
    /* `home-ref` carries the marketing site's type: Manrope, set once on
       the body. Online banking inherits it here so the dashboard reads in
       the same face as the landing page. The marketing page's italic
       serif accents (`.serif`) are not used here. */
    <div data-hide-balances={hidden} className="home-ref min-h-dvh">
      <Rail
        name={me ? `${me.preferredName ?? me.firstName} ${me.lastName}` : null}
        email={me?.email}
      />

      <div className="lg:ps-[17.5rem]">
        <TopBar
          name={me ? `${me.firstName} ${me.lastName}` : null}
          onSearch={() => setPaletteOpen(true)}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((open) => !open)}
          onCloseMenu={() => setMenuOpen(false)}
        />
        <main
          id="main"
          key={pathname}
          className="screen mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 pt-8 pb-32 sm:gap-8 sm:px-8 sm:pt-10 lg:ps-20 lg:pb-16"
        >
          {me ? children : <ScreenSkeleton />}
        </main>
      </div>

      <TabBar onMore={() => setMoreOpen(true)} moreOpen={moreOpen} />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}

function ScreenSkeleton() {
  const t = useT();
  return (
    <div aria-busy="true" aria-label={t("shell.loading")} className="flex flex-col gap-6">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-10 w-72 max-w-full" />
      <Skeleton className="h-56 w-full rounded-card" />
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-64 rounded-card" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    </div>
  );
}

/* =========================================================================
   Rail
   ========================================================================= */

function Rail({ name, email }: { name: string | null; email?: string }) {
  const t = useT();
  const pathname = usePathname();
  const current = activeHref(pathname);
  const listRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ y: number; h: number } | null>(null);
  const { data: unread } = useUnreadCount();
  const signOut = useSignOut();

  // Measured, not computed: the groups have different gaps between them
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const el = list.querySelector<HTMLElement>('[aria-current="page"]');
      setThumb(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [current]);

  const badge = (href: string) => {
    if (href === "/banking/notifications" && unread?.count) return unread.count;
    return 0;
  };

  return (
    <aside
      aria-label={t("shell.onlineBanking")}
      className="fixed top-4 bottom-4 start-4 z-40 hidden w-[16.5rem] flex-col rounded-card border border-line bg-canvas px-4 py-6 shadow-[var(--shadow-float)] lg:flex"
    >
      <div className="flex items-center justify-between px-3">
        <Wordmark
          href="/banking"
          label={t("shell.homeAria")}
          className="px-1"
          imgClassName="h-[24px] w-auto"
        />
      </div>

      <nav className="mt-8 flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div ref={listRef} className="relative flex flex-col">
          {/* One marker travelling between items; see `.rail-thumb` */}
          <span
            aria-hidden="true"
            data-ready={thumb !== null}
            style={
              {
                "--rail-y": `${thumb?.y ?? 0}px`,
                "--rail-h": `${thumb?.h ?? 0}px`,
              } as CSSProperties
            }
            className="rail-thumb"
          />
          {primaryNav.map((item) => (
            <RailLink
              key={item.href}
              item={item}
              current={current === item.href}
            />
          ))}
          <span aria-hidden="true" className="mx-3 my-4 h-px bg-line" />
          {secondaryNav.map((item) => (
            <RailLink
              key={item.href}
              item={item}
              current={current === item.href}
              badge={badge(item.href)}
            />
          ))}
        </div>
      </nav>

      <ActionLink
        href="/banking/send"
        className="mt-4 w-full"
        icon={<Send aria-hidden="true" className="size-4" strokeWidth={1.75} />}
      >
        {t("nav.sendMoney")}
      </ActionLink>

      <div className="mt-5 flex items-center gap-3 border-t border-line px-2 pt-5">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-canvas"
        >
          {name ? initials(name) : ""}
        </span>
        <div className="min-w-0 flex-1">
          {name ? (
            <p className="truncate text-sm font-medium">{name}</p>
          ) : (
            <Skeleton className="h-3.5 w-28" />
          )}
          {email ? (
            <p className="truncate text-[0.8125rem] text-slate">{email}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={signOut}
          aria-label={t("shell.signOut")}
          title={t("shell.signOut")}
          className="tap -mr-2 inline-flex items-center justify-center rounded-full text-slate transition-colors duration-200 hover:bg-canvas hover:text-alert"
        >
          <LogOut
            aria-hidden="true"
            className="size-[18px]"
            strokeWidth={1.75}
          />
        </button>
      </div>
    </aside>
  );
}

function RailLink({
  item,
  current,
  badge = 0,
}: {
  item: (typeof primaryNav)[number];
  current: boolean;
  badge?: number;
}) {
  const t = useT();
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      className={`group relative flex min-h-11 items-center gap-3 rounded-pill px-4 font-medium tracking-[-0.015em] transition-colors duration-200 ${
        current ? "text-canvas" : "text-ink-soft hover:text-ink"
      }`}
    >
      <Icon
        aria-hidden="true"
        className={`size-[18px] shrink-0 transition-transform duration-200 ease-out-soft ${current ? "" : "group-hover:-translate-y-px"}`}
        strokeWidth={1.75}
      />
      <span className="flex-1">{t(item.key)}</span>
      {badge ? (
        <span
          className={`badge-pop tnum min-w-5 rounded-pill px-1.5 text-center text-xs leading-5 font-medium ${current ? "bg-accent text-canvas" : "bg-ink text-canvas"}`}
        >
          {badge > 9 ? "9+" : badge}
          <span className="sr-only"> {t("shell.unread")}</span>
        </span>
      ) : null}
    </Link>
  );
}

/* =========================================================================
   Top bar
   ========================================================================= */

function TopBar({
  name,
  onSearch,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
}: {
  name: string | null;
  onSearch: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
}) {
  const t = useT();
  const { data: unread } = useUnreadCount();
  const count = unread?.count ?? 0;
  const [ring, setRing] = useState(false);
  const last = useRef(count);

  // The bell swings once when the count goes up, not on every render
  useEffect(() => {
    if (count > last.current) {
      setRing(true);
      const t = setTimeout(() => setRing(false), 800);
      last.current = count;
      return () => clearTimeout(t);
    }
    last.current = count;
  }, [count]);

  return (
    <header className="sticky top-3 z-30 px-3 pt-3 sm:top-4 sm:px-8 sm:pt-4">
      <div className="material relative mx-auto flex max-w-[1280px] items-center gap-2 rounded-pill border border-line bg-canvas/85 py-1.5 pe-1.5 ps-5 backdrop-blur-xl backdrop-saturate-150 lg:ps-1.5">
        <Wordmark
          href="/banking"
          label={t("shell.homeAria")}
          className="lg:hidden"
          imgClassName="h-[20px] w-auto"
        />

        {/* A desk has room to advertise search; a phone keeps it in the
            More sheet, where it is not sharing a row with the name of
            the bank. */}
        <SearchPill onOpen={onSearch} />

        <div className="ms-auto flex items-center gap-1">
          {/* The eye folds into the ⋮ on a phone, along with who you are.
              Notifications stay out here: the badge is the one thing in
              this row worth seeing without asking for it. */}
          <HideBalances />
          <Link
            href="/banking/notifications"
            aria-label={
              count
                ? t("shell.notificationsUnread", { count })
                : t("nav.notifications")
            }
            className="tap relative inline-flex size-11 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-canvas"
          >
            <Bell
              aria-hidden="true"
              className={`size-5 ${ring ? "bell-ring" : ""}`}
              strokeWidth={1.75}
            />
            {count ? (
              <span
                key={count}
                className="badge-pop absolute top-2 right-2 size-2.5 rounded-full bg-accent ring-2 ring-lifted"
              />
            ) : null}
          </Link>
          <Link
            href="/banking/settings/profile"
            aria-label={t("shell.yourProfile")}
            className="tap inline-flex size-11 items-center justify-center rounded-full bg-accent text-sm font-semibold text-canvas transition-[transform,background-color] duration-200 ease-out-soft hover:bg-accent-deep hover:text-canvas active:scale-95 max-lg:hidden"
          >
            {name ? (
              initials(name)
            ) : (
              <UserRound
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.75}
              />
            )}
          </Link>

          {/* The trigger and the panel it opens are one component, so
              "inside" is a single boundary: tapping ⋮ to close has to
              read as the trigger rather than as a tap away from the
              panel, or the two would close and reopen it in one tap. */}
          <AccountMenu
            open={menuOpen}
            onToggle={onToggleMenu}
            onClose={onCloseMenu}
            name={name}
          />
        </div>
      </div>
    </header>
  );
}

/**
 * The phone's overflow: the eye, who you are and the way out — the three
 * controls the top bar used to carry as separate buttons while the name
 * of the bank was already fighting them for the row.
 *
 * Not modal: it is a short list you read while the page behind it stays
 * put, so it closes on Escape and on any tap outside rather than taking
 * the whole screen.
 */
function AccountMenu({
  open,
  onToggle,
  onClose,
  name,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  name: string | null;
}) {
  const { hidden, toggle } = useHiddenBalances();
  const signOut = useSignOut();
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, onClose]);

  const row =
    "flex min-h-11 w-full items-center gap-3 rounded-btn px-3 font-medium transition-colors duration-200 hover:bg-canvas";

  return (
    <div ref={ref} className="relative lg:hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={open ? t("shell.closeAccountMenu") : t("shell.accountMenu")}
        className={`tap inline-flex size-11 items-center justify-center rounded-full transition-colors duration-200 ${
          open ? "bg-canvas text-ink" : "text-ink hover:bg-canvas"
        }`}
      >
        <EllipsisVertical
          aria-hidden="true"
          className="size-5"
          strokeWidth={1.75}
        />
      </button>

      {open ? (
        <div
          id="account-menu"
          aria-label={t("shell.account")}
          className="account-menu absolute top-[calc(100%+0.5rem)] end-0 z-50 w-60 rounded-[22px] border border-line bg-lifted p-2 shadow-[var(--shadow-float)]"
        >
          {name ? (
            <>
              <div className="flex items-center gap-3 px-3 pt-1 pb-3">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-canvas"
                >
                  {initials(name)}
                </span>
                <p className="truncate text-sm font-medium">{name}</p>
              </div>
              <span
                aria-hidden="true"
                className="mx-1 mb-2 block h-px bg-line"
              />
            </>
          ) : null}

          <Link
            href="/banking/settings/profile"
            onClick={onClose}
            className={`${row} text-ink`}
          >
            <UserRound
              aria-hidden="true"
              className="size-[18px] shrink-0 text-ink-soft"
              strokeWidth={1.75}
            />
            {t("shell.yourProfile")}
          </Link>
          <button
            type="button"
            onClick={() => {
              toggle();
              onClose();
            }}
            className={`${row} text-left text-ink`}
          >
            {hidden ? (
              <Eye
                aria-hidden="true"
                className="size-[18px] shrink-0 text-ink-soft"
                strokeWidth={1.75}
              />
            ) : (
              <EyeOff
                aria-hidden="true"
                className="size-[18px] shrink-0 text-ink-soft"
                strokeWidth={1.75}
              />
            )}
            {hidden ? t("shell.showBalances") : t("shell.hideBalances")}
          </button>
          <button
            type="button"
            onClick={signOut}
            className={`${row} text-left text-alert`}
          >
            <LogOut
              aria-hidden="true"
              className="size-[18px] shrink-0"
              strokeWidth={1.75}
            />
            {t("shell.signOut")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The guide's search: a circle with a magnifier that opens into a pill.
 * Here it opens toward its label on hover and on focus, then hands off to
 * the command palette on click, so the keyboard shortcut is advertised
 * right where the mouse already is. Desk only: see the top bar.
 */
function SearchPill({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t("shell.searchAria")}
      aria-keyshortcuts="Control+K Meta+K"
      className="search-pill group inline-flex h-11 w-11 items-center gap-3 overflow-hidden rounded-pill px-3 text-slate hover:bg-canvas focus-visible:bg-canvas sm:w-64 sm:border sm:border-ink/10 sm:bg-canvas/60 sm:px-4 lg:w-80 max-lg:hidden"
    >
      <Search
        aria-hidden="true"
        className="size-5 shrink-0 text-ink"
        strokeWidth={1.75}
      />
      <span className="hidden flex-1 truncate text-left text-sm sm:block">
        {t("shell.searchHint")}
      </span>
      <kbd className="hidden shrink-0 rounded-[6px] border border-ink/12 bg-lifted px-1.5 py-0.5 font-sans text-xs text-slate sm:inline">
        {mac ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}

/** Whether balances are hidden, and the switch for it. */
function useHiddenBalances() {
  const { data: prefs, mutate } = usePreferences();
  const hidden = Boolean(prefs?.hideBalances);
  const toggle = useCallback(async () => {
    await mutate(api.patch("/v1/me/preferences", { hideBalances: !hidden }), {
      optimisticData: (current) => ({ ...current!, hideBalances: !hidden }),
      rollbackOnError: true,
      revalidate: false,
    });
  }, [mutate, hidden]);
  return { hidden, toggle };
}

function HideBalances() {
  const { hidden, toggle } = useHiddenBalances();
  const t = useT();
  return (
    <button
      type="button"
      aria-pressed={hidden}
      aria-label={hidden ? t("shell.showBalances") : t("shell.hideBalances")}
      title={hidden ? t("shell.showBalances") : t("shell.hideBalances")}
      onClick={toggle}
      className="tap inline-flex size-11 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-canvas max-lg:hidden"
    >
      <span
        data-on={hidden}
        className="swap-icon grid [&>*]:col-start-1 [&>*]:row-start-1"
      >
        <Eye aria-hidden="true" className="size-5" strokeWidth={1.75} />
        <EyeOff aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </span>
    </button>
  );
}

/* =========================================================================
   Phone
   ========================================================================= */

function TabBar({
  onMore,
  moreOpen,
}: {
  onMore: () => void;
  moreOpen: boolean;
}) {
  const pathname = usePathname();
  const t = useT();
  const current = activeHref(pathname, tabNav);

  return (
    <nav
      aria-label={t("shell.onlineBanking")}
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      {/* Black, the way the balance hero is, so the dock and the card the
          app opens on read as the same object. Solid rather than frosted:
          nothing is meant to show through it. */}
      <div className="relative isolate mx-auto flex max-w-md items-stretch overflow-hidden rounded-pill bg-ink p-1.5 text-canvas shadow-[var(--shadow-float)]">
        {/* The hero's arcs, kept out of the middle. A line drawn edge to
            edge passes behind every glyph, and the eye keeps catching it
            on the way between tabs; these enter from an end, dissolve
            before they reach the centre, and leave the span you actually
            scan across alone. Faint enough to read as surface rather than
            as drawing. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 64"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        >
          <defs>
            {/* Two gradients rather than one, because a gradient fades
                across the bounding box left to right whatever direction
                the path was drawn in. Mirrored, the pair puts the carrying
                end of each arc out at the rim and the clear end inboard. */}
            <linearGradient id="dock-arc-left">
              <stop
                offset="0"
                stopColor="var(--color-accent-lit)"
                stopOpacity="0.3"
              />
              <stop
                offset="1"
                stopColor="var(--color-accent-lit)"
                stopOpacity="0"
              />
            </linearGradient>
            <linearGradient id="dock-arc-right" x1="1" x2="0">
              <stop
                offset="0"
                stopColor="var(--color-accent-lit)"
                stopOpacity="0.3"
              />
              <stop
                offset="1"
                stopColor="var(--color-accent-lit)"
                stopOpacity="0"
              />
            </linearGradient>
          </defs>
          <path
            d="M-20 48C12 39 46 35 104 22"
            stroke="url(#dock-arc-left)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M420 48C388 39 354 35 296 22"
            stroke="url(#dock-arc-right)"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>
        {tabNav.map((item) => {
          const Icon = item.icon;
          const active = !moreOpen && current === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-pill text-[0.75rem] font-medium transition-[color,transform] duration-200 ease-out-soft active:scale-[0.96] ${active ? "text-canvas" : "text-canvas/60"}`}
            >
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
              {t(item.shortKey ?? item.key)}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          aria-expanded={moreOpen}
          className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-pill text-[0.75rem] font-medium transition-[color,transform] duration-200 ease-out-soft active:scale-[0.96] ${moreOpen || !current ? "text-canvas" : "text-canvas/60"}`}
        >
          <Menu
            aria-hidden="true"
            strokeWidth={1.75}
            className={`size-5 transition-transform duration-200 ease-out-soft ${moreOpen ? "rotate-90" : ""}`}
          />
          {t("shell.more")}
        </button>
      </div>
    </nav>
  );
}

/**
 * One cell of the More grid: the disc carrying the glyph, the word under
 * it. Drawn as a link or a button depending on whether it goes somewhere
 * or does something, which is the only difference between the seven
 * destinations and Sign out.
 */
function MoreTile({
  href,
  onClick,
  icon: Icon,
  label,
  count,
  tone = "ink",
  current = false,
}: {
  href?: string;
  onClick?: () => void;
  icon: LucideIcon;
  label: string;
  count?: number;
  tone?: "ink" | "alert";
  /** The open page, so the grid answers "where am I" like the rail does. */
  current?: boolean;
}) {
  const t = useT();
  const face = (
    <>
      <span
        className={`relative flex size-12 items-center justify-center rounded-full transition-[background-color,transform] duration-200 ease-out-soft group-active:scale-95 min-[400px]:size-14 ${
          current
            ? "bg-accent text-canvas"
            : tone === "alert"
              ? "bg-blush text-alert"
              : "bg-canvas text-ink group-hover:bg-accent group-hover:text-canvas"
        }`}
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
        {count ? (
          /* On the disc rather than at the end of a row: in a grid there
             is no row end for it to sit at, and the count belongs to the
             glyph anyway. */
          <span className="badge-pop tnum absolute -top-0.5 -right-0.5 min-w-5 rounded-pill bg-accent px-1.5 text-center text-xs leading-5 font-medium text-canvas ring-2 ring-lifted">
            {count > 9 ? "9+" : count}
            <span className="sr-only"> {t("shell.unread")}</span>
          </span>
        ) : null}
      </span>
      <span
        className={`text-sm leading-tight font-medium ${
          tone === "alert" ? "text-alert" : ""
        }`}
      >
        {label}
      </span>
    </>
  );

  const className = "group flex flex-col items-center gap-2 text-center";

  return href ? (
    <Link href={href} className={className}>
      {face}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={`${className} w-full`}>
      {face}
    </button>
  );
}

function MoreSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const signOut = useSignOut();
  const { data: unread } = useUnreadCount();
  const t = useT();
  const pathname = usePathname();
  const current = activeHref(pathname);
  const rest = [
    ...primaryNav.filter((item) => !tabNav.includes(item)),
    ...secondaryNav,
  ];
  return (
    <Sheet placement="bottom" open={open} onClose={onClose} title={t("shell.more")}>
      {/* A grid, not a list. Nothing here is longer than two words, so a
          column of full-width rows spends the sheet's width on air; three
          to a row keeps the discs a comfortable size with room around
          them, and the whole sheet can be taken in without reading it.
          The drawer caps its own height and scrolls, so short screens get
          the same last row rather than a clipped one. No row-in cascade
          here: tiles popping in sequence under a sliding drawer reads as
          a stutter, so they ride it as one piece. */}
      <ul className="grid grid-cols-3 gap-x-2 gap-y-5 min-[400px]:gap-x-3">
        {rest.map((item) => (
          <li key={item.href}>
            <MoreTile
              href={item.href}
              icon={item.icon}
              label={t(item.key)}
              current={current === item.href}
              count={
                item.href === "/banking/notifications"
                  ? (unread?.count ?? 0)
                  : 0
              }
            />
          </li>
        ))}
        <li>
          <MoreTile
            icon={LogOut}
            label={t("shell.signOut")}
            tone="alert"
            onClick={signOut}
          />
        </li>
      </ul>
    </Sheet>
  );
}

function useSignOut() {
  const router = useRouter();
  return useCallback(async () => {
    try {
      await api.post("/v1/auth/logout");
    } catch {
      // The server may already consider the session over, or the call may
      // never leave the browser. Either way the tab signs out below.
    } finally {
      // The server ends the session; the tab also has to forget the
      // bearer token it was holding, even if the call failed.
      setAccessToken(null);
      await clearCache();
      router.replace("/login?signedOut=1");
    }
  }, [router]);
}

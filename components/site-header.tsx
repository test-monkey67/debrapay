"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { navGroups, type NavLink } from "@/lib/nav";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import { Photo } from "./photo";
import { Wordmark } from "./wordmark";

/**
 * The marketing header: one floating pill, centred, with the wordmark at
 * the leading edge and the account controls at the trailing one. It sits
 * on the page rather than across it, so the hero's ground runs to the top
 * of the window and the chrome reads as an object over it.
 *
 * The pill firms up a step once the page has moved under it: more opaque
 * ground and a darker hairline, no shadow.
 */
export function SiteHeader() {
  const t = useT();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  /** Whether the page has moved under the bar. */
  const [scrolled, setScrolled] = useState(false);
  const [sheetGroup, setSheetGroup] = useState<string | null>(
    navGroups[0].key,
  );
  const headerRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  const isCurrent = (href: string) => pathname === href;
  const groupIsCurrent = (group: (typeof navGroups)[number]) =>
    group.columns.some((column) =>
      column.links.some((link) => isCurrent(link.href)),
    );

  const sheetGroups: { key: MessageKey; links: NavLink[] }[] = navGroups.map(
    (group) => ({
      key: group.key,
      links: group.columns.flatMap((column) => column.links),
    }),
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    }

    function onPointerDown(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) setSheetGroup(navGroups[0].key);
  }, [mobileOpen]);

  function openWithCancel(label: string) {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenGroup(label);
  }

  function closeWithDelay() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenGroup(null), 120);
  }

  return (
    <header
      ref={headerRef}
      data-scrolled={scrolled}
      className="home-ref site-bar fixed inset-x-0 top-0 z-50 w-full px-4 pt-4"
    >
      <div className="relative mx-auto w-full max-w-[1080px]">
        <nav
          className={`relative z-50 flex items-center justify-between gap-3 rounded-pill border py-2 pr-2 pl-4 backdrop-blur-md transition-[background-color,border-color] duration-300 sm:pl-6 ${
            scrolled
              ? "border-line bg-white/92"
              : "border-ink/6 bg-white/80"
          }`}
        >
          <Wordmark />

          <div className="hidden items-center gap-7 text-[0.875rem] font-medium text-ink-soft md:flex">
            {navGroups.map((group) => {
              const isOpen = openGroup === group.key;
              const current = groupIsCurrent(group);
              return (
                <button
                  key={group.key}
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onMouseEnter={() => openWithCancel(group.key)}
                  onFocus={() => openWithCancel(group.key)}
                  onClick={() => setOpenGroup(isOpen ? null : group.key)}
                  className={`tap inline-flex items-center gap-1.5 transition-colors duration-200 hover:text-ink ${
                    current || isOpen ? "text-ink" : ""
                  }`}
                >
                  {t(group.key)}
                  <svg
                    width="9"
                    height="6"
                    viewBox="0 0 10 6"
                    fill="none"
                    aria-hidden="true"
                    className={`transition-transform duration-200 ease-out-soft ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    <path
                      d="M1 1l4 4 4-4"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              );
            })}
            <Link
              href="/help"
              aria-current={isCurrent("/help") ? "page" : undefined}
              className={`tap inline-flex items-center transition-colors duration-200 hover:text-ink ${
                isCurrent("/help") ? "text-ink" : ""
              }`}
            >
              {t("site.help")}
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="tap hidden items-center rounded-pill px-3 text-[0.875rem] font-medium text-ink-soft transition-colors duration-200 hover:text-ink sm:inline-flex"
            >
              {t("site.login")}
            </Link>
            <Link
              href="/open-account"
              className="group/btn tap hidden items-center gap-2.5 rounded-pill bg-ink py-2 pr-2 pl-4 text-[0.875rem] font-medium text-white transition-colors duration-200 hover:bg-black sm:inline-flex"
            >
              <span className="whitespace-nowrap">{t("site.openAccount")}</span>
              <span
                aria-hidden="true"
                className="flex size-6 items-center justify-center rounded-full bg-white text-ink transition-transform duration-200 ease-out-soft group-hover/btn:translate-x-0.5"
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3 8h10m0 0-4-4m4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? t("site.closeMenu") : t("site.openMenu")}
              className="tap inline-flex size-10 items-center justify-center rounded-full bg-zinc-800 text-white transition-colors duration-200 hover:bg-ink active:scale-95 md:hidden"
            >
              <svg
                className="menu-icon"
                data-open={mobileOpen}
                width="16"
                height="11"
                viewBox="0 0 18 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line className="menu-icon-rule menu-icon-top" x1="1" y1="1" x2="17" y2="1" />
                <line className="menu-icon-rule menu-icon-mid" x1="1" y1="6" x2="17" y2="6" />
                <line className="menu-icon-rule menu-icon-bot" x1="1" y1="11" x2="17" y2="11" />
              </svg>
            </button>
          </div>
        </nav>

        {/* Mega-menu: a card that drops out of the pill it belongs to.
            Its top edge tucks under the pill, so there is no strip of page
            showing between them and the two read as one object. */}
        {navGroups.map((group) => {
          if (openGroup !== group.key) return null;
          return (
            <div
              key={group.key}
              onMouseEnter={() => openWithCancel(group.key)}
              onMouseLeave={closeWithDelay}
              className="menu-panel absolute inset-x-0 top-[calc(100%+0.75rem)] z-40 hidden overflow-hidden rounded-[26px] border border-line bg-white/98 shadow-[0_24px_70px_-30px_rgba(10,10,10,0.45)] backdrop-blur-xl md:block"
            >
              <div className="grid gap-10 px-8 pt-8 pb-8 md:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,0.92fr)]">
                {group.columns.map((column) => (
                  <div key={column.key}>
                    <p className="mb-4 text-[10px] font-medium tracking-[0.14em] text-slate/80 uppercase">
                      {t(column.key)}
                    </p>
                    <ul className="flex flex-col gap-0.5">
                      {column.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={() => setOpenGroup(null)}
                            aria-current={isCurrent(link.href) ? "page" : undefined}
                            className="group -mx-2.5 flex items-start gap-3.5 rounded-[14px] px-2.5 py-2.5 transition-all duration-300 ease-out-soft hover:translate-x-0.5 hover:bg-lifted"
                          >
                            {link.image ? (
                              <Photo
                                src={link.image}
                                className="size-11 shrink-0 rounded-[10px]"
                              />
                            ) : null}
                            <span className="flex min-w-0 flex-col">
                              <span className="flex items-center gap-1 font-semibold text-ink">
                                {t(link.key)}
                                <span
                                  aria-hidden="true"
                                  className="translate-x-0 text-accent opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100"
                                >
                                  →
                                </span>
                              </span>
                              {link.descKey ? (
                                <span className="text-sm text-slate">
                                  {t(link.descKey)}
                                </span>
                              ) : null}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                <div className="relative isolate flex flex-col justify-between overflow-hidden rounded-[20px] bg-ink p-6 text-white">
                  <img
                    src="/images/photos/celebrate.jpg"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 -z-20 h-full w-full object-cover grayscale"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/80 to-ink/25"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-16 -right-10 -z-10 size-44 rounded-full bg-accent/40 blur-3xl"
                  />
                  <p className="text-[1.05rem] font-medium">{t("site.switchTitle")}</p>
                  <p className="mt-2 text-sm text-white/70">{t("site.switchBody")}</p>
                  <Link
                    href="/current-account"
                    onClick={() => setOpenGroup(null)}
                    className="arrow-link mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent-lit"
                  >
                    {t("site.switchHow")}
                    <span className="arrow-link-glyph" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile sheet */}
      <div
        id="mobile-nav"
        data-open={mobileOpen}
        inert={!mobileOpen}
        className="nav-sheet fixed inset-0 z-40 flex flex-col bg-canvas md:hidden"
      >
        {/* The links scroll on their own so the account buttons below never
            move, however many groups are open. */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-24 sm:px-10 sm:pt-28">
          <div className="flex flex-col">
          {sheetGroups.map((group, index) => {
            const isFolded = sheetGroup !== group.key;
            const panelId = `mobile-nav-${group.key}`;

            return (
              <div
                key={group.key}
                className="nav-sheet-row border-b border-line"
                style={{ "--i": index } as CSSProperties}
              >
                <button
                  type="button"
                  aria-expanded={!isFolded}
                  aria-controls={panelId}
                  onClick={() => setSheetGroup(isFolded ? group.key : null)}
                  className="tap flex w-full items-center justify-between gap-4 py-5 text-left text-xl font-semibold tracking-[-0.02em]"
                >
                  <span>{t(group.key)}</span>
                  <svg
                    width="14"
                    height="9"
                    viewBox="0 0 10 6"
                    fill="none"
                    aria-hidden="true"
                    className={`shrink-0 transition-transform duration-200 ease-out-soft ${
                      isFolded ? "" : "rotate-180"
                    }`}
                  >
                    <path
                      d="M1 1l4 4 4-4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                <div
                  id={panelId}
                  inert={isFolded}
                  data-open={!isFolded}
                  className="disclosure"
                >
                  <div>
                    <ul className="flex flex-col gap-0.5 pb-4">
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={() => setMobileOpen(false)}
                            aria-current={isCurrent(link.href) ? "page" : undefined}
                            className="flex items-center gap-3 rounded-[14px] px-3 py-3 transition-colors active:bg-lifted"
                          >
                            {link.image ? (
                              <Photo
                                src={link.image}
                                className="size-10 shrink-0 rounded-[9px]"
                              />
                            ) : null}
                            <span className="flex flex-col">
                              <span className="font-semibold">{t(link.key)}</span>
                              {link.descKey ? (
                                <span className="text-sm text-slate">
                                  {t(link.descKey)}
                                </span>
                              ) : null}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}

          <div
            className="nav-sheet-row border-b border-line"
            style={{ "--i": 2 } as CSSProperties}
          >
            <Link
              href="/help"
              onClick={() => setMobileOpen(false)}
              className="flex py-5 text-xl font-semibold tracking-[-0.02em]"
            >
              {t("site.help")}
            </Link>
          </div>
        </div>

        </div>

        <div className="shrink-0 border-t border-line bg-canvas px-6 pt-4 pb-6 sm:px-10">
          <div className="flex flex-col gap-3">
            <Link
              href="/open-account"
              onClick={() => setMobileOpen(false)}
              className="block rounded-pill bg-ink px-6 py-4 text-center font-medium text-canvas transition-transform duration-200 ease-out-soft active:scale-[0.98]"
            >
              {t("site.openAccount")}
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="block rounded-pill border border-ink/15 px-6 py-4 text-center font-medium transition-transform duration-200 ease-out-soft active:scale-[0.98]"
            >
              {t("site.login")}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

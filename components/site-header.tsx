"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { navGroups, type NavLink } from "@/lib/nav";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import { Wordmark } from "./wordmark";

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
      className="home-ref site-bar sticky top-0 z-50 border-b border-transparent transition-[border-color,background-color] duration-300 data-[scrolled=true]:border-line"
    >
      {/* The frosted ground is its own layer rather than a property of the
          header. `backdrop-filter` on the header would make it the
          containing block for every fixed descendant, and the mobile
          sheet would size itself to the bar instead of the viewport. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-canvas/85 backdrop-blur-xl backdrop-saturate-150"
      />
      {/* Above the open sheet, so the close control stays on screen */}
      <div className="relative z-50 mx-auto flex h-[4.25rem] w-full max-w-[1360px] items-center gap-3 px-5 sm:h-[4.75rem] sm:px-8">
        <Wordmark />

        <nav
          aria-label={t("site.primary")}
          className="ml-6 hidden items-center gap-1 lg:flex"
          onMouseLeave={closeWithDelay}
        >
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
                onClick={() => {
                  setOpenGroup(isOpen ? null : group.key);
                }}
                className={`tap relative inline-flex items-center gap-1.5 rounded-pill px-4 text-[0.9rem] font-medium transition-colors duration-200 hover:bg-lifted ${
                  current ? "text-ink" : "text-ink-soft"
                }`}
              >
                {t(group.key)}
                <svg
                  width="10"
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
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            );
          })}
          <Link
            href="/help"
            aria-current={isCurrent("/help") ? "page" : undefined}
            className={`tap inline-flex items-center rounded-pill px-4 text-[0.9rem] font-medium transition-colors duration-200 hover:bg-lifted ${
              isCurrent("/help") ? "text-ink" : "text-ink-soft"
            }`}
          >
            {t("site.help")}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/login"
            className="tap hidden items-center rounded-pill px-4 text-[0.9rem] font-medium text-ink transition-colors duration-200 hover:bg-lifted sm:inline-flex"
          >
            {t("site.login")}
          </Link>
          <Link
            href="/open-account"
            className="tap hidden items-center rounded-pill bg-ink px-5 py-2.5 text-[0.9rem] font-medium text-canvas transition-colors duration-200 hover:bg-black sm:inline-flex"
          >
            {t("site.openAccount")}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? t("site.closeMenu") : t("site.openMenu")}
            className="tap inline-flex size-11 items-center justify-center rounded-full border border-ink/12 transition-[background-color,border-color,color,transform] duration-200 ease-out-soft active:scale-95 lg:hidden"
          >
            <svg
              className="menu-icon"
              data-open={mobileOpen}
              width="18"
              height="12"
              viewBox="0 0 18 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line
                className="menu-icon-rule menu-icon-top"
                x1="1"
                y1="1"
                x2="17"
                y2="1"
              />
              <line
                className="menu-icon-rule menu-icon-mid"
                x1="1"
                y1="6"
                x2="17"
                y2="6"
              />
              <line
                className="menu-icon-rule menu-icon-bot"
                x1="1"
                y1="11"
                x2="17"
                y2="11"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Mega-menu, docked under the bar */}
      {navGroups.map((group) => {
        if (openGroup !== group.key) return null;
        return (
          <div
            key={group.key}
            onMouseEnter={() => openWithCancel(group.key)}
            onMouseLeave={closeWithDelay}
            className="menu-panel absolute inset-x-0 top-full hidden border-t border-line bg-canvas lg:block"
          >
            <div className="mx-auto grid w-full max-w-[1360px] gap-10 px-8 py-10 md:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,0.95fr)]">
              {group.columns.map((column) => (
                <div key={column.key}>
                  <p className="eyebrow mb-4 text-slate">
                    {t(column.key)}
                  </p>
                  <ul className="flex flex-col gap-0.5">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setOpenGroup(null)}
                          aria-current={isCurrent(link.href) ? "page" : undefined}
                          className="group -mx-3 flex flex-col rounded-[14px] px-3 py-3 transition-colors duration-200 hover:bg-lifted"
                        >
                          <span className="flex items-center gap-1 font-semibold">
                            {t(link.key)}
                            <span
                              aria-hidden="true"
                              className="translate-x-0 text-slate opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100"
                            >
                              →
                            </span>
                          </span>
                          {link.descKey ? (
                            <span className="text-sm text-slate">
                              {t(link.descKey)}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="relative isolate flex flex-col justify-between overflow-hidden rounded-card bg-ink p-8 text-canvas">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-16 -right-10 -z-10 size-48 rounded-full bg-accent/25 blur-3xl"
                />
                <p className="text-h3">{t("site.switchTitle")}</p>
                <p className="mt-3 text-sm text-canvas/70">
                  {t("site.switchBody")}
                </p>
                <Link
                  href="/current-account"
                  onClick={() => setOpenGroup(null)}
                  className="arrow-link mt-6 inline-flex items-center gap-2 text-sm font-bold text-accent"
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

      {/* Mobile sheet */}
      <div
        id="mobile-nav"
        data-open={mobileOpen}
        inert={!mobileOpen}
        className="nav-sheet fixed inset-0 z-40 overflow-y-auto bg-canvas px-6 pt-24 sm:px-10 sm:pt-28 lg:hidden"
      >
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
                  className="tap flex w-full items-center justify-between gap-4 py-5 text-left text-2xl font-extrabold tracking-[-0.03em]"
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
                            className="flex flex-col rounded-[14px] px-3 py-3 transition-colors active:bg-lifted"
                          >
                            <span className="font-semibold">{t(link.key)}</span>
                            {link.descKey ? (
                              <span className="text-sm text-slate">
                                {t(link.descKey)}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="nav-sheet-row border-b border-line" style={{ "--i": 2 } as CSSProperties}>
            <Link
              href="/help"
              onClick={() => setMobileOpen(false)}
              className="flex py-5 text-2xl font-extrabold tracking-[-0.03em]"
            >
              {t("site.help")}
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 pb-10">
          <Link
            href="/open-account"
            onClick={() => setMobileOpen(false)}
            className="block rounded-pill bg-ink px-6 py-4 text-center font-bold text-canvas transition-transform duration-200 ease-out-soft active:scale-[0.98]"
          >
            {t("site.openAccount")}
          </Link>
          <Link
            href="/login"
            onClick={() => setMobileOpen(false)}
            className="block rounded-pill border-[1.5px] border-ink px-6 py-4 text-center font-bold transition-transform duration-200 ease-out-soft active:scale-[0.98]"
          >
            {t("site.login")}
          </Link>
        </div>
      </div>
    </header>
  );
}

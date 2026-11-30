"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { navGroups, type NavLink } from "@/lib/nav";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import { SweepFace } from "./ui";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  const t = useT();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  /** Whether the page has moved under the pill. See `.header-pill`. */
  const [scrolled, setScrolled] = useState(false);
  /**
   * Which group is unfolded in the mobile sheet; null means all shut.
   * The first one starts open: it is where most people are going, and
   * an accordion that opens entirely closed asks for a tap before it
   * has shown anything. Taken from navGroups rather than named, so
   * reordering the nav moves it.
   */
  const [sheetGroup, setSheetGroup] = useState<string | null>(
    navGroups[0].key,
  );
  const headerRef = useRef<HTMLElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  /** Where the filled segment sits, in px. Null until first measured. */
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);

  const isCurrent = (href: string) => pathname === href;
  /** Explicit switcher choice; null means "follow the open page". */
  const [section, setSection] = useState<string | null>(null);
  /** A group is current when the open page is one of its links. */
  const groupIsCurrent = (group: (typeof navGroups)[number]) =>
    group.columns.some((column) =>
      column.links.some((link) => isCurrent(link.href)),
    );
  /** Explicit choice wins; otherwise the section holding the open page. */
  const activeSection =
    section ?? navGroups.find(groupIsCurrent)?.key ?? navGroups[0].key;

  /**
   * The sheet's groups, each a heading and the links under it. The
   * columns a group is split into on desktop are flattened away: they
   * are a way of filling a wide panel, and there is only one column
   * here.
   *
   * Only the headings stagger in now, so a row is just its group's
   * index. The links are behind a fold and have their own entrance.
   */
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

  /**
   * The filled segment is one surface that slides, so it has to be told
   * where to go. The two options are different words and so different
   * widths, which rules out the usual trick of translating by a whole
   * segment width.
   *
   * Re-measured on resize, because the segments are laid out by their
   * content, and once the webfont has loaded, because DM Sans arrives
   * after first paint and the fallback's metrics are not the same. A
   * thumb measured against the fallback sits visibly short of the word
   * it is meant to be under.
   */
  useEffect(() => {
    const track = switcherRef.current;
    if (!track) return;

    const measure = () => {
      const active = track.querySelector<HTMLElement>('[data-selected="true"]');
      if (active) setThumb({ x: active.offsetLeft, w: active.offsetWidth });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => observer.disconnect();
  }, [activeSection]);

  /**
   * The pill firms up once content is passing beneath it. Read off a
   * passive listener rather than an observer on a sentinel: it is one
   * boolean, it only ever flips near the top of the page, and the state
   * setter is a no-op on every frame where the answer has not changed.
   */
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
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

  /* Closing the sheet resets the fold, so it opens the same way every
     time rather than reopening onto whatever was last left unfolded. */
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
      /* The pill floats below the viewport top rather than docking to it */
      className="sticky top-4 z-50 px-4 pt-4 sm:top-6 sm:px-8 sm:pt-6"
    >
      {/* Above the sheet's z-40, so the pill keeps floating over an open
          menu and its close button stays reachable */}
      <div className="relative z-50 mx-auto w-full max-w-[1280px]">
        {/* Translucent material, so content scrolls beneath the chrome
            rather than under an opaque strip. `material` carries the
            reduced-transparency and high-contrast fallbacks. */}
        <div
          data-scrolled={scrolled}
          className="header-pill material flex items-center gap-6 rounded-pill border border-line bg-lifted/72 px-4 py-2 backdrop-blur-xl backdrop-saturate-150 sm:px-6 sm:py-2.5"
        >
          <Wordmark />

          <nav
            aria-label={t("site.primary")}
            className="hidden items-center gap-6 lg:flex"
            onMouseLeave={closeWithDelay}
          >
            {/* Section switcher. The filled segment is the section you are
                in, so the nav answers "where am I" before it is touched.
                Hovering opens a section's menu without moving the
                selection; only a click switches section. */}
            <div
              ref={switcherRef}
              role="group"
              aria-label={t("site.chooseSection")}
              className="relative flex rounded-pill bg-canvas p-0.5"
            >
              {/* The filled segment, as one travelling surface. Purely
                  the visible form of the pressed state the buttons
                  already carry, so it stays out of the a11y tree. */}
              <span
                aria-hidden="true"
                data-ready={thumb !== null}
                style={
                  {
                    "--switch-x": `${thumb?.x ?? 0}px`,
                    "--switch-w": `${thumb?.w ?? 0}px`,
                  } as CSSProperties
                }
                className="switch-thumb"
              />
              {navGroups.map((group) => {
                const selected = activeSection === group.key;
                const isOpen = openGroup === group.key;
                return (
                  <button
                    key={group.key}
                    type="button"
                    data-selected={selected}
                    aria-pressed={selected}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onMouseEnter={() => openWithCancel(group.key)}
                    onFocus={() => openWithCancel(group.key)}
                    onClick={() => {
                      setSection(group.key);
                      setOpenGroup(isOpen ? null : group.key);
                    }}
                    /* relative, so the label sits over the thumb rather
                       than under it. The ground itself now belongs to the
                       thumb; all the button changes is its ink. */
                    className={`tap relative flex items-center gap-1.5 rounded-pill px-5 font-medium tracking-[-0.03em] transition-colors duration-200 ease-out-soft ${
                      selected
                        ? "text-coral-deep"
                        : "text-ink hover:text-coral-deep"
                    }`}
                  >
                    {t(group.key)}
                    {/* Says the segment opens a menu, and which one is open */}
                    <svg
                      width="10"
                      height="6"
                      viewBox="0 0 10 6"
                      fill="none"
                      aria-hidden="true"
                      className={`transition-transform duration-200 ease-out-soft ${
                        isOpen ? "rotate-180" : ""
                      } ${selected ? "" : "opacity-60"}`}
                    >
                      <path
                        d="M1 1l4 4 4-4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                );
              })}
            </div>

            <Link
              href="/help"
              aria-current={isCurrent("/help") ? "page" : undefined}
              className={`tap inline-flex items-center px-2 font-medium tracking-[-0.03em] transition-colors duration-200 hover:text-coral-deep ${
                isCurrent("/help") ? "text-coral-deep" : ""
              }`}
            >
              {t("site.help")}
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {/* The way into online banking. It used to point at the
                current account page, which meant the site explained the
                bank and then never let anyone in to it. */}
            <Link
              href="/login"
              className="sweep tap hidden items-center rounded-btn border-[1.5px] border-ink bg-lifted px-5 py-2 font-medium tracking-[-0.02em] [--sweep-edge:1.5px] [--sweep-fill:var(--color-ink)] [--sweep-ink:var(--color-canvas)] [--sweep-radius:calc(var(--radius-btn)+1.5px)] sm:inline-flex"
            >
              {t("site.login")}
              <SweepFace>{t("site.login")}</SweepFace>
            </Link>
            <Link
              href="/open-account"
              className="sweep tap hidden items-center rounded-btn border-[1.5px] border-ink bg-ink px-5 py-2 font-medium tracking-[-0.02em] text-canvas [--sweep-edge:1.5px] [--sweep-fill:var(--color-coral)] [--sweep-ink:var(--color-ink)] [--sweep-radius:calc(var(--radius-btn)+1.5px)] sm:inline-flex"
            >
              {t("site.openAccount")}
              <SweepFace>{t("site.openAccount")}</SweepFace>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? t("site.closeMenu") : t("site.openMenu")}
              /* Filling with ink while open reads as a way out, and keeps
                 the control legible against the sheet behind it */
              className={`tap inline-flex size-12 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform] duration-200 ease-out-soft active:scale-95 lg:hidden ${
                mobileOpen
                  ? "border-ink bg-ink text-canvas"
                  : "border-ink/15 hover:border-ink/40"
              }`}
            >
              <svg
                className="menu-icon"
                data-open={mobileOpen}
                width="18"
                height="12"
                viewBox="0 0 18 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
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

        {/* Mega-menu, docked under the pill */}
        {navGroups.map((group) => {
          if (openGroup !== group.key) return null;
          return (
            <div
              key={group.key}
              onMouseEnter={() => openWithCancel(group.key)}
              onMouseLeave={closeWithDelay}
              /* `menu-panel` unfurls it from the underside of the pill,
                 the same clip-path move the mobile sheet makes. The two
                 menus are one object at two widths. */
              className="menu-panel absolute inset-x-0 top-[calc(100%+0.75rem)] hidden rounded-card border border-line bg-lifted p-10 lg:block"
            >
              <div className="grid gap-10 md:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,0.9fr)]">
                {group.columns.map((column) => (
                  <div key={column.key}>
                    <p className="eyebrow mb-5 text-coral-deep">
                      {t(column.key)}
                    </p>
                    <ul className="flex flex-col gap-1">
                      {column.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={() => setOpenGroup(null)}
                            aria-current={
                              isCurrent(link.href) ? "page" : undefined
                            }
                            className={`-mx-4 block rounded-btn px-4 py-3 transition-colors duration-200 hover:bg-canvas ${
                              isCurrent(link.href) ? "bg-canvas" : ""
                            }`}
                          >
                            <span
                              className={`block font-medium ${
                                isCurrent(link.href) ? "text-coral-deep" : ""
                              }`}
                            >
                              {t(link.key)}
                            </span>
                            {link.descKey ? (
                              <span className="block text-sm text-slate">
                                {t(link.descKey)}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                <div className="rounded-card bg-blush p-8">
                  <p className="mt-4 text-h3">{t("site.switchTitle")}</p>
                  <p className="mt-3 text-sm text-slate">
                    {t("site.switchBody")}
                  </p>
                  <Link
                    href="/current-account"
                    onClick={() => setOpenGroup(null)}
                    className="underline-grow mt-6 inline-flex font-medium transition-colors duration-200 hover:text-coral-deep"
                  >
                    {t("site.switchHow")}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile sheet. Kept mounted so the exit animates as well as the
          entrance; `nav-sheet` carries the unfurl and the row stagger,
          `inert` keeps it out of the tab order and the a11y tree while
          it is closed. Padding-top clears the floating pill: sticky holds
          it at a constant lower edge, 98px here and 118px once the pill
          takes its larger `sm` padding. */}
      <div
        id="mobile-nav"
        data-open={mobileOpen}
        inert={!mobileOpen}
        className="nav-sheet fixed inset-0 z-40 overflow-y-auto bg-lifted px-8 pt-[7rem] sm:px-14 sm:pt-36 lg:hidden"
      >
        <div className="flex flex-col">
          {/* One group open at a time, the first of them to begin with.
              Expanded together the two of them run to well over a
              screen, which pushed the two things someone opening the
              menu most likely wants, opening an account and reaching a
              person, off the bottom. One at a time, the open group, the
              other heading and both buttons all sit above the fold.

              The fold is the same `.disclosure` the FAQ uses: a grid
              track that animates, and `inert` so a shut group is out of
              the tab order rather than merely out of sight. */}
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
                  className="tap flex w-full items-center justify-between gap-4 py-4 text-left"
                >
                  <span className="eyebrow text-coral-deep">{t(group.key)}</span>
                  <svg
                    width="12"
                    height="8"
                    viewBox="0 0 10 6"
                    fill="none"
                    aria-hidden="true"
                    className={`shrink-0 text-ink transition-transform duration-200 ease-out-soft ${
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
                    <ul className="flex flex-col divide-y divide-line border-t border-line">
                      {group.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={() => setMobileOpen(false)}
                            aria-current={
                              isCurrent(link.href) ? "page" : undefined
                            }
                            className="-mx-3 flex flex-col rounded-btn px-3 py-3.5 transition-colors active:bg-canvas"
                          >
                            <span
                              className={`font-medium ${
                                isCurrent(link.href) ? "text-coral-deep" : ""
                              }`}
                            >
                              {t(link.key)}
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
                </div>
              </div>
            );
          })}

          {/* Held against the bottom of the sheet rather than sitting at
              the end of it. With a group unfolded the list is taller
              than a short phone, and on a 667px screen these were landing
              below the fold again, which is the thing the fold was
              introduced to prevent. Stuck here they are reachable at any
              height, and the list scrolls under them.

              Three now, not two: signing in sits above opening an
              account, because more people arriving here already bank with
              us than are joining. It leads the stack for the same reason
              the first nav group starts unfolded.

              Full-bleed via the negative margin, so the ground runs to
              both edges and rows pass behind it rather than beside it.

              The wrapper carries the entrance, the link carries the
              press feedback: both animate transform, so they cannot
              share an element without fighting over it. */}
          <div className="sticky bottom-0 -mx-8 mt-8 flex flex-col gap-3 border-t border-line bg-lifted px-8 pb-7 pt-5 sm:-mx-14 sm:px-14">
            <div
              className="nav-sheet-row"
              style={{ "--i": sheetGroups.length } as CSSProperties}
            >
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="block rounded-btn bg-ink px-6 py-3.5 text-center font-medium text-canvas transition-transform duration-200 ease-out-soft active:scale-[0.98]"
              >
                {t("site.login")}
              </Link>
            </div>
            <div
              className="nav-sheet-row"
              style={{ "--i": sheetGroups.length + 1 } as CSSProperties}
            >
              <Link
                href="/open-account"
                onClick={() => setMobileOpen(false)}
                className="block rounded-btn border-[1.5px] border-ink px-6 py-3.5 text-center font-medium transition-transform duration-200 ease-out-soft active:scale-[0.98]"
              >
                {t("site.openAccount")}
              </Link>
            </div>
            <div
              className="nav-sheet-row"
              style={{ "--i": sheetGroups.length + 2 } as CSSProperties}
            >
              <Link
                href="/help"
                onClick={() => setMobileOpen(false)}
                className="block rounded-btn px-6 py-2 text-center font-medium text-slate transition-colors duration-200 hover:text-ink"
              >
                {t("site.helpCentre")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

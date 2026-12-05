"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Globe } from "lucide-react";
import { LOCALES, setLocale, useLocale, useT } from "@/lib/i18n";

/**
 * The language switch: a globe floating in the inline-end corner, docked
 * above the phone's dock on a phone and a comfortable margin from the
 * edge on a desk.
 *
 * One instance, mounted at the root, so it is on the marketing pages and
 * inside online banking without either layout knowing about it. See
 * `.locale-widget` in globals.css for the position.
 *
 * The list is a menu of radio options: the language you are reading is
 * checked, not merely highlighted. Choosing one updates the page with no
 * reload and no loss of what is typed, because nothing but text changes.
 */
export function LocaleWidget() {
  const locale = useLocale();
  const t = useT();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={wrap} className="locale-widget">
      <button
        ref={trigger}
        type="button"
        aria-label={t("locale.change")}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="locale-trigger flex size-11 items-center justify-center rounded-full border border-line bg-lifted text-ink shadow-[var(--shadow-float)] transition-colors duration-200 hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Globe aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>

      {open ? (
        <div
          id={panelId}
          role="menu"
          aria-label={t("locale.change")}
          className="locale-panel flex max-h-[70dvh] w-56 flex-col overflow-y-auto rounded-[22px] border border-line bg-lifted p-2 shadow-[var(--shadow-lift)]"
        >
          {LOCALES.map((option) => {
            const current = option.code === locale;
            return (
              <button
                key={option.code}
                type="button"
                role="menuitemradio"
                aria-checked={current}
                lang={option.code}
                onClick={() => {
                  setLocale(option.code);
                  setOpen(false);
                  trigger.current?.focus();
                }}
                className={`flex min-h-11 w-full items-center gap-3 rounded-btn px-3 text-start font-medium transition-colors duration-200 hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                  current ? "text-ink" : "text-ink-soft"
                }`}
              >
                <span dir={option.dir} className="flex-1 truncate" lang={option.code}>
                  {option.name}
                </span>
                {current ? (
                  <Check
                    aria-hidden="true"
                    className="size-4 shrink-0 text-accent-deep"
                    strokeWidth={2}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

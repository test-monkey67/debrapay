"use client";

import { useState } from "react";

export type FaqItem = { q: string; a: string };

export function Faq({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((item, index) => {
        const isOpen = open === index;
        return (
          <li key={item.q}>
            <button
              type="button"
              id={`faq-q-${index}`}
              aria-expanded={isOpen}
              aria-controls={`faq-a-${index}`}
              onClick={() => setOpen(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-6 py-5 text-left transition-colors duration-200 hover:text-accent-deep"
            >
              <span className="text-[1.05rem] font-semibold">{item.q}</span>
              {/* The plus becomes a cross by rotating an eighth turn, not
                  by swapping one glyph for another. Both bars rotate as
                  one, so the two states are the same mark at two angles. */}
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="shrink-0 text-accent-deep"
              >
                <path
                  d="M8 2v12M2 8h12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  className={`origin-center transition-transform duration-[280ms] ease-out-soft ${
                    isOpen ? "rotate-45" : ""
                  }`}
                />
              </svg>
            </button>
            {/* The answer stays mounted so both directions animate; see
                `.disclosure`. `inert` is what `hidden` was doing for the
                tab order and the accessibility tree, without also making
                the panel impossible to animate. */}
            <div
              id={`faq-a-${index}`}
              role="region"
              aria-labelledby={`faq-q-${index}`}
              inert={!isOpen}
              data-open={isOpen}
              className="disclosure"
            >
              <div>
                <p className="max-w-[62ch] pb-6 text-[0.98rem] text-ink-soft">
                  {item.a}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

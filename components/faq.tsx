"use client";

import { useState } from "react";

export type FaqItem = { q: string; a: string };

/**
 * Question rows as hairline cards, the way the reference sets them: one
 * row per question, a chevron that turns as the answer opens. The answer
 * stays mounted so both directions animate; see `.disclosure`.
 */
export function Faq({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <ul className="flex w-full flex-col items-start gap-3 text-left">
      {items.map((item, index) => {
        const isOpen = open === index;
        return (
          <li key={item.q} className="w-full">
            <button
              type="button"
              id={`faq-q-${index}`}
              aria-expanded={isOpen}
              aria-controls={`faq-a-${index}`}
              onClick={() => setOpen(isOpen ? null : index)}
              className={`flex w-full items-center justify-between gap-6 rounded-[12px] border p-4 text-left transition-colors duration-200 ${
                isOpen
                  ? "border-line bg-white"
                  : "border-line/70 hover:border-ink/15"
              }`}
            >
              <span className="pr-4 text-[0.9375rem] font-medium text-ink">
                {item.q}
              </span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
                className={`shrink-0 transition-transform duration-300 ease-out-soft ${
                  isOpen ? "rotate-180" : ""
                }`}
              >
                <path
                  d="m4.5 7.2 3.793 3.793a1 1 0 0 0 1.414 0L13.5 7.2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <div
              id={`faq-a-${index}`}
              role="region"
              aria-labelledby={`faq-q-${index}`}
              inert={!isOpen}
              data-open={isOpen}
              className="disclosure"
            >
              <div>
                <p className="max-w-[62ch] px-4 pt-3 pb-2 text-[0.875rem] leading-relaxed text-slate">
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

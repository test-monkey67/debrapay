"use client";

import { useState } from "react";

/**
 * The banks and networks Debrapay works with.
 *
 * A marquee, not a carousel: the row of marks drifts past on its own and
 * stops when a pointer or the keyboard arrives, because a logo is
 * something to recognise, not to read. The second copy of the list is what
 * makes the loop continuous; it is hidden from assistive tech.
 *
 * Each mark is the bank's own favicon, fetched from its domain, so the row
 * never goes stale. A mark that cannot load falls back to the name.
 */

const partners = [
  { name: "Caixa Geral de Depósitos", domain: "cgd.pt" },
  { name: "Millennium BCP", domain: "millenniumbcp.pt" },
  { name: "Novo Banco", domain: "novobanco.pt" },
  { name: "Santander", domain: "santander.pt" },
  { name: "Banco BPI", domain: "bancobpi.pt" },
  { name: "Crédito Agrícola", domain: "creditoagricola.pt" },
  { name: "Revolut", domain: "revolut.com" },
  { name: "Wise", domain: "wise.com" },
  { name: "N26", domain: "n26.com" },
  { name: "Klarna", domain: "klarna.com" },
  { name: "Visa", domain: "visa.com" },
  { name: "Mastercard", domain: "mastercard.com" },
];

function Mark({ domain, name }: { domain: string; name: string }) {
  const [broken, setBroken] = useState(false);

  return (
    <span className="flex shrink-0 items-center gap-2.5 opacity-70 transition-opacity duration-300 hover:opacity-100">
      {broken ? (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/8 text-[10px] font-semibold text-ink-soft">
          {name.slice(0, 2).toUpperCase()}
        </span>
      ) : (
        <img
          src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
          className="size-8 shrink-0 rounded-full bg-white object-contain"
        />
      )}
      <span className="whitespace-nowrap text-[13px] font-medium text-ink">
        {name}
      </span>
    </span>
  );
}

export function PartnerLogos() {
  return (
    <section id="partners" className="mt-20 md:mt-28">
      <div className="mx-auto max-w-[1080px] px-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex rounded-pill border border-line bg-white/70 px-4 py-1.5 text-[13px] text-ink-soft">
              Partners
            </span>
            <h2 className="mt-4 max-w-[24ch] text-[clamp(1.6rem,1.1rem+2vw,2.4rem)] leading-[1.1] font-medium tracking-[-0.03em] text-ink">
              Connected to the banks already in your life.
            </h2>
          </div>
          <p className="max-w-[38ch] text-sm leading-relaxed text-slate">
            Switch an existing account across, or send money between Debrapay
            and the banks you already use. No form, no branch visit.
          </p>
        </div>
      </div>

      <div className="marquee-row group mt-10 py-6">
        <div className="marquee-row-track">
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy === 1 ? "true" : undefined}
              className="flex shrink-0 items-center gap-12 pr-12"
            >
              {partners.map((partner) => (
                <li key={`${copy}-${partner.domain}`}>
                  <Mark domain={partner.domain} name={partner.name} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

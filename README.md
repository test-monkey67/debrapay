# Caixa de Crédito

Marketing site for Caixa de Crédito, a fictional Portuguese retail bank. Next.js App Router,
Tailwind v4, deployed on Vercel.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

```bash
npm run build      # production build
npm run typecheck  # tsc --noEmit
```

## Stack

|           |                                                                        |
| --------- | ---------------------------------------------------------------------- |
| Framework | Next.js 16 (App Router, React 19)                                      |
| Styling   | Tailwind CSS v4, CSS-first config in `app/globals.css` under `@theme`  |
| Type      | DM Sans via `next/font/google`, loaded variable so body can sit at 450 |
| Images    | `next/image`, AVIF + WebP                                              |
| Hosting   | Vercel, `vercel.json` sets region, security headers and static caching |

## Layout

```
app/
  layout.tsx            Root shell: font, header, footer, skip link
  page.tsx              Home
  current-account/      Product pages, one directory each
  savings/
  joint-accounts/
  loans/
  investments/
  premium/              Plan comparison
  business-account/
  help/                 Help centre
components/
  site-header.tsx       Sticky header + mega-menu + mobile sheet (client)
  site-footer.tsx
  sections.tsx          Composable page sections
  card-mock.tsx         Debit card, drawn in CSS
  faq.tsx               Accordion (client)
  ui.tsx                Container, Section, Button, SectionHead
lib/
  nav.ts                Nav tree, drives header AND footer
  images.ts             Every photographic slot in one place
```

## Design tokens

Defined once in `app/globals.css` under `@theme`, so they are available as
Tailwind utilities (`bg-coral`, `text-slate`, `rounded-card`).

| Token                | Value     | Role                                               |
| -------------------- | --------- | -------------------------------------------------- |
| `--color-coral`      | `#FF7A45` | Primary. Takes **ink** text, never white           |
| `--color-coral-deep` | `#D24A22` | Coral as text on light grounds, and pressed states |
| `--color-ink`        | `#141413` | Text, and every dark ground                        |
| `--color-canvas`     | `#F3F0EE` | Page ground. Never pure white                      |
| `--color-lifted`     | `#FCFBFA` | Nested sections, cards, the nav pill               |
| `--color-slate`      | `#696969` | Muted secondary text                               |

Tints for section grounds: `blush`, `butter`, `sky`, `mint`, `lilac`.

Two rules the palette depends on:

- **Coral never carries white text.** At ~2.6:1 it fails badly. Solid coral
  surfaces take ink (~7:1); use `coral-deep` when coral itself must be the text.
- **Headings cap at weight 500** via a base rule. If one needs more presence,
  change the token rather than adding `font-bold` at a call site.

## Radius and type

Radius commits to 6 / 20 / 40 / 999 and deliberately skips the 8-12px middle
ground: `rounded-chip`, `rounded-btn`, `rounded-card`, `rounded-pill`.

Tracking is size-specific, never one value everywhere: display tightens to
`-0.03em` while small text opens to `+0.005em`. Leading moves inversely, 1.05 on
display through 1.55 on body. Running text is capped with `.measure` (65ch).
Interactive elements carry `.tap` for a 44px hit area.

## Adding a page

1. Add the route under `app/`.
2. Add the link to `lib/nav.ts`, header and footer both read from it.
3. Compose from `components/sections.tsx` rather than writing fresh markup.

## Before this goes anywhere public

- Replace every image, see [ASSETS.md](ASSETS.md).
- Caixa de Crédito is a fictional bank. Every rate, fee, figure and statistic in
  the copy is invented. Real financial promotions are regulated: in Portugal they
  must be fair, clear and not misleading, and an unauthorised firm cannot
  publish them at all.
- `index.html` at the repo root is an earlier standalone concept page, kept for
  reference. It is not part of the Next build and can be deleted.

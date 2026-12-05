# Debrapay

Marketing site for Debrapay, a fictional Portuguese retail bank. Next.js App Router,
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
| Type      | Manrope via `next/font/google`, variable, body 500 / display 700–800  |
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
Tailwind utilities (`bg-accent`, `text-slate`, `rounded-card`).

| Token                 | Value     | Role                                             |
| --------------------- | --------- | ------------------------------------------------ |
| `--color-accent`      | `#C9F24D` | Electric lime. Takes **ink** text, never white   |
| `--color-accent-deep` | `#486600` | Accent as text on light grounds                  |
| `--color-ink`         | `#0B0B0F` | Text, every dark ground and the primary button   |
| `--color-canvas`      | `#FFFFFF` | Page ground                                      |
| `--color-lifted`      | `#F4F4F5` | Nested sections, cards, quiet fills              |
| `--color-slate`       | `#6E6E78` | Muted secondary text                             |

Tints for section grounds: `blush`, `butter`, `sky`, `mint`, `lilac`.

Two rules the palette depends on:

- **Accent never carries white text.** Lime is bright; solid accent surfaces
  take ink. Use `accent-deep` when the accent itself must be the text.
- **Type is bold and tight.** Body sits at weight 500, headings at 700, and the
  display steps track as tight as `-0.045em`.

## Radius and type

Radius commits to 8 / 14 / 28 / 999: `rounded-chip`, `rounded-btn`,
`rounded-card`, `rounded-pill`. Buttons are pills; inputs and menus use the
14px step.

Tracking is size-specific, never one value everywhere: display tightens to
`-0.045em` while small text opens to `+0.005em`. Leading moves inversely, 0.98 on
display through 1.55 on body. Running text is capped with `.measure` (65ch).
Interactive elements carry `.tap` for a 44px hit area.

## Adding a page

1. Add the route under `app/`.
2. Add the link to `lib/nav.ts`, header and footer both read from it.
3. Compose from `components/sections.tsx` rather than writing fresh markup.

## Before this goes anywhere public

- Replace every image, see [ASSETS.md](ASSETS.md).
- Debrapay is a fictional bank. Every rate, fee, figure and statistic in
  the copy is invented. Real financial promotions are regulated: in Portugal they
  must be fair, clear and not misleading, and an unauthorised firm cannot
  publish them at all.
- `index.html` at the repo root is an earlier standalone concept page, kept for
  reference. It is not part of the Next build and can be deleted.

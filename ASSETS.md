# Caixa de Crédito, asset production brief

Every photographic, video and rendered asset the site needs, with the spec to
produce it at. Nothing here ships as a placeholder into production.

All photographic slots are defined in one file, [`lib/images.ts`](lib/images.ts).
Replace the `src` of a slot and the whole site updates; no component changes.

The images currently referenced are free-licensed Unsplash stand-ins so the
build looks finished while you shoot. **Replace all of them before launch.**
They are stock, other sites use them, and they are not art-directed for Caixa de Crédito.

---

## 1. Brand assets (make these first)

| Asset           | Spec                            | Where it appears               | Status                                                                                  |
| --------------- | ------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------- |
| Wordmark / logo | SVG, single colour + reversed   | Header, footer, favicon        | **Drawn in code**, `components/wordmark.tsx`. Replace with the real mark when designed. |
| Favicon set     | 32×32 + 180×180 PNG, `icon.svg` | Browser tab, iOS home screen   | Not yet made, add to `app/icon.svg` and `app/apple-icon.png`                            |
| OG share image  | 1200×630 PNG                    | Link previews on social / chat | Not yet made, add to `app/opengraph-image.png`                                          |

## 2. Debit card renders

The card is currently **drawn in CSS** (`components/card-mock.tsx`), sharp at
any size, zero bytes, and easy to restyle. Replace it with real renders once
the physical card design is signed off.

| Asset                 | Spec                                  | Notes                                                      |
| --------------------- | ------------------------------------- | ---------------------------------------------------------- |
| Card front, flat      | 2000×1262 PNG, transparent background | 1.586:1, the ISO/IEC 7810 ID-1 ratio real cards use        |
| Card front, 3/4 angle | 2400×1800 PNG, transparent            | For hero compositions                                      |
| Card back             | 2000×1262 PNG, transparent            | Fees/terms pages                                           |
| Metal card (Premium)  | 2400×1800 PNG, transparent            | `/premium`, needs to read visibly heavier than the plastic |
| Card colour variants  | one render per colour                 | `/premium` mentions custom colours                         |

**Do not put a real card number, a real name, or a real IBAN on a render.**
Use an obviously invalid BIN and a fictional name.

## 3. Photography

| Slot id                | Used on                                        | Aspect         | Serve at  | The shot                                                                                            |
| ---------------------- | ---------------------------------------------- | -------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `hero-portrait`        | Home hero                                      | 4:5 portrait   | 1200×1500 | One person, mid-action with their phone, natural light, environment visible. Not smiling at camera. |
| `savings-couple`       | Home, current account, joint accounts, savings | 3:2 landscape  | 1400×933  | Two people in a domestic moment that implies a shared financial decision.                           |
| `loans-keys`           | Home, current account, loans, business         | 3:2 landscape  | 1200×800  | Object-led still: keys, a door, a set of tools. The thing borrowed for, not the money.              |
| `business-owners`      | Home, joint accounts, business                 | 16:9 landscape | 1400×788  | Two owners in their own premises, working, not posed in front of a till.                            |
| `business-tailor`      | Investments, business hero                     | 16:9 landscape | 1200×675  | A single trader mid-task with a laptop nearby. Craft in frame.                                      |
| `testimonial-portrait` | Home testimonial, investments                  | 16:9 landscape | 1200×675  | Shot to be overlaid with text at 40% opacity, needs a quiet left third and no busy highlights.      |
| `towers`               | Home, branch band                              | 3:2 landscape  | 1400×933  | Architecture, shot flat-on. Two tall buildings side by side, rendered in colour.                    |

**Format:** shoot RAW, deliver 16-bit TIFF masters, export web copies as AVIF +
WebP. `next/image` generates both, see `next.config.ts`.

**Art direction:** natural light, no studio backdrops, no handshake-over-desk
stock clichés, no one holding a fan of banknotes. Faces of real customers need
a signed model release before they go near a bank's marketing.

## 4. Video

Two background loops are wired in, declared in [`lib/video.ts`](lib/video.ts)
and played by `components/background-video.tsx`.

| Slot                | File                                           | Used on                       | Source               |
| ------------------- | ---------------------------------------------- | ----------------------------- | -------------------- |
| `heroMeeting`       | `public/video/hero-meeting.mp4` (2.1 MB)       | Home hero stage               | Pixabay video 46283  |
| `corporateBuilding` | `public/video/corporate-building.mp4` (2.5 MB) | Business account closing band | Pixabay video 133366 |
| `legal`             | `public/video/legal.mp4` (0.6 MB)              | Help centre closing band      | Pixabay video 198898 |
| `street`            | `public/video/street.mp4` (5.5 MB)             | Home closing band             | Pixabay video 31360  |

`legal.mp4` was re-encoded from the source, which was 13 MB at its smallest
published size. It is trimmed to 10s, scaled to 1280 wide, stripped of audio
and encoded at CRF 30, which brought it to 654 KB. Do the same to anything
that arrives over about 3 MB:

```bash
ffmpeg -i source.mp4 -t 10 -vf "scale=1280:-2,fps=25" -an   -c:v libx264 -crf 30 -preset slow -movflags +faststart out.mp4
```

`street.mp4` is still 5.5 MB and should get the same treatment.

All are **Pixabay Content Licence**, free for commercial use, no attribution
required, and they may be modified. They are downloaded into the repo rather
than hotlinked, because Pixabay asks you not to hotlink their CDN.

**Replace them anyway.** They are generic stock; the hero is the one frame that
should be unmistakably yours.

| Asset                  | Spec                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| Hero loop              | 8–12s, silent, 1920×1080, H.264 MP4 **+ WebM**, target under 3 MB, poster frame required |
| Product explainer      | 30–60s, captioned (burned-in or WebVTT), 1080p                                           |
| Online banking capture | Record at 2× on a 1440×900 desktop viewport                                              |

The component already handles the two things people usually get wrong: it ships
a poster image underneath the video (what slow connections actually see), and it
serves **only** the poster to anyone whose OS asks for reduced motion, the
video file is never fetched for them.

Current posters are the clips' own preview frames at 640px wide, which is fine
as a fallback but soft if it ever renders large. Export a proper 1920×1080
poster from your own footage.

## 5. Product screenshots

Currently none. There is no mobile app, so do not commission phone mockups:
the product is online banking in a browser. If you add screenshots of it:

- Capture at 2× on a desktop viewport, never upscale a 1× capture.
- Use fictional transactions with plausible Portuguese merchant names and amounts.
- Never screenshot a real account. Any balance, IBAN, NIB, card number or customer
  name in a screenshot must be fabricated.

## 6. Compliance notes on assets

- Every rate shown in an image must match the rate in the page copy, and both
  need a "correct as of" date.
- Any image implying a customer outcome ("she saved €4,000") needs evidence on
  file, or it is a misleading financial promotion.
- Investment imagery cannot imply guaranteed returns, no up-and-to-the-right
  arrows next to a fund name.

---

## Replacing a stand-in

1. Drop the file in `public/images/`.
2. Point the slot at it in `lib/images.ts`:

   ```ts
   heroPortrait: {
     id: "hero-portrait",
     src: "/images/hero-portrait.avif",
     alt: "…",
     width: 1200,
     height: 1500,
   },
   ```

3. Remove `images.remotePatterns` from `next.config.ts` once nothing points at
   Unsplash any more.

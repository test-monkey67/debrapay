import { ImageResponse } from "next/og";

/**
 * The card that appears when a Caixa de Crédito link is pasted into a chat, a post
 * or a message. Generated rather than committed as a PNG, so it stays in
 * step with the palette and there is no binary to re-export by hand.
 *
 * Rendered once at build: the route is static, so nothing here runs per
 * request.
 *
 * The debit card is the one drawn in components/card-mock.tsx, rebuilt
 * here rather than imported: that component is Tailwind classes, and
 * this renderer only reads inline styles. The values are the same ones,
 * so the two stay recognisably the same object. If the industrial design
 * is ever signed off and CardMock becomes a rendered asset (see
 * ASSETS.md), this should point at the same asset.
 */

export const alt = "Caixa de Crédito, private bank";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CORAL = "#ff7a45";
const INK = "#141413";
const CANVAS = "#f3f0ee";

/**
 * DM Sans, fetched as the wordmark's own face rather than settling for
 * whatever sans the renderer defaults to.
 *
 * The old User-Agent is deliberate. Google serves woff2 to anything it
 * believes can read it, and the renderer behind ImageResponse cannot;
 * asking as an older browser gets plain woff back.
 *
 * Wrapped, because this is a network call inside a build. A font that
 * cannot be reached should cost the card its typeface, not the deploy.
 */
async function dmSans() {
  try {
    const css = await fetch(
      "https://fonts.googleapis.com/css2?family=DM+Sans:wght@500",
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 6.1; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/27.0.1453.110 Safari/537.36",
        },
      },
    ).then((response) => response.text());

    const url = css.match(/src:\s*url\((https:[^)]+)\)/)?.[1];
    if (!url) return null;

    const data = await fetch(url).then((response) => response.arrayBuffer());
    return {
      name: "DM Sans",
      data,
      weight: 500 as const,
      style: "normal" as const,
    };
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const font = await dmSans();

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        backgroundColor: CORAL,
        color: "#ffffff",
        fontFamily: "DM Sans",
        overflow: "hidden",
      }}
    >
      {/* ---- Lockup, held to the left third -------------------------- */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          paddingLeft: 76,
        }}
      >
        {/* Tracking tightens as the wordmark grows, the same way the
              display scale does on the site. At this size the site's
              -0.03em is not enough; large type reads loose long before
              it reads tight. */}
        <div
          style={{
            fontSize: 132,
            fontWeight: 500,
            letterSpacing: "-0.05em",
            lineHeight: 1,
          }}
        >
          Caixa de Crédito
        </div>
        {/* The one uppercase scale the type system has: the eyebrow,
              and the card's own "DEBIT", are both caps opened up rather
              than a second sentence-case line. Set in the same case as
              the wordmark it would read as a continuation of it instead
              of as a footing under it. */}
        <div
          style={{
            fontSize: 26,
            fontWeight: 500,
            letterSpacing: "0.22em",
            lineHeight: 1,
            marginTop: 26,
            /* Tracking leaves a gap after the last letter; pulling the
                 line back by half of it squares the left edge up with
                 the M above. */
            marginLeft: 3,
          }}
        >
          PRIVATE BANK
        </div>
      </div>

      {/* ---- The card, entering from the right ----------------------- */}
      {/* Tilted and run off the edge rather than laid out flat and
            whole. A card shown complete and square is a product shot; a
            card caught halfway into the frame reads as one being handed
            over, and the crop is what implies there is more of it than
            the picture is showing.

            Everything on it is therefore held to its left half. The
            component this is taken from puts "DEBIT" top-right and the
            expiry bottom-right, which is exactly where the edge cuts:
            kept, they would read as a mistake rather than as a crop. */}
      <div
        style={{
          position: "absolute",
          top: 122,
          right: -110,
          width: 620,
          height: 391,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 36,
          borderRadius: 30,
          transform: "rotate(-15deg)",
          /* The card's four colours, from card-mock, but running to
               the bottom-left instead of the bottom-right. On its own
               the card is read whole and the navy sits in the corner;
               here that corner is past the edge of the frame, which
               left the visible half a coral rectangle on a coral
               ground. Turned this way the deep end pools where the card
               is actually in shot, and it separates. */
          backgroundImage:
            "linear-gradient(200deg, #ff8f57 0%, #ff7a45 30%, #e2542a 62%, #0f2136 100%)",
          /* A hairline, not a shadow. Separation on this brand is a
               line or a fill; nothing glows. */
          border: "1px solid rgba(255,255,255,0.3)",
        }}
      >
        {/* Valley motif, echoing the name. Same two strokes as the
              component, at the same weight. */}
        <svg
          width="620"
          height="391"
          viewBox="0 0 400 252"
          fill="none"
          preserveAspectRatio="none"
          style={{ position: "absolute", top: 0, left: 0, opacity: 0.16 }}
        >
          <path
            d="M-20 200L120 96l80 62 90-92 130 84"
            stroke="#FFF9F5"
            strokeWidth="1.5"
          />
          <path
            d="M-20 232L120 128l80 62 90-92 130 84"
            stroke="#FFF9F5"
            strokeWidth="1.5"
          />
        </svg>

        <div style={{ display: "flex" }}>
          <span
            style={{
              fontSize: 29,
              letterSpacing: "-0.02em",
              color: INK,
            }}
          >
            Caixa de Crédito
          </span>
        </div>

        {/* Chip */}
        <div
          style={{
            display: "flex",
            width: 62,
            height: 46,
            borderRadius: 8,
            backgroundImage:
              "linear-gradient(135deg, #f7e2bd 0%, #d9ac63 45%, #f7e2bd 100%)",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column" }}>
          <span
            style={{
              fontSize: 26,
              letterSpacing: "0.14em",
              color: CANVAS,
            }}
          >
            4821 6640 0293 5517
          </span>
          <span
            style={{
              fontSize: 16,
              letterSpacing: "0.1em",
              marginTop: 12,
              color: "rgba(243,240,238,0.72)",
            }}
          >
            A. WHITLOCK
          </span>
        </div>
      </div>
    </div>,
    { ...size, fonts: font ? [font] : undefined },
  );
}

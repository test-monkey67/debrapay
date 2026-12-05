"use client";

import { Snowflake, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import type { Card, CardSecrets } from "@/lib/bank/types";
import { StatusPill } from "./ui";

/**
 * A card, drawn.
 *
 * The marketing site draws a card that is a picture; this one carries a
 * real card's four last digits, name and expiry, so it has to behave like
 * the plastic does. That means the frozen state is the frost the site
 * already defines, creeping down from the top edge rather than a grey
 * veil, and the number is masked here and only ever unmasked in place,
 * for as long as the API says it may be.
 *
 * Everything below the type is a layer of the same object, back to front:
 * the laminate the artwork is printed on, the glaze falling across it,
 * the security print buried in it, then the chip, the contactless mark
 * and the patch — the three parts of a card you can feel. None of it is
 * decoration for its own sake: a card is a security document, and the
 * printing is the part you check it by.
 *
 * Text takes its colour from where it lands. Coral carries ink, so nearly
 * all of the type here is ink — the number and the cardholder's name
 * included. White on the accent they sit on measures about 2.3:1. Only the
 * two blocks at the right of the bottom row land where the gradient has
 * gone dark, and only those are white.
 */
export function CardFace({
  card,
  secrets,
}: {
  card: Card;
  secrets?: CardSecrets | null;
}) {
  const t = useT();
  const pan = secrets?.pan
    ? group(secrets.pan)
    : `•••• •••• •••• ${card.last4}`;
  const dead = card.status === "blocked";
  return (
    <div
      data-frozen={card.status === "frozen"}
      className="relative aspect-[1.586/1] w-full max-w-[26rem] overflow-hidden rounded-[1.4rem]"
      style={{
        // The brand's gradient, on its own. No shade laid over it: the
        // card is accent, and the only dark on it is the corner the
        // gradient already had.
        //
        // Which corner that is, matters, because the type has to sit on
        // it. At 145deg the dark falls to the bottom right — so the name,
        // down at the bottom left, is on the same full accent as the top
        // of the card, and takes ink like the rest of it. Only the expiry
        // and the CVC, out at the right, land where the artwork has gone
        // dark, and only they are set in white.
        //
        // This is the honest way round. Darkening half the card so white
        // type would work was the wrong trade: accent takes ink at 7:1, and
        // a card that reads dark is not the card.
        backgroundColor: "#0b0b0f",
        backgroundImage:
          "linear-gradient(145deg, #31313a 0%, #1a1a21 42%, #0b0b0f 100%)",
        // A laminate catches the light along its top edge, sits close to
        // the page at its bottom, and throws the rest of itself forward.
        boxShadow:
          "inset 0 1px 0 rgb(255 249 245 / 0.32), 0 18px 34px -22px rgb(15 33 54 / 0.75), 0 2px 4px -2px rgb(15 33 54 / 0.3)",
      }}
    >
      {/* The glaze: a soft box of light off the top right, and the narrow
          band of it caught in the curve of the plastic. Two strengths,
          because one reads as a wash and two read as a reflection. */}
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(90% 120% at 88% -6%, rgb(201 242 77 / 0.45) 0%, rgb(201 242 77 / 0.06) 42%, rgb(201 242 77 / 0) 72%), linear-gradient(196deg, rgb(255 255 255 / 0) 56%, rgb(255 255 255 / 0.06) 66%, rgb(255 255 255 / 0) 76%)",
        }}
      />

      {/* The security print. All of it is far too faint to read as a
          drawing — that is the point. It is the texture under the ink, the
          thing that says a printer made this rather than a browser. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 252"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        {/* The valley from the guide's card, twice and a hair apart. The
            second pass is what makes it read as line-work rather than as a
            rule somebody drew on a screen. */}
        <g stroke="#FFF9F5">
          <path
            d="M-20 200L120 96l80 62 90-92 130 84"
            strokeWidth="1.4"
            strokeOpacity="0.16"
          />
          <path
            d="M-20 207L120 103l80 62 90-92 130 84"
            strokeWidth="1"
            strokeOpacity="0.09"
          />
          <path
            d="M-20 232L120 128l80 62 90-92 130 84"
            strokeWidth="1.4"
            strokeOpacity="0.16"
          />
        </g>
        {/* A rosette off the top corner, the sort of thing a security
            printer buries in a guilloche. The corner clips it, which is
            what a pattern does when it runs off a plate. */}
        <g stroke="#FFF9F5" strokeOpacity="0.11">
          <ellipse cx="374" cy="30" rx="24" ry="24" />
          <ellipse cx="374" cy="30" rx="32" ry="32" />
          <ellipse cx="374" cy="30" rx="40" ry="40" />
          <ellipse cx="374" cy="30" rx="48" ry="48" />
        </g>
      </svg>

      <div className="relative flex h-full flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <span className="text-[1.05rem] font-extrabold tracking-[-0.04em] text-canvas">
            Debrapay
          </span>
          {/* Ink at full strength, not a faded ink. A faded one clears
              4.5:1 on the lightest accent and fails on the mid tone the
              corner actually is, and a real card prints the type in the
              same ink as the issuer's name anyway — the hierarchy between
              them is the size and the tracking, not the opacity. */}
          <span className="text-[0.7rem] tracking-[0.16em] text-canvas/60 uppercase">
            {card.kind === "virtual"
              ? t("bank.cards.virtual")
              : t("card.mock.debit")}
          </span>
        </div>

        {/* Row gaps rather than a percentage of the card's height: a
            percentage gap on a column container is resolved against a
            height the flex algorithm has not settled yet, and browsers
            that cannot resolve it drop the gap to nothing. */}
        <div className="mt-auto flex flex-col gap-3">
          {/* The three things a hand finds without looking: the chip, the
              mark for the reader, and the patch you tilt. */}
          <div className="flex items-center gap-2.5">
            <Chip />
            <Contactless />
            {/* The patch takes the far end of the row, level with the
                chip. It carries the width itself: put the percentage on
                the hologram inside an auto-sized wrapper and it is
                measuring a box that is measuring it. */}
            <span className="ml-auto block w-[11%] shrink-0">
              <Hologram />
            </span>
          </div>

          <p
            className="tnum text-[clamp(0.9rem,0.75rem+0.85vw,1.4rem)] leading-none tracking-[0.06em] text-canvas"
            // Relief, not a shadow: the numerals are pressed into the
            // plastic, so the lit edge is below them and the shade above.
            style={{
              textShadow: "0 1px 0 rgb(255 249 245 / 0.22)",
            }}
          >
            {pan}
          </p>

          {/* The row splits, and has to: the name sits on accent and the
              expiry sits where the gradient has gone dark, so the two ends
              of the same line are printed in different inks. A card whose
              artwork is two-toned does it this way round too — the type
              inverts where the art does, rather than the art being
              flattened so one colour of type can sit on it. */}
          <div className="flex items-end justify-between gap-4 text-sm">
            <span className="min-w-0 text-canvas">
              <span className="block text-[0.6875rem] tracking-[0.08em] text-canvas/55 uppercase">
                {t("card.cardholder")}
              </span>
              <span className="block truncate font-semibold">
                {card.nameOnCard}
              </span>
            </span>
            <span className="shrink-0 text-right text-canvas">
              <span className="block text-[0.6875rem] tracking-[0.08em] text-canvas/55 uppercase">
                {t("card.expires")}
              </span>
              <span className="tnum block font-semibold">{card.expiry}</span>
            </span>
            {secrets ? (
              <span className="shrink-0 text-right text-canvas">
                <span className="block text-[0.6875rem] tracking-[0.08em] text-canvas/55 uppercase">
                  {t("card.cvc")}
                </span>
                <span className="tnum block font-semibold">{secrets.cvc}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* The frost sits above everything and thaws upward. A blocked card
          gets a straight veil instead: it is not resting, it is gone. */}
      <div
        aria-hidden="true"
        className="frost absolute inset-0 bg-canvas/45 backdrop-blur-[2px]"
      >
        <span className="absolute bottom-5 left-5 flex items-center gap-2 text-sm font-medium text-ink sm:bottom-6 sm:left-6">
          <Snowflake className="size-4" strokeWidth={2} />
          {t("card.frozen")}
        </span>
      </div>
      {dead ? (
        <div className="absolute inset-0 flex items-center justify-center bg-ink/65 text-canvas backdrop-blur-[1px]">
          <span className="flex items-center gap-2 text-sm font-medium">
            <X className="size-4" strokeWidth={2} />
            {t("card.cancelled")}
          </span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The chip. Six pads in two rows of three, cut from one sheet of gold and
 * separated by the dark the sheet is cut out of — drawn the other way
 * round, with lines on top of a gold rectangle, it reads as a sticker.
 *
 * The gold is a ramp rather than a colour: a light face catching the light
 * at the top left, the deep tone where the sheet turns away, and enough of
 * a bounce at the far edge that it does not look flat. A chip drawn in one
 * gold is the single thing most likely to give the card away as CSS.
 */
function Chip() {
  return (
    <span
      aria-hidden="true"
      className="relative block aspect-[13/10] w-[15%] shrink-0 rounded-[12%]"
      style={{
        backgroundColor: "#7a5a1e",
        boxShadow:
          "0 1px 2px rgb(40 20 0 / 0.45), inset 0 0 0 0.5px rgb(255 240 200 / 0.35)",
      }}
    >
      <span className="absolute inset-[3%] grid grid-cols-3 grid-rows-2 gap-px overflow-hidden rounded-[8%]">
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            style={{
              backgroundImage:
                "linear-gradient(138deg, #fbebc6 0%, #e0b76d 38%, #b98c36 72%, #e6c37e 100%)",
            }}
          />
        ))}
      </span>
      {/* One glint across the whole chip, over every pad at once. A
          highlight per pad reads as six objects. */}
      <span
        className="absolute inset-0 rounded-[12%]"
        style={{
          backgroundImage:
            "linear-gradient(120deg, rgb(255 255 255 / 0.55) 0%, rgb(255 255 255 / 0) 42%)",
        }}
      />
    </span>
  );
}

/**
 * The mark for the reader: four arcs off a common centre, widest last.
 *
 * Printed in ink rather than in white. It sits high on the card, where
 * the gradient is still full accent, and white on that is about 1.4:1 —
 * a mark nobody can see. On a light card the mark is printed in the same
 * ink as everything else anyway, which is also why it reads here.
 */
function Contactless() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="w-[11%] shrink-0"
    >
      <g
        stroke="#ffffff"
        strokeOpacity="0.75"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <path d="M1.24 7.76A6 6 0 0 1 1.24 16.24" />
        <path d="M3.72 5.28A9.5 9.5 0 0 1 3.72 18.72" />
        <path d="M6.19 2.81A13 13 0 0 1 6.19 21.19" />
        <path d="M8.67 0.33A16.5 16.5 0 0 1 8.67 23.67" />
      </g>
    </svg>
  );
}

/**
 * The patch you tilt, drawn as what it does when you tilt it: a rainbow
 * running across it, with the diffraction lines a hologram is made of
 * struck through at an angle. Small and off to one side, the way it is on
 * a real card — a hologram that is the loudest thing on the card is a
 * hologram on a credit card advertisement.
 */
function Hologram() {
  return (
    <span
      aria-hidden="true"
      className="relative block aspect-square w-full overflow-hidden rounded-[22%]"
      style={{
        backgroundImage:
          "linear-gradient(115deg, #d8e9ff 0%, #f6cfe6 16%, #ffe6ad 33%, #c6f0d6 50%, #d5cfff 67%, #ffd6c2 84%, #d8e9ff 100%)",
        boxShadow:
          "inset 0 0 0 0.5px rgb(255 255 255 / 0.55), 0 1px 2px rgb(15 33 54 / 0.25)",
      }}
    >
      <span
        className="absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(58deg, rgb(255 255 255 / 0.8) 0 1px, rgb(255 255 255 / 0) 1px 3px)",
          opacity: 0.4,
        }}
      />
    </span>
  );
}

/** A one-line state, for lists and headers where the face is not shown. */
export function CardState({ card }: { card: Card }) {
  const t = useT();
  if (card.status === "frozen")
    return <StatusPill tone="info">{t("card.frozen")}</StatusPill>;
  if (card.status === "blocked")
    return <StatusPill tone="alert">{t("card.cancelled")}</StatusPill>;
  if (card.status === "ordered")
    return (
      <StatusPill tone="caution" waiting>
        {t("card.onItsWay")}
      </StatusPill>
    );
  return <StatusPill tone="credit">{t("card.active")}</StatusPill>;
}

function group(pan: string) {
  return pan
    .replace(/\s/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

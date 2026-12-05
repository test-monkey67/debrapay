"use client";

import Image from "next/image";
import type { ImageSlot } from "@/lib/images";
import { useInView } from "./reveal";

/**
 * A card split down the middle: copy on a tinted panel, photograph beside
 * it, and one word set over the photograph.
 *
 * The word rises and sharpens as the card comes into view rather than on
 * load, because inside a carousel most of these are off to the side when
 * the page first paints.
 */
export function SplitCard({
  title,
  body,
  word,
  image,
  tone,
}: {
  title: string;
  body: string;
  /** One word, laid over the photograph. */
  word: string;
  image: ImageSlot;
  /** Tailwind class for the copy panel's ground. */
  tone: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className="card-lift grid h-full overflow-hidden rounded-card bg-lifted sm:grid-cols-2"
    >
      {/* Each panel rounds only the corners that face out of the card */}
      <div
        className={`flex flex-col justify-center rounded-t-card p-8 sm:rounded-tr-none sm:rounded-bl-card sm:p-10 ${tone}`}
      >
        <h3 className="text-h3">{title}</h3>
        <p className="mt-3 text-ink-soft">{body}</p>
        <span
          aria-hidden="true"
          className="mt-8 flex size-10 items-center justify-center rounded-full bg-canvas/70 text-lg transition-transform duration-300 ease-out-strong group-hover:translate-x-1"
        >
          →
        </span>
      </div>

      <div className="relative isolate min-h-[13rem] overflow-hidden rounded-b-card sm:rounded-bl-none sm:rounded-tr-card">
        {/* A soft floor under the word, so it holds on a bright frame */}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(11,11,15,0.42)_0%,rgba(11,11,15,0.1)_55%,rgba(11,11,15,0)_100%)]" />
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="(max-width: 640px) 86vw, (max-width: 1024px) 35vw, 28vw"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <span
          aria-hidden="true"
          className={`absolute top-1/2 left-6 -translate-y-1/2 select-none text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-[-0.04em] text-canvas transition-[opacity,transform,filter] duration-700 ease-out-soft ${
            inView
              ? "translate-x-0 opacity-95 blur-0"
              : "translate-x-2 opacity-0 blur-[6px]"
          }`}
        >
          {word}
        </span>
      </div>
    </div>
  );
}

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
 * the page first paints and the movement would be spent where nobody is
 * looking. See useInView for what happens when the observer cannot run.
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
      className="grid h-full overflow-hidden rounded-card sm:grid-cols-2"
    >
      {/* Each panel rounds only the corners that face out of the card:
          stacked, the copy is on top; side by side, it is on the left. */}
      <div
        className={`flex flex-col justify-center rounded-t-card p-8 sm:rounded-tr-none sm:rounded-bl-card sm:p-10 ${tone}`}
      >
        <h3 className="text-h3">{title}</h3>
        <p className="mt-3 text-slate">{body}</p>
      </div>

      <div className="relative isolate min-h-[13rem] overflow-hidden rounded-b-card sm:rounded-bl-none sm:rounded-tr-card">
        {/* A soft floor under the word, so it holds on a bright frame */}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(20,20,19,0.42)_0%,rgba(20,20,19,0.12)_55%,rgba(20,20,19,0)_100%)]" />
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
          className={`absolute left-6 top-1/2 -translate-y-1/2 select-none text-[clamp(2rem,4vw,3rem)] font-medium tracking-[-0.03em] text-canvas transition-[opacity,transform,filter] duration-700 ease-out-soft ${
            inView
              ? "translate-x-0 opacity-90 blur-0"
              : "translate-x-2 opacity-0 blur-[6px]"
          }`}
        >
          {word}
        </span>
      </div>
    </div>
  );
}

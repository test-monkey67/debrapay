"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A muted, looping background video with a poster fallback.
 *
 * Anyone who has asked their OS for reduced motion gets the poster frame
 * instead of a moving image, and the video is never even fetched for them.
 */
export function BackgroundVideo({
  src,
  srcMobile,
  poster,
  className = "",
  /** Tailwind gradient/overlay classes painted over the video. */
  overlayClassName = "",
  /** CSS mask, e.g. to dissolve the footage into the page ground. */
  maskImage,
}: {
  src: string;
  /** Narrow-viewport encode. The browser picks before it fetches. */
  srcMobile?: string;
  poster: string;
  className?: string;
  overlayClassName?: string;
  maskImage?: string;
}) {
  const [motionOk, setMotionOk] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionOk(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Some browsers refuse the autoplay attribute but allow a scripted play().
  useEffect(() => {
    if (motionOk) void videoRef.current?.play().catch(() => {});
  }, [motionOk]);

  return (
    <div
      className={`absolute inset-0 -z-10 overflow-hidden ${className}`}
      style={maskImage ? { maskImage, WebkitMaskImage: maskImage } : undefined}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={poster}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {motionOk ? (
        <video
          ref={videoRef}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 h-full w-full object-cover"
        >
          {/* Order matters: the browser takes the first source whose media
              matches, so the phone encode has to come first. It decides
              before fetching, so the desktop file is never downloaded on a
              phone. */}
          {srcMobile ? (
            <source
              src={srcMobile}
              type="video/mp4"
              media="(max-width: 640px)"
            />
          ) : null}
          <source src={src} type="video/mp4" />
        </video>
      ) : null}
      <div className={`absolute inset-0 ${overlayClassName}`} />
    </div>
  );
}

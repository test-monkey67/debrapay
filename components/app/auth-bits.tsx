"use client";

import { type ReactNode } from "react";
import { ToastProvider } from "./toast";

/**
 * The sign-in screens are outside the banking shell but still need the
 * toast layer, so that a failed sign-in says so in the same place.
 */
export function AuthProviders({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

export function AuthHeading({
  title,
  lead,
}: {
  title: string;
  lead?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="enter-uncover text-[clamp(1.9rem,1.4rem+1.6vw,2.5rem)] leading-[1.05] font-medium tracking-[-0.03em]">
        {title}
      </h1>
      {lead ? (
        <p className="enter text-[0.95rem] leading-relaxed text-slate [--enter-delay:80ms]">
          {lead}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Where a form-level failure lands: above the button, in words, and
 * announced. Field-level problems go under their own fields instead.
 */
export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-btn bg-blush/70 px-4 py-3 text-sm text-alert"
    >
      {children}
    </p>
  );
}

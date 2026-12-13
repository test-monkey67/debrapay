"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

/**
 * The Smartsupp bubble, kept off the signed-in dashboard where it sits on
 * top of the account controls. The settings script stays in the root
 * layout; only the loader is skipped. The effect covers client-side
 * navigation, where a loader already running would otherwise keep the
 * bubble up.
 */
export function SupportChat() {
  const pathname = usePathname();
  const hidden = pathname.startsWith("/banking");

  useEffect(() => {
    const chat = (window as { smartsupp?: (method: string) => void }).smartsupp;
    chat?.(hidden ? "chat:hide" : "chat:show");
  }, [hidden]);

  if (hidden) return null;

  return (
    <>
      <Script
        id="smartsupp-loader"
        src="https://www.smartsuppchat.com/loader.js?"
        strategy="afterInteractive"
      />
      <noscript>
        Powered by{" "}
        <a href="https://www.smartsupp.com" target="_blank" rel="noreferrer">
          Smartsupp
        </a>
      </noscript>
    </>
  );
}

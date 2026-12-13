import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A second dev server in this directory needs its own distDir; Next 16
  // locks `.next/dev` so two cannot share it.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
    // Next 16 rejects any quality not listed here with a 400, so every
    // value used in a `quality` prop has to be declared.
    qualities: [75, 85],
    // Hold optimised variants for 31 days. Each one is only fetched from
    // the remote original once, so a page carrying many photographs does
    // not re-fetch them all every time the cache expires.
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;

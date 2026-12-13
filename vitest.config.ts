import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // The live journey talks to api.debrapay.com and needs a network round
    // trip per call. It only runs when LIVE=1 is set.
    testTimeout: 30_000,
  },
});

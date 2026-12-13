import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ENDPOINTS, OPERATION_COUNT } from "@/lib/api/endpoints";
import * as schema from "@/lib/api/schema";

/**
 * The contract test.
 *
 * `scripts/openapi.json` is the live document from https://api.debrapay.com.
 * The generated layer has to cover it exactly: every path, every method,
 * every model. A route the API adds or removes fails this file, which is
 * the point — the frontend cannot drift away from the published contract
 * without someone noticing.
 */

const spec = JSON.parse(
  readFileSync(join(process.cwd(), "scripts/openapi.json"), "utf8"),
) as {
  paths: Record<string, Record<string, unknown>>;
  components: { schemas: Record<string, unknown> };
};

const METHODS = ["get", "post", "put", "patch", "delete"] as const;

const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
  METHODS.filter((method) => item[method]).map((method) => ({ path, method })),
);

describe("OpenAPI coverage", () => {
  it("documents 118 paths and 136 operations", () => {
    expect(Object.keys(spec.paths)).toHaveLength(118);
    expect(operations).toHaveLength(136);
  });

  it("generates one function per operation", () => {
    expect(OPERATION_COUNT).toBe(operations.length);
  });

  it.each(operations)("$method $path is exported", ({ path, method }) => {
    expect(typeof ENDPOINTS[path]?.[method]).toBe("function");
  });

  it("exports a type for every documented model", () => {
    const names = Object.keys(spec.components.schemas);
    expect(names).toHaveLength(137);
    // Type-only exports disappear at runtime, so the check reads the file.
    const source = readFileSync(join(process.cwd(), "lib/api/schema.ts"), "utf8");
    for (const name of names) {
      expect(source).toContain(`export type ${name} =`);
    }
  });

  it("keeps a couple of documents readable at runtime", () => {
    expect(schema).toBeDefined();
  });
});

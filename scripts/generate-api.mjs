/**
 * Generates the typed API layer from the live OpenAPI document.
 *
 *   node scripts/generate-api.mjs
 *
 * Reads `scripts/openapi.json` (a copy of https://api.debrapay.com/openapi.json)
 * and writes `lib/api/schema.ts` and `lib/api/endpoints.ts`.
 *
 * One exported function per documented operation, so coverage can be counted:
 * the generated file starts with the number of operations it holds.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const spec = JSON.parse(readFileSync(join(root, "scripts/openapi.json"), "utf8"));
const schemas = spec.components?.schemas ?? {};

const METHODS = ["get", "post", "put", "patch", "delete"];

const RESERVED = new Set([
  "delete", "new", "class", "function", "return", "default", "export", "import",
  "const", "let", "var", "in", "of", "for", "if", "else", "switch", "case", "do",
  "while", "try", "catch", "finally", "throw", "typeof", "instanceof", "void",
  "yield", "await", "async", "this", "super", "extends", "implements", "interface",
  "type", "enum", "package", "private", "protected", "public", "static", "null",
  "true", "false", "arguments", "eval",
]);

const pascal = (s) =>
  s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ""))
    .replace(/^(.)/, (c) => c.toUpperCase());

const camel = (s) => {
  const p = pascal(s);
  const out = p.charAt(0).toLowerCase() + p.slice(1);
  return RESERVED.has(out) ? `${out}Call` : out;
};

function tsType(schema, indent = "") {
  if (!schema || typeof schema !== "object") return "unknown";
  if (schema.$ref) return schema.$ref.split("/").pop();
  if (schema.const !== undefined) return JSON.stringify(schema.const);
  if (Array.isArray(schema.enum))
    return schema.enum.map((v) => JSON.stringify(v)).join(" | ");
  if (Array.isArray(schema.anyOf) || Array.isArray(schema.oneOf)) {
    const parts = (schema.anyOf ?? schema.oneOf).map((s) => tsType(s, indent));
    return [...new Set(parts)].join(" | ");
  }
  if (Array.isArray(schema.allOf))
    return schema.allOf.map((s) => tsType(s, indent)).join(" & ");
  const type = schema.type;
  if (type === "array") return `${tsType(schema.items, indent)}[]`;
  if (type === "object" || (type === undefined && schema.properties)) {
    if (!schema.properties) {
      const extra = schema.additionalProperties;
      return extra && typeof extra === "object"
        ? `Record<string, ${tsType(extra, indent)}>`
        : "Record<string, unknown>";
    }
    const required = new Set(schema.required ?? []);
    const inner = indent + "  ";
    const lines = Object.entries(schema.properties).map(
      ([key, value]) =>
        `${inner}${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}${
          required.has(key) ? "" : "?"
        }: ${tsType(value, inner)};`,
    );
    return `{\n${lines.join("\n")}\n${indent}}`;
  }
  if (type === "integer" || type === "number") return "number";
  if (type === "boolean") return "boolean";
  if (type === "string") {
    if (schema.format === "binary") return "Blob";
    return "string";
  }
  if (type === "null") return "null";
  return "unknown";
}

const SCHEMA_NAMES = new Set(Object.keys(schemas));

/** Prefix every documented type name with the `S.` namespace import. */
function qual(type) {
  return type.replace(/\b[A-Za-z_$][\w$]*\b/g, (name) =>
    SCHEMA_NAMES.has(name) ? `S.${name}` : name,
  );
}

function successType(op) {
  const entries = Object.entries(op.responses ?? {}).filter(([code]) =>
    /^2\d\d$/.test(code),
  );
  for (const [, res] of entries) {
    const content = res.content ?? {};
    const json = content["application/json"] ?? Object.values(content)[0];
    if (json?.schema) return qual(tsType(json.schema));
  }
  return "void";
}

/* ---- schema.ts ---------------------------------------------------------- */

const schemaLines = [
  "/**",
  " * The API's own documents, generated from the live OpenAPI specification",
  ` * (DebraPay API ${spec.info.version}, ${Object.keys(spec.paths).length} paths).`,
  " *",
  " * Do not edit by hand: run `node scripts/generate-api.mjs` instead.",
  " */",
  "",
];

for (const [name, schema] of Object.entries(schemas)) {
  const t = tsType(schema);
  schemaLines.push(`export type ${name} = ${t};`, "");
}

/* ---- endpoints.ts ------------------------------------------------------- */

const groups = new Map();
let count = 0;

for (const [path, item] of Object.entries(spec.paths)) {
  for (const method of METHODS) {
    const op = item[method];
    if (!op) continue;
    count += 1;
    const tag = op.tags?.[0] ?? "Miscellaneous";
    if (!groups.has(tag)) groups.set(tag, []);
    groups.get(tag).push({ path, method, op });
  }
}

const used = new Set();

function functionName(op, method, path) {
  const summary = camel(op.summary || "");
  let base = summary || camel(`${method} ${path}`);
  // A summary that names two routes is not a name; fall back to the route,
  // which is always unique and says which version it belongs to.
  if (used.has(base)) base = camel(`${method} ${path.replace(/[{}]/g, "")}`);
  let unique = base;
  for (let n = 2; used.has(unique); n += 1) unique = `${base}${n}`;
  used.add(unique);
  return unique;
}

function signature({ path, method, op }) {
  const params = [...(op.parameters ?? [])];
  const pathParams = params.filter((p) => p.in === "path");
  const queryParams = params.filter((p) => p.in === "query");
  const headerParams = params.filter((p) => p.in === "header");
  const body = op.requestBody?.content?.["application/json"];
  const multipart = op.requestBody?.content?.["multipart/form-data"];

  const fields = [];
  for (const p of pathParams)
    fields.push(
      `  ${p.name}: ${tsType(p.schema) === "string" ? "string" : tsType(p.schema)};`,
    );
  for (const p of queryParams)
    fields.push(
      `  ${p.name}?: ${tsType(p.schema).replace(/ \| null$/, "")};`,
    );
  for (const p of headerParams) {
    const key = camel(p.name);
    fields.push(
      `  ${key}${p.required ? "" : "?"}: ${tsType(p.schema) === "string" ? "string" : tsType(p.schema)};`,
    );
  }
  if (body?.schema) fields.push(`  body: ${qual(tsType(body.schema))};`);
  if (multipart?.schema) fields.push(`  form: FormData;`);

  const args = ["options?: CallOptions"];
  let argName = "";
  if (fields.length) {
    argName = "params";
    args.unshift(`params: {\n${fields.join("\n")}\n}`);
  }

  const query = queryParams.map((p) => `    ${p.name}: params.${p.name},`);
  const headers = headerParams.map(
    (p) => `    ${JSON.stringify(p.name)}: params.${camel(p.name)},`,
  );

  const call = [
    `  return call<${successType(op)}>(`,
    `    "${method.toUpperCase()}",`,
    `    \`${path.replace(/\{(\w+)\}/g, "${params.$1}")}\`,`,
    `    {`,
    query.length ? `      query: {\n${query.join("\n")}\n      },` : "",
    headers.length
      ? `      headers: {\n${headers.join("\n")}\n      } as Record<string, string>,`
      : "",
    body?.schema ? "      body: params.body," : "",
    multipart?.schema ? "      form: params.form," : "",
    `      ...options,`,
    `    },`,
    `  );`,
  ]
    .filter(Boolean)
    .join("\n");

  return { args, call, argName };
}

const registry = new Map();
const endpointLines = [
  "/**",
  " * Every operation the live DebraPay API documents, one function each.",
  " *",
  ` * ${count} operations. Generated from scripts/openapi.json; do not edit by`,
  " * hand. Run `node scripts/generate-api.mjs` after the API changes.",
  " */",
  'import type { CallOptions } from "./client";',
  'import { call } from "./client";',
  "import type * as S from \"./schema\";",
  "",
  `export const OPERATION_COUNT = ${count};`,
  "",
];

for (const [tag, ops] of groups) {
  endpointLines.push(`/* ---- ${tag} ------------------------------------------------ */`, "");
  for (const entry of ops) {
    const name = functionName(entry.op, entry.method, entry.path);
    const row = registry.get(entry.path) ?? {};
    row[entry.method] = name;
    registry.set(entry.path, row);
    const summary = (entry.op.summary ?? "").replace(/\*\//g, "");
    endpointLines.push(`/** ${entry.method.toUpperCase()} ${entry.path} — ${summary} */`);
    endpointLines.push(`export function ${name}(${signature(entry).args.join(", ")}) {`);
    endpointLines.push(signature(entry).call);
    endpointLines.push("}", "");
  }
}

endpointLines.push(
  "/** Every operation, keyed by path and method, for coverage tests. */",
  "export const ENDPOINTS: Record<",
  '  string,',
  '  Partial<Record<"get" | "post" | "put" | "patch" | "delete", unknown>>',
  "> = {",
  ...[...registry].map(
    ([path, methods]) =>
      `  ${JSON.stringify(path)}: { ${Object.entries(methods)
        .map(([method, name]) => `${method}: ${name}`)
        .join(", ")} },`,
  ),
  "};",
);

const text = endpointLines.join("\n");

mkdirSync(join(root, "lib/api"), { recursive: true });
writeFileSync(join(root, "lib/api/schema.ts"), schemaLines.join("\n"));
writeFileSync(join(root, "lib/api/endpoints.ts"), text);

console.log(`schema.ts: ${Object.keys(schemas).length} types`);
console.log(`endpoints.ts: ${count} operations in ${groups.size} groups`);

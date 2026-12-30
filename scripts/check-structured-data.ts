import { readFileSync } from "node:fs";
import { htmlFiles } from "./lib/dist-files.ts";
import { reportProblem } from "./lib/report.ts";

// CI guard over dist/ (run after `npm run build`): each JSON-LD block must be
// valid JSON, an object or array of objects, with a schema.org "@context" and a
// "@type", and no template leftovers. Whether Google grants a rich result can
// only be tested on the live URL (see the /structured-data skill).

const LD_JSON_RE = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

/** Walk every string in a JSON-LD value, flagging obviously unresolved output. */
function leftoverStrings(value: unknown): string[] {
  const bad: string[] = [];
  const visit = (node: unknown): void => {
    if (typeof node === "string") {
      if (node === "undefined" || node.includes("${") || node.includes("[object Object]")) {
        bad.push(node);
      }
    } else if (Array.isArray(node)) {
      node.forEach(visit);
    } else if (node && typeof node === "object") {
      Object.values(node).forEach(visit);
    }
  };
  visit(value);
  return bad;
}

/** Validate a single parsed JSON-LD node (one entry of a graph). Returns error strings. */
function validateNode(node: unknown): string[] {
  if (!node || typeof node !== "object" || Array.isArray(node)) {
    return ["top-level JSON-LD must be an object or an array of objects"];
  }
  const errors: string[] = [];
  const record = node as Record<string, unknown>;
  const context = record["@context"];
  if (typeof context !== "string" || !context.includes("schema.org")) {
    errors.push('missing or non-schema.org "@context"');
  }
  if (typeof record["@type"] !== "string" || record["@type"].length === 0) {
    errors.push('missing "@type"');
  }
  const leftovers = leftoverStrings(node);
  if (leftovers.length > 0) {
    errors.push(`unresolved value(s): ${leftovers.map((s) => JSON.stringify(s)).join(", ")}`);
  }
  return errors;
}

const files = htmlFiles();
const failures: string[] = [];
let blockCount = 0;

for (const file of files) {
  for (const match of readFileSync(file, "utf8").matchAll(LD_JSON_RE)) {
    blockCount++;
    let parsed: unknown;
    try {
      parsed = JSON.parse(match[1]);
    } catch (error) {
      failures.push(`${file}: invalid JSON in JSON-LD block: ${(error as Error).message}`);
      continue;
    }
    const nodes = Array.isArray(parsed) ? parsed : [parsed];
    if (nodes.length === 0) failures.push(`${file}: empty JSON-LD graph`);
    for (const error of nodes.flatMap(validateNode)) failures.push(`${file}: ${error}`);
  }
}

if (failures.length) reportProblem(`${failures.length} structured data problem(s):`, failures);
else console.log(`✓ ${blockCount} JSON-LD blocks on ${files.length} pages are valid.`);

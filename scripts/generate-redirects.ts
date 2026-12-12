import { existsSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { site } from "../src/site.config.ts";
import type { Platform } from "../src/lib/deploy.ts";
import { documentHref, storeUrl, type DocumentRecord } from "../src/lib/documents.ts";
import { loadDocuments } from "./lib/documents.ts";

// Compiles src/redirects/*.csv into the redirect file for site.platform.deploy.
// Also runs before `npm run build`. CSV columns: source,destination,code (code
// defaults to 301); "#" lines are comments. See the /redirects skill.
// Also compiles src/content/documents.yaml: a 301 from each legacy path, and the
// document itself (see src/lib/documents.ts).

const REDIRECTS_DIR = "src/redirects";
const VALID_CODES = new Set(["200", "301", "302", "303", "307", "308"]);
const DEFAULT_CODE = "301";

interface Redirect {
  source: string;
  destination: string;
  code: string;
}

interface FileSection {
  file: string;
  rows: Redirect[];
}

// Max redirects per platform; null = no hard cap.
const PLATFORM_LIMITS: Record<Platform, { max: number; note: string } | null> = {
  cloudflare: {
    max: 2100,
    note: "2,000 static + 100 dynamic; Cloudflare silently drops rules past the cap. Beyond this, use Bulk Redirects.",
  },
  netlify: null, // bound by serialized file size, not a rule count
  vercel: {
    max: 1024,
    note: "shared across redirects + rewrites + headers in vercel.json. Beyond this, use Edge Middleware + Edge Config.",
  },
  amplify: null, // no documented hard quota
};

// Warn as the count nears the cap; the build fails once it exceeds it.
const LIMIT_WARN_RATIO = 0.9;

interface EmitResult {
  output: string;
  count: number; // redirects actually written to the artifact
}

// Split a single CSV line into fields, honoring double-quoted values.
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      fields.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields.map((f) => f.trim());
}

// Parse one CSV file into redirect rows, collecting any validation errors.
function parseRedirectsCsv(fileName: string, content: string, errors: string[]): Redirect[] {
  const rows: Redirect[] = [];
  const lines = content.split(/\r?\n/);

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;

    const [source, destination, codeRaw] = parseCsvLine(raw);

    // Skip the header row.
    if (source === "source" && destination === "destination") return;

    const where = `${fileName}:${index + 1}`;

    if (!source || !destination) {
      errors.push(
        `${where}: each row needs both a "source" and a "destination" (got: ${raw.trim()})`,
      );
      return;
    }

    const code = codeRaw || DEFAULT_CODE;
    if (!VALID_CODES.has(code)) {
      errors.push(`${where}: invalid code "${code}" (allowed: ${[...VALID_CODES].join(", ")})`);
      return;
    }

    rows.push({ source, destination, code });
  });

  return rows;
}

// ── Emitters ────────────────────────────────────────────────────────────────

// Cloudflare Pages and Netlify share the `_redirects` format.
function emitRedirectsFile(sections: FileSection[], platform: Platform): EmitResult {
  const output = "public/_redirects";
  const header = [
    "# GENERATED FILE — do not edit by hand.",
    `# Source: src/redirects/*.csv, src/content/documents.yaml  ·  Build: npm run build:redirects  ·  Platform: ${platform}`,
    "# Format: <from> <to> <status>",
  ].join("\n");

  const blocks = sections.map(
    (s) => `# ${s.file}\n${s.rows.map((r) => `${r.source} ${r.destination} ${r.code}`).join("\n")}`,
  );
  const body = blocks.length > 0 ? blocks.join("\n\n") : "# (no redirects defined yet)";
  writeFileSync(output, `${header}\n\n${body}\n`, "utf-8");
  return { output, count: sections.reduce((n, s) => n + s.rows.length, 0) };
}

// Merge into vercel.json, keeping other keys. Vercel redirects are 3xx only;
// a 200 (proxy/rewrite) goes in `rewrites`.
function emitVercelJson(rows: Redirect[], warnings: string[]): EmitResult {
  const output = "vercel.json";
  const VERCEL_CODES = new Set(["301", "302", "307", "308"]);

  const rewrites = rows
    .filter((r) => r.code === "200")
    .map((r) => ({ source: r.source, destination: r.destination }));
  const redirects = rows
    .filter((r) => {
      if (r.code === "200") return false;
      if (!VERCEL_CODES.has(r.code)) {
        warnings.push(
          `Vercel supports redirect codes 301/302/307/308 — skipped "${r.source}" (code ${r.code}).`,
        );
        return false;
      }
      return true;
    })
    .map((r) => ({ source: r.source, destination: r.destination, statusCode: Number(r.code) }));

  let config: Record<string, unknown> = {};
  if (existsSync(output)) {
    try {
      config = JSON.parse(readFileSync(output, "utf-8"));
    } catch (error) {
      throw new Error(`Could not parse existing ${output}: ${(error as Error).message}`);
    }
  }
  config.redirects = redirects;
  if (rewrites.length) config.rewrites = rewrites;
  else delete config.rewrites;
  writeFileSync(output, `${JSON.stringify(config, null, 2)}\n`, "utf-8");
  return { output, count: redirects.length + rewrites.length };
}

// Amplify Hosting keeps redirects as app settings, with no repo file. This writes
// them in the shape `aws amplify update-app --custom-rules` takes (CI can apply it,
// see ci.yml), or paste it into the console. Rules run top down.
const AMPLIFY_CODES = new Set(["200", "301", "302"]);

// Last rule: an unknown path gets the site's 404 page with a 404 status, URL kept
// ("404-200" is a rewrite). Without it, Amplify serves the home page, a soft 404.
const AMPLIFY_NOT_FOUND = { source: "/<*>", target: "/404.html", status: "404-200" };

// The CSVs use the _redirects syntax: `*` and `:splat` for the wildcard, `:name` for a
// placeholder. Amplify writes both as `<…>`.
const toAmplify = (path: string) =>
  path
    .replace(/\*$/, "<*>")
    .replace(/:splat\b/g, "<*>")
    .replace(/:([a-z_]\w*)/gi, "<$1>");

function emitAmplifyJson(rows: Redirect[], warnings: string[]): EmitResult {
  const output = "redirects.json";
  const entries = rows
    .filter((r) => {
      if (!AMPLIFY_CODES.has(r.code)) {
        warnings.push(
          `Amplify supports codes 200/301/302 — skipped "${r.source}" (code ${r.code}).`,
        );
        return false;
      }
      return true;
    })
    .map((r) => ({
      source: toAmplify(r.source),
      // In a full URL, only the path after the host can hold placeholders.
      target: r.destination.replace(
        /^((?:[a-z]+:\/\/[^/]*)?)(.*)$/i,
        (_, origin: string, path: string) => origin + toAmplify(path),
      ),
      status: r.code,
    }));
  writeFileSync(output, `${JSON.stringify([...entries, AMPLIFY_NOT_FOUND], null, 2)}\n`, "utf-8");
  return { output, count: entries.length };
}

// ── Documents ───────────────────────────────────────────────────────────────

// Cloudflare Pages' _redirects can't proxy another host, so there a Pages Function
// (functions/documents/[file].ts) serves each document from this map.
const DOCUMENTS_MAP = "functions/documents/_documents.json";

// A 301 from each legacy path; elsewhere than Cloudflare, also the 200 rewrite.
function documentRows(
  records: DocumentRecord[],
  store: string,
  platform: Platform,
  errors: string[],
): Redirect[] {
  if (records.length && !store) {
    errors.push(`${records.length} document(s) but site.platform.documentsStore is empty`);
    return [];
  }
  return records.flatMap((d) => [
    ...(platform === "cloudflare"
      ? []
      : [{ source: documentHref(d.id), destination: storeUrl(store, d.file), code: "200" }]),
    ...d.legacy.map((path) => ({ source: path, destination: documentHref(d.id), code: "301" })),
  ]);
}

function writeDocumentsMap(records: DocumentRecord[], store: string, platform: Platform): void {
  const map =
    platform === "cloudflare"
      ? Object.fromEntries(records.map((d) => [d.id, storeUrl(store, d.file)]))
      : {};
  writeFileSync(DOCUMENTS_MAP, `${JSON.stringify(map, null, 2)}\n`, "utf-8");
}

// Warns near the cap; returns an error message past it.
function checkPlatformLimit(platform: Platform, count: number, warnings: string[]): string | null {
  const limit = PLATFORM_LIMITS[platform];
  if (!limit) return null;
  if (count > limit.max) {
    return `${count} redirects exceeds ${platform}'s limit of ${limit.max} (${limit.note})`;
  }
  if (count >= Math.floor(limit.max * LIMIT_WARN_RATIO)) {
    warnings.push(
      `Approaching ${platform}'s ${limit.max}-redirect limit: ${count}/${limit.max} (${limit.note})`,
    );
  }
  return null;
}

// Warn about files left from a previous platform (not vercel.json, which holds other config).
function warnStaleArtifacts(platform: Platform, warnings: string[]): void {
  const redirectsOnlyForCf = platform === "cloudflare" || platform === "netlify";
  if (!redirectsOnlyForCf && existsSync("public/_redirects")) {
    warnings.push(
      `Stale public/_redirects exists but platform is "${platform}" — delete it so it isn't deployed.`,
    );
  }
  if (platform !== "amplify" && existsSync("redirects.json")) {
    warnings.push(`Stale redirects.json exists but platform is "${platform}" — delete it.`);
  }
}

function main(): void {
  const platform = site.platform.deploy as Platform;
  const emitters: Record<Platform, true> = {
    cloudflare: true,
    netlify: true,
    vercel: true,
    amplify: true,
  };
  if (!emitters[platform]) {
    console.error(
      `❌ Unknown deploy platform "${platform}" in site.config.ts. ` +
        `Expected one of: ${Object.keys(emitters).join(", ")}.`,
    );
    process.exit(1);
  }

  console.log(`🔀 Building redirects for platform "${platform}" from src/redirects/*.csv ...`);

  const csvFiles = existsSync(REDIRECTS_DIR)
    ? readdirSync(REDIRECTS_DIR)
        .filter((file) => file.endsWith(".csv"))
        .sort()
    : [];

  const errors: string[] = [];
  const sections: FileSection[] = [];

  for (const file of csvFiles) {
    const content = readFileSync(join(REDIRECTS_DIR, file), "utf-8");
    const rows = parseRedirectsCsv(file, content, errors);
    if (rows.length > 0) sections.push({ file, rows });
  }

  // Documents first: their paths are exact, so a CSV wildcard can't shadow them.
  const store = (site.platform.documentsStore || "").trim();
  const documents = loadDocuments(errors);
  const docRows = documentRows(documents, store, platform, errors);
  const csvSources = new Set(sections.flatMap((s) => s.rows.map((r) => r.source)));
  for (const row of docRows) {
    if (csvSources.has(row.source)) {
      errors.push(`${row.source} is both a document path (documents.yaml) and a CSV source`);
    }
  }
  if (docRows.length) sections.unshift({ file: "documents.yaml", rows: docRows });

  if (errors.length > 0) {
    console.error("❌ Redirect validation failed:");
    for (const error of errors) console.error(`   ${error}`);
    process.exit(1);
  }

  const allRows = sections.flatMap((s) => s.rows);
  const warnings: string[] = [];

  let result: EmitResult;
  switch (platform) {
    case "cloudflare":
    case "netlify":
      result = emitRedirectsFile(sections, platform);
      break;
    case "vercel":
      result = emitVercelJson(allRows, warnings);
      break;
    case "amplify":
      result = emitAmplifyJson(allRows, warnings);
      break;
  }

  writeDocumentsMap(documents, store, platform);
  warnStaleArtifacts(platform, warnings);
  const limitError = checkPlatformLimit(platform, result.count, warnings);
  for (const warning of warnings) console.warn(`⚠️  ${warning}`);

  if (limitError) {
    console.error(`❌ ${limitError}`);
    process.exit(1);
  }

  console.log(`✅ Wrote ${result.output}`);
  console.log(
    `📊 ${result.count} redirect${result.count === 1 ? "" : "s"} from ${csvFiles.length} file(s) and ${documents.length} document(s)`,
  );
}

main();

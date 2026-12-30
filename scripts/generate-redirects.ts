import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { site } from "../src/site.config.ts";
import type { Platform } from "../src/lib/deploy.ts";
import { documentHref, storeUrl, type DocumentRecord } from "../src/lib/documents.ts";
import { loadDocuments } from "./lib/documents.ts";
import {
  deployPlatform,
  mergeVercelJson,
  warn,
  warnIfStale,
  type EmitResult,
} from "./lib/host-files.ts";
import { exitWithProblem } from "./lib/report.ts";

// Compiles src/redirects/*.csv (source,destination,code) and src/content/documents.yaml
// into the redirect file for site.platform.deploy. Also runs before `npm run build`.
// See the /redirects skill.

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

// Splits a CSV line into fields, honoring double-quoted values.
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

function parseRedirectsCsv(fileName: string, content: string, errors: string[]): Redirect[] {
  const rows: Redirect[] = [];
  content.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;

    const [source, destination, codeRaw] = parseCsvLine(line);

    // Skip the header row.
    if (source === "source" && destination === "destination") return;

    const where = `${fileName}:${index + 1}`;

    if (!source || !destination) {
      errors.push(`${where}: each row needs both a "source" and a "destination" (got: ${line})`);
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
  writeFileSync(output, `${header}\n\n${body}\n`);
  return { output, count: sections.reduce((n, s) => n + s.rows.length, 0) };
}

/** Keeps the rows whose code the host supports, and warns about the others. */
function supportedRows(rows: Redirect[], codes: string[], host: string): Redirect[] {
  return rows.filter(({ source, code }) => {
    if (codes.includes(code)) return true;
    warn(`${host} supports codes ${codes.join("/")}: skipped "${source}" (code ${code}).`);
    return false;
  });
}

// Vercel redirects are 3xx only; a 200 (proxy) goes in `rewrites`.
function emitVercelJson(rows: Redirect[]): EmitResult {
  const supported = supportedRows(rows, ["200", "301", "302", "307", "308"], "Vercel");
  const rewrites = supported
    .filter((r) => r.code === "200")
    .map(({ source, destination }) => ({ source, destination }));
  const redirects = supported
    .filter((r) => r.code !== "200")
    .map(({ source, destination, code }) => ({ source, destination, statusCode: Number(code) }));
  return {
    output: mergeVercelJson({ redirects, rewrites: rewrites.length ? rewrites : undefined }),
    count: supported.length,
  };
}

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

// Amplify Hosting keeps redirects as app settings, with no repo file. This writes
// them in the shape `aws amplify update-app --custom-rules` takes (CI can apply it,
// see ci.yml), or paste it into the console. Rules run top down.
function emitAmplifyJson(rows: Redirect[]): EmitResult {
  const output = "redirects.json";
  const entries = supportedRows(rows, ["200", "301", "302"], "Amplify").map((r) => ({
    source: toAmplify(r.source),
    // In a full URL, only the path after the host can hold placeholders.
    target: r.destination.replace(
      /^((?:[a-z]+:\/\/[^/]*)?)(.*)$/i,
      (_, origin: string, path: string) => origin + toAmplify(path),
    ),
    status: r.code,
  }));
  writeFileSync(output, `${JSON.stringify([...entries, AMPLIFY_NOT_FOUND], null, 2)}\n`);
  return { output, count: entries.length };
}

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
  writeFileSync(DOCUMENTS_MAP, `${JSON.stringify(map, null, 2)}\n`);
}

function checkPlatformLimit(platform: Platform, count: number): void {
  const limit = PLATFORM_LIMITS[platform];
  if (!limit) return;
  if (count > limit.max) {
    exitWithProblem(
      `${count} redirects exceeds ${platform}'s limit of ${limit.max} (${limit.note})`,
    );
  }
  if (count >= Math.floor(limit.max * LIMIT_WARN_RATIO)) {
    warn(`Approaching ${platform}'s redirect limit: ${count}/${limit.max} (${limit.note})`);
  }
}

function emit(sections: FileSection[], platform: Platform): EmitResult {
  const rows = sections.flatMap((s) => s.rows);
  switch (platform) {
    case "cloudflare":
    case "netlify":
      return emitRedirectsFile(sections, platform);
    case "vercel":
      return emitVercelJson(rows);
    case "amplify":
      return emitAmplifyJson(rows);
  }
}

const platform = deployPlatform();
const errors: string[] = [];

const csvFiles = existsSync(REDIRECTS_DIR)
  ? readdirSync(REDIRECTS_DIR)
      .filter((file) => file.endsWith(".csv"))
      .sort()
  : [];
const sections: FileSection[] = csvFiles
  .map((file) => ({
    file,
    rows: parseRedirectsCsv(file, readFileSync(join(REDIRECTS_DIR, file), "utf-8"), errors),
  }))
  .filter(({ rows }) => rows.length > 0);

const store = (site.platform.documentsStore || "").trim();
const documents = loadDocuments(errors);
const docRows = documentRows(documents, store, platform, errors);
const csvSources = new Set(sections.flatMap((s) => s.rows.map((r) => r.source)));
for (const { source } of docRows) {
  if (csvSources.has(source)) {
    errors.push(`${source} is both a document path (documents.yaml) and a CSV source`);
  }
}
// Documents first: their paths are exact, so a CSV wildcard can't shadow them.
if (docRows.length) sections.unshift({ file: "documents.yaml", rows: docRows });

if (errors.length) exitWithProblem("Redirect validation failed:", errors);

const { output, count } = emit(sections, platform);
writeDocumentsMap(documents, store, platform);

warnIfStale("public/_redirects", ["cloudflare", "netlify"], platform);
warnIfStale("redirects.json", ["amplify"], platform);
checkPlatformLimit(platform, count);
console.log(
  `✅ Wrote ${output} for ${platform}: ${count} redirect(s) from ${csvFiles.length} CSV file(s) and ${documents.length} document(s)`,
);

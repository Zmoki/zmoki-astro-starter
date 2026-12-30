import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { site } from "../src/site.config.ts";
import { PREVIEW_HOST_SUFFIX, previewOrigin, type Platform } from "../src/lib/deploy.ts";
import { DIST_DIR, htmlFiles, routeForFile } from "./lib/dist-files.ts";
import { documentHref } from "../src/lib/documents.ts";
import { loadDocuments } from "./lib/documents.ts";
import { reportProblem } from "./lib/report.ts";

// Fails on an internal link in dist/ that would 404, and on one that hard-codes our own
// origin, which would send a preview's visitors to production.

const A_HREF_RE = /<a\s[^>]*?href=["']([^"']*)["'][^>]*>/gi;

function safeHost(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

const normalize = (path: string) => path.replace(/\/$/, "") || "/";

/** Paths that redirect, minus pattern rules such as the `/<*>` 404 catch-all. */
function redirectSources(): Set<string> {
  const sources = new Set<string>();
  if ((site.platform.deploy as Platform) === "amplify") {
    if (!existsSync("redirects.json")) return sources;
    const rules = JSON.parse(readFileSync("redirects.json", "utf8")) as { source: string }[];
    for (const { source } of rules) if (!source.includes("<")) sources.add(normalize(source));
    return sources;
  }
  const path = join(DIST_DIR, "_redirects");
  if (!existsSync(path)) return sources;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const from = trimmed.split(/\s+/)[0];
    if (from) sources.add(normalize(from));
  }
  return sources;
}

function resolves(pathname: string): boolean {
  const decoded = decodeURIComponent(pathname);
  const clean = decoded.replace(/\/+$/, "");
  const candidates = [
    join(DIST_DIR, decoded), // exact file, e.g. /rss.xml, /404.html
    join(DIST_DIR, decoded, "index.html"), // /blog/foo/ → dist/blog/foo/index.html
    join(DIST_DIR, clean, "index.html"), // /blog/foo (no slash) → same
    join(DIST_DIR, `${clean}.html`), // /404 → dist/404.html
  ];
  return candidates.some((c) => existsSync(c));
}

/** Target → the pages linking to it. */
type LinkMap = Map<string, Set<string>>;

function addLink(links: LinkMap, target: string, page: string): void {
  links.set(target, (links.get(target) ?? new Set()).add(page));
}

const describe = (links: LinkMap): string[] =>
  [...links]
    .sort()
    .map(([target, pages]) => [target, ...[...pages].sort().map((p) => `    ← ${p}`)].join("\n"));

const { origin, host: prodHost } = new URL(site.domain);
const previewSuffix = PREVIEW_HOST_SUFFIX[site.platform.deploy];
const currentPreview = previewOrigin(site.platform.deploy);
const previewHost = currentPreview ? safeHost(currentPreview) : null;

// The suffix match makes a committed `*.pages.dev` link fail even on main,
// where no preview env is set.
const isSelfHost = (host: string): boolean =>
  host === prodHost || host === previewHost || host.endsWith(previewSuffix);

const files = htmlFiles();
const redirects = redirectSources();
const documents = new Set(loadDocuments([]).map((d) => documentHref(d.id)));
const isServed = (path: string): boolean =>
  redirects.has(normalize(path)) || documents.has(path) || resolves(path);

const broken: LinkMap = new Map();
const absolute: LinkMap = new Map();
let linkCount = 0;

for (const file of files) {
  const page = routeForFile(file);
  for (const match of readFileSync(file, "utf8").matchAll(A_HREF_RE)) {
    const href = match[1].trim();
    if (!href || href.startsWith("#") || /^(mailto:|tel:|data:|javascript:)/i.test(href)) continue;

    let url: URL;
    try {
      url = new URL(href, `${origin}${page}`);
    } catch {
      continue;
    }

    if (/^(https?:)?\/\//i.test(href)) {
      if (isSelfHost(url.host)) addLink(absolute, href, page);
      continue;
    }
    linkCount++;
    if (!isServed(url.pathname)) addLink(broken, url.pathname, page);
  }
}

if (broken.size) {
  reportProblem(`${broken.size} internal link target(s) would 404:`, describe(broken));
}
if (absolute.size) {
  reportProblem(
    `${absolute.size} link(s) hard-code our own origin. Use /path, not a full URL:`,
    describe(absolute),
  );
}
if (!process.exitCode) {
  console.log(`✓ ${linkCount} internal links on ${files.length} pages resolve.`);
}

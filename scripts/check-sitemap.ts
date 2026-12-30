import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { DIST_DIR, htmlFiles, routeForFile } from "./lib/dist-files.ts";
import { exitWithProblem, reportProblem } from "./lib/report.ts";
import { isNoindexPath } from "../src/lib/noindex.ts";
import { isNoindex } from "../src/lib/robots.ts";

// CI guard over dist/ (run after `npm run build`): every indexable page is in
// sitemap.xml, no <loc> points at a noindex page, and every <loc> resolves to a
// built file. A page is noindex via its <meta robots> or an X-Robots-Tag rule.

const SITEMAP = join(DIST_DIR, "sitemap.xml");

// Find the tag, then its content, so attribute order doesn't matter.
const ROBOTS_META_RE = /<meta\b[^>]*\bname=["']robots["'][^>]*>/i;
const CONTENT_ATTR_RE = /\bcontent=["']([^"']*)["']/i;
const htmlIsNoindex = (html: string): boolean => {
  const tag = html.match(ROBOTS_META_RE)?.[0];
  const content = tag?.match(CONTENT_ATTR_RE)?.[1];
  return content ? isNoindex([content]) : false;
};

/** Sitemap <loc> routes, as pathnames (directory format, e.g. "/blog/foo/"). */
function sitemapRoutes(): string[] {
  const xml = readFileSync(SITEMAP, "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
}

/** The built *file* a route serves, or null — a `/section/` whose own index.html
 *  was never emitted is a 404 even though `dist/section/` exists (child pages). */
function builtFileForRoute(route: string): string | null {
  const candidates = route.endsWith("/")
    ? [join(DIST_DIR, route, "index.html")]
    : [join(DIST_DIR, route), join(DIST_DIR, `${route}.html`), join(DIST_DIR, route, "index.html")];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

if (!existsSync(SITEMAP)) exitWithProblem(`${SITEMAP} not found. Run \`npm run build\` first.`);

const sitemap = new Set(sitemapRoutes());

const metaNoindex = new Set<string>();
const pages: string[] = [];
for (const file of htmlFiles()) {
  const route = routeForFile(file);
  if (htmlIsNoindex(readFileSync(file, "utf8"))) metaNoindex.add(route);
  if (route.endsWith("/")) pages.push(route);
}

// Fail rather than check nothing if the site stops using directories.
if (!pages.length) {
  exitWithProblem(
    `No directory-format pages in ${DIST_DIR}/. This check assumes Astro's default \`build.format: "directory"\`.`,
  );
}

const isRouteNoindex = (route: string) => isNoindexPath(route) || metaNoindex.has(route);

const indexable = pages.filter((route) => !isRouteNoindex(route));
const missing = indexable.filter((route) => !sitemap.has(route)).sort();
const stale = [...sitemap].filter((route) => !builtFileForRoute(route)).sort();
const noindexed = [...sitemap]
  .filter((route) => builtFileForRoute(route) && isRouteNoindex(route))
  .sort();

if (missing.length) {
  reportProblem(
    `${missing.length} indexable page(s) missing from sitemap.xml. Register the collection in src/lib/page-collections.ts or the page in src/lib/standalone-pages.ts, or mark the page noindex:`,
    missing,
  );
}
if (noindexed.length) {
  reportProblem(
    `${noindexed.length} sitemap <loc>(s) point at a noindex page. Remove them from the sitemap, or drop the noindex:`,
    noindexed,
  );
}
if (stale.length) reportProblem(`${stale.length} sitemap <loc>(s) resolve to no file:`, stale);
if (!process.exitCode) {
  console.log(`✓ The sitemap lists all ${indexable.length} indexable pages, and only those.`);
}

import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { site } from "../src/site.config.ts";
import { DIST_DIR, distFiles } from "./lib/dist-files.ts";
import { reportProblem } from "./lib/report.ts";

// CI guard over dist/ (run after `npm run build`): neither the image origin
// (site.platform.imagesCDNHost) nor the documents store (documentsStore) appears in a
// served file. Pages, JSON-LD, the sitemap, the feed and the CSP must point at
// renditions under /_astro (src/lib/images.ts) and at /documents/{id}.pdf
// (src/lib/documents.ts). The host's own rule files aren't served, so a rewrite to
// the store may sit there.

// Encoded images and fonts can't contain a URL worth reporting; everything else is read as text.
const BINARY = new Set([
  ".avif",
  ".webp",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".ico",
  ".woff",
  ".woff2",
  ".pdf",
]);

const HOST_RULES = new Set(
  ["_redirects", "_headers", "_routes.json"].map((name) => join(DIST_DIR, name)),
);

const origins = [
  {
    name: "image origin",
    url: site.platform.imagesCDNHost,
    fix: "Hand out image URLs through publishedImageUrl (src/lib/images.ts).",
  },
  {
    name: "documents store",
    url: site.platform.documentsStore,
    fix: "Link documents with documentHref (src/lib/documents.ts).",
  },
].filter(({ url }) => (url || "").trim());

const texts = distFiles()
  .filter((file) => !BINARY.has(extname(file).toLowerCase()) && !HOST_RULES.has(file))
  .map((file) => ({ file, text: readFileSync(file, "utf8") }));

for (const { name, url, fix } of origins) {
  // The bare hostname also catches escaped forms such as https:\/\/host in JSON.
  const { host } = new URL(url.trim());
  const leaks: string[] = [];
  for (const { file, text } of texts) {
    for (let at = text.indexOf(host); at !== -1; at = text.indexOf(host, at + host.length)) {
      const around = text.slice(Math.max(0, at - 60), at + host.length + 40).replace(/\s+/g, " ");
      leaks.push(`${file}: …${around}…`);
    }
  }
  if (leaks.length) {
    reportProblem(`The ${name} ${host} is published in ${leaks.length} place(s). ${fix}`, leaks);
  } else {
    console.log(`✓ The ${name} ${host} appears nowhere in ${DIST_DIR}/.`);
  }
}

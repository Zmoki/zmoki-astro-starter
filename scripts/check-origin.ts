import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { site } from "../src/site.config.ts";
import { DIST_DIR, distFiles } from "./lib/dist-files.ts";
import { reportProblem } from "./lib/report.ts";

// Fails if the image origin or the documents store appears in a served file in dist/.
// The host's own rule files aren't served, so a rewrite to the store may sit there.

// Encoded files can't contain a URL worth reporting.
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

if (!origins.length) console.log("✓ No image origin or documents store is set: nothing to check.");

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

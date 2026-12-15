import { existsSync, readdirSync, readFileSync } from "fs";
import { extname, join } from "path";
import { site } from "../src/site.config.ts";
import { DIST_DIR } from "./lib/dist-files.ts";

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

const HOST_RULES = new Set(["_redirects", "_headers", "_routes.json"]);

function textFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...textFiles(path));
    else if (
      entry.isFile() &&
      !BINARY.has(extname(entry.name).toLowerCase()) &&
      !(dir === DIST_DIR && HOST_RULES.has(entry.name))
    ) {
      files.push(path);
    }
  }
  return files;
}

const ORIGINS = [
  {
    name: "image origin",
    url: site.platform.imagesCDNHost,
    fix: "Hand out image URLs through publishedImageUrl (src/lib/images.ts) instead.",
  },
  {
    name: "documents store",
    url: site.platform.documentsStore,
    fix: "Link documents with documentHref (src/lib/documents.ts) instead.",
  },
];

function main(): void {
  const origins = ORIGINS.filter((o) => (o.url || "").trim());
  if (!origins.length) {
    console.log("✓ No image origin or documents store set; nothing to check.");
    return;
  }
  if (!existsSync(DIST_DIR)) {
    console.error(`✖ ${DIST_DIR}/ not found — run \`npm run build\` first.`);
    process.exit(1);
  }

  const texts = textFiles(DIST_DIR).map((file) => ({ file, text: readFileSync(file, "utf8") }));
  let failed = false;
  for (const { name, url, fix } of origins) {
    // The bare hostname also catches escaped forms such as https:\/\/host in JSON.
    const host = new URL(url.trim()).host;
    const leaks: string[] = [];
    for (const { file, text } of texts) {
      let at = text.indexOf(host);
      while (at !== -1) {
        leaks.push(
          `  ${file}: …${text.slice(Math.max(0, at - 60), at + host.length + 40).replace(/\s+/g, " ")}…`,
        );
        at = text.indexOf(host, at + host.length);
      }
    }
    if (leaks.length) {
      console.error(`✖ The ${name} ${host} is published in ${leaks.length} place(s):`);
      console.error(leaks.join("\n"));
      console.error(`\n${fix}`);
      failed = true;
    } else {
      console.log(`✓ The ${name} ${host} appears nowhere in ${DIST_DIR}/.`);
    }
  }
  if (failed) process.exit(1);
}

main();

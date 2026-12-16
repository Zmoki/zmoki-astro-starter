// postbuild: builds the static Storybook, with the brand guide, into dist/-/astro/brand/.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { site } from "../src/site.config.ts";
import { STORYBOOK_PATH, storybookPublished } from "../src/lib/storybook.ts";
import { DIST_DIR } from "./lib/dist-files.ts";

if (!storybookPublished) {
  console.log(
    `Storybook isn't published on ${site.platform.deploy}: only Cloudflare can give ${STORYBOOK_PATH} its own CSP. Run npm run dev:storybook locally.`,
  );
  process.exit(0);
}

const out = join(DIST_DIR, STORYBOOK_PATH);
execFileSync("npx", ["storybook", "build", "--quiet", "-o", out], { stdio: "inherit" });

// The story build copies public/; drop the host and crawler files, which only
// mean something at the site root.
for (const file of ["_headers", "_redirects", "robots.txt"])
  rmSync(join(out, file), { force: true });

// The preview's font CSS points at the font provider. Self-host the files, as the
// site does, so the CSP keeps font-src 'self'.
const iframe = join(out, "iframe.html");
const html = readFileSync(iframe, "utf8");
const fontCss = /<style data-storybook-astro-fonts[^>]*>[\s\S]*?<\/style>/.exec(html)?.[0] ?? "";
let selfHosted = fontCss;
mkdirSync(join(out, "_astro/fonts"), { recursive: true });
for (const url of new Set(fontCss.match(/https:\/\/[^"')\s]+/g) ?? [])) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`Storybook font ${url}: HTTP ${response.status}`);
  const name = `${createHash("sha256").update(url).digest("hex").slice(0, 16)}${extname(new URL(url).pathname)}`;
  writeFileSync(join(out, "_astro/fonts", name), Buffer.from(await response.arrayBuffer()));
  selfHosted = selfHosted.replaceAll(url, `./_astro/fonts/${name}`);
}
writeFileSync(
  iframe,
  html.replace(fontCss, () => selfHosted),
);

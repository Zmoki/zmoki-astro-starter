import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { STORYBOOK_PATH } from "../../src/lib/storybook.ts";
import { exitWithProblem } from "./report.ts";

export const DIST_DIR = "dist";

// The published Storybook is generated tooling, not site pages.
const STORYBOOK_DIR = join(DIST_DIR, STORYBOOK_PATH);

/** Every file in dist/. Exits when there's no build. */
export function distFiles(): string[] {
  if (!existsSync(DIST_DIR))
    exitWithProblem(`${DIST_DIR}/ not found. Run \`npm run build\` first.`);
  return readdirSync(DIST_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

/** The site's built pages. */
export const htmlFiles = (): string[] =>
  distFiles().filter((file) => file.endsWith(".html") && !file.startsWith(STORYBOOK_DIR));

/** The route a built page serves: "/blog/foo/", or "/404.html" for a page outside a directory. */
export const routeForFile = (file: string): string =>
  file
    .slice(DIST_DIR.length)
    .replace(/\\/g, "/")
    .replace(/\/index\.html$/, "/");

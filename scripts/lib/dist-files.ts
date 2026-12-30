import { readdirSync } from "fs";
import { join } from "path";
import { STORYBOOK_PATH } from "../../src/lib/storybook.ts";

// dist/ walking shared by the post-build CI checks.

export const DIST_DIR = "dist";

// The published Storybook is generated tooling, not site pages.
const STORYBOOK_DIR = join(DIST_DIR, STORYBOOK_PATH);

/** Recursively collect every .html file under a directory (default: dist/). */
export function htmlFiles(dir: string = DIST_DIR): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (join(path, "/") !== STORYBOOK_DIR) files.push(...htmlFiles(path));
    } else if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

/** Map a dist/ .html file to the directory-format route it serves. */
export function routeForFile(file: string): string {
  const rel = file.slice(DIST_DIR.length).replace(/\\/g, "/");
  if (rel.endsWith("/index.html")) return rel.slice(0, -"index.html".length); // "/blog/foo/"
  return rel; // e.g. "/404.html"
}

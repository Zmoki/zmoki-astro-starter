import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, parse as parsePath } from "node:path";
import { parse as parseYaml } from "yaml";
import { site } from "../src/site.config.ts";

// Writes blog-timeline.csv: the days each post was published and changed, from its
// frontmatter and git history.

const BLOG_DIR = "src/content/blog";
const OUTPUT_FILE = "blog-timeline.csv";

const isoDay = (date: string): string => new Date(date).toISOString().slice(0, 10);

function commitDays(file: string): string[] {
  try {
    const log = execFileSync("git", ["log", "--format=%aI", "--", file], { encoding: "utf-8" });
    return log.split("\n").filter(Boolean).map(isoDay);
  } catch {
    console.warn(`⚠️  No git history for ${file}, so only its frontmatter dates are listed.`);
    return [];
  }
}

const rows = readdirSync(BLOG_DIR)
  .filter((name) => /\.mdx?$/.test(name))
  .sort()
  .flatMap((name) => {
    const file = join(BLOG_DIR, name);
    const [, frontmatter] = readFileSync(file, "utf-8").split(/^---\s*$/m);
    const { publishDate, contentModifiedDate } = parseYaml(frontmatter ?? "") ?? {};
    if (!publishDate || !contentModifiedDate) {
      console.warn(`⚠️  Skipped ${file}: it needs publishDate and contentModifiedDate.`);
      return [];
    }
    const published = isoDay(publishDate);
    const modified = new Set([isoDay(contentModifiedDate), ...commitDays(file)]);
    modified.delete(published);

    const url = `${site.domain}/blog/${parsePath(name).name}/`;
    return [
      { day: published, url, change: "published" },
      ...[...modified].map((day) => ({ day, url, change: "modified" })),
    ];
  })
  .sort((a, b) => a.day.localeCompare(b.day));

const lines = rows.map(({ day, url, change }) => `${day},${url},${change}`);
writeFileSync(OUTPUT_FILE, ["date,full url,changes", ...lines].join("\n"));
console.log(`✅ Wrote ${OUTPUT_FILE}: ${rows.length} entries`);

// npm run logs -- <file or folder>… [--host example.com] [--top 25]
// Reports crawlers, 404s and visits from AI assistants. See the /access-logs skill.
import { createReadStream, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { createGunzip } from "node:zlib";
import { site } from "../src/site.config.ts";
import { CRAWLERS, lineParser, Report, toBlockList, toHit } from "./lib/access-logs.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    host: { type: "string", default: new URL(site.domain).hostname },
    top: { type: "string", default: "25" },
  },
});
const top = Number(values.top);
if (!positionals.length || !(top > 0)) {
  console.error("Usage: npm run logs -- <file or folder>… [--host example.com] [--top 25]");
  process.exit(1);
}

// Anyone can write anything into a host, path or referrer, terminal codes included.
const clean = (text: string) => text.replace(/[\u0000-\u001f\u007f-\u009f|]/g, "?").slice(0, 200);

const missing = positionals.filter((path) => !existsSync(path));
if (missing.length) {
  console.error(`Not found: ${missing.join(", ")}`);
  process.exit(1);
}
const files = positionals.flatMap((path) =>
  statSync(path).isDirectory()
    ? readdirSync(path, { recursive: true, encoding: "utf8" })
        .map((name) => join(path, name))
        .filter((file) => statSync(file).isFile() && /\.(gz|log|csv|json|ndjson|txt)$/.test(file))
    : [path],
);

const ranges = new Map();
await Promise.all(
  [...new Set(CRAWLERS.map((crawler) => crawler.ranges))].map(async (url) => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      ranges.set(url, toBlockList(await response.json()));
    } catch (error) {
      console.warn(`! ${url} didn't load (${error}); its crawlers count as unchecked.`);
    }
  }),
);

const report = new Report(ranges);
const otherHosts = new Map<string, number>();
let skipped = 0;
let unreadable = 0;

function count(record: Record<string, unknown>) {
  const hit = toHit(record);
  if (!hit) skipped++;
  // A log can cover a whole zone. A row with no host is taken as the site's.
  else if (hit.host && hit.host !== values.host)
    otherHosts.set(hit.host, (otherHosts.get(hit.host) ?? 0) + 1);
  else report.add(hit);
}

for (const file of files) {
  const raw = createReadStream(file);
  const input = file.endsWith(".gz") ? raw.pipe(createGunzip()) : raw;
  const parse = lineParser();
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    let records: (Record<string, unknown> | undefined)[];
    try {
      // Vercel can send a JSON array of records per line.
      records = line.startsWith("[") ? JSON.parse(line) : [parse(line)];
    } catch {
      // A file cut off mid-line shouldn't cost the rest of the report.
      unreadable++;
      continue;
    }
    for (const record of records) if (record) count(record);
  }
}

const byCount = (a: [string, number], b: [string, number]) => b[1] - a[1];
const hosts = clean(
  [...otherHosts]
    .sort(byCount)
    .map(([host, n]) => `${host} (${n})`)
    .join(", "),
);
if (!report.hits) {
  console.error(
    hosts
      ? `No requests for ${values.host}. Pass --host with one of: ${hosts}`
      : `No requests found in ${files.length} files. Supported formats: the /access-logs skill.`,
  );
  process.exit(1);
}

const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");
const day = (date?: Date) => date?.toISOString().slice(0, 16).replace("T", " ") ?? "?";

console.log(`# Access logs

${day(report.first)} to ${day(report.last)} UTC, ${report.hits} requests, ${report.pageViews} page views by browsers.`);
if (hosts) console.log(`Left out, other hosts: ${hosts}.`);
if (skipped) console.log(`Left out, not requests: ${skipped} records.`);
if (unreadable) console.log(`Left out, unreadable: ${unreadable} lines.`);

console.log("\n## Crawlers\n");
console.log(
  report.crawlers.size
    ? table(
        ["Crawler", "Verified", "Fake", "Unchecked"],
        [...report.crawlers]
          .sort(([, a], [, b]) => b.verified - a.verified)
          .map(([name, c]) => [name, c.verified, c.fake, c.unchecked]),
      )
    : "None.",
);

const { paths, probes } = report.brokenPaths();
console.log(`\n## 404s\n`);
console.log(
  paths.length
    ? table(
        ["Path", "Hits", "By verified crawlers", "Top referrer"],
        paths
          .slice(0, top)
          .map(([path, page]) => [
            clean(path),
            page.hits,
            page.crawlers,
            clean([...page.referrers].sort(byCount)[0]?.[0] ?? ""),
          ]),
      )
    : "None.",
);
if (paths.length > top) console.log(`\n${paths.length - top} more: raise --top.`);
if (probes) console.log(`\nLeft out: paths only vulnerability scanners ask for (${probes}).`);

console.log("\n## Visits from AI assistants\n");
const visits = [...report.assistants].flatMap(([name, pages]) =>
  [...pages].sort(byCount).map(([path, n]) => [name, clean(path), n]),
);
console.log(visits.length ? table(["Assistant", "Landing page", "Visits"], visits) : "None.");

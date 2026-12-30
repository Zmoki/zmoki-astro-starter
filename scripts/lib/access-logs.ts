import { BlockList, isIPv6 } from "node:net";

// Reads the access logs of the hosts the starter supports into one shape, and counts
// crawlers, 404s and visits from AI assistants. CLI: scripts/access-logs.ts.

export interface Hit {
  time?: Date;
  ip?: string;
  host?: string;
  method: string;
  path: string;
  query: string;
  status: number;
  userAgent: string;
  referrer: string;
}

type Row = Record<string, unknown>;

// Each host's name for a field: Cloudflare Logpush, Netlify, Vercel, then CloudFront
// (Amplify's CSV uses CloudFront's names).
const FIELDS = {
  time: ["EdgeStartTimestamp", "timestamp"],
  ip: ["ClientIP", "client_ip", "clientIp", "c-ip"],
  host: ["ClientRequestHost", "host", "x-host-header", "cs(Host)"],
  method: ["ClientRequestMethod", "method", "cs-method"],
  url: ["ClientRequestURI", "ClientRequestPath", "url", "path", "cs-uri-stem"],
  query: ["cs-uri-query"],
  status: ["EdgeResponseStatus", "status_code", "statusCode", "sc-status"],
  userAgent: ["ClientRequestUserAgent", "user_agent", "userAgent", "cs(User-Agent)"],
  referrer: ["ClientRequestReferer", "referrer", "referer", "cs(Referer)"],
} as const;

/** CloudFront writes "-" for an empty value; Vercel's user agent is an array. */
function read(row: Row, field: keyof typeof FIELDS): string {
  for (const name of FIELDS[field]) {
    const value = Array.isArray(row[name]) ? row[name][0] : row[name];
    if (value !== undefined && value !== null && value !== "-") return String(value);
  }
  return "";
}

/** CloudFront percent-encodes the user agent. */
function decode(text: string): string {
  if (!/%20/.test(text)) return text;
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** ISO text, or a Unix time in seconds, ms, µs or ns. */
function parseTime(value: string): Date | undefined {
  let time: Date;
  if (/^\d+$/.test(value)) {
    let ms = Number(value);
    if (ms < 1e11) ms *= 1000;
    while (ms > 1e14) ms /= 1000;
    time = new Date(ms);
  } else time = new Date(value);
  return Number.isNaN(time.getTime()) ? undefined : time;
}

/** One log record as a Hit, or undefined if it isn't a request (a Vercel build line). */
export function toHit(record: Row): Hit | undefined {
  // Vercel nests the request under `proxy`.
  const row = record.proxy ? { ...record, ...(record.proxy as Row) } : record;
  const url = read(row, "url");
  const status = Number(read(row, "status"));
  if (!url || !status) return undefined;

  // Prefixed, not resolved: a scanner's "//x/y" would parse as a host.
  const parsed = URL.parse(url.startsWith("/") ? `http://log${url}` : url);
  return {
    time: parseTime(row.date ? `${row.date}T${row.time}Z` : read(row, "time")),
    ip: read(row, "ip") || undefined,
    // Netlify has the host only in the URL.
    host: read(row, "host") || (url.startsWith("/") ? undefined : parsed?.hostname),
    method: read(row, "method") || "GET",
    path: parsed?.pathname ?? url,
    query: parsed?.search || read(row, "query"),
    status,
    userAgent: decode(read(row, "userAgent")),
    referrer: read(row, "referrer"),
  };
}

const splitCsv = (line: string) =>
  [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
    ([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain,
  );

/** Parses a log line by line: JSON per line, CloudFront's tab-separated text or CSV. */
export function lineParser(): (line: string) => Row | undefined {
  let names: string[] | undefined;
  let split = splitCsv;
  return (line) => {
    if (!line.trim()) return undefined;
    if (line.startsWith("{")) return JSON.parse(line) as Row;
    if (line.startsWith("#Fields:")) {
      names = line.slice("#Fields:".length).trim().split(/\s+/);
      split = (text) => text.split("\t");
      return undefined;
    }
    if (line.startsWith("#")) return undefined;
    if (!names) {
      names = splitCsv(line).map((name) => name.trim());
      return undefined;
    }
    const values = split(line);
    return Object.fromEntries(names.map((name, i) => [name, values[i]]));
  };
}

export interface Crawler {
  name: string;
  /** The vendor's list of IP ranges, as JSON with `prefixes`. */
  ranges: string;
}

const google = "https://developers.google.com/static/crawling/ipranges/common-crawlers.json";
const anthropic = "https://claude.com/crawling/bots.json";

/** Crawlers whose vendor publishes its IPs. `name` is the token in the user agent. */
export const CRAWLERS: Crawler[] = [
  { name: "Googlebot", ranges: google },
  { name: "bingbot", ranges: "https://www.bing.com/toolbox/bingbot.json" },
  { name: "Applebot", ranges: "https://search.developer.apple.com/applebot.json" },
  { name: "GPTBot", ranges: "https://openai.com/gptbot.json" },
  { name: "OAI-SearchBot", ranges: "https://openai.com/searchbot.json" },
  { name: "ChatGPT-User", ranges: "https://openai.com/chatgpt-user.json" },
  { name: "ClaudeBot", ranges: anthropic },
  { name: "Claude-SearchBot", ranges: anthropic },
  { name: "Claude-User", ranges: anthropic },
  { name: "PerplexityBot", ranges: "https://www.perplexity.ai/perplexitybot.json" },
  { name: "Perplexity-User", ranges: "https://www.perplexity.ai/perplexity-user.json" },
];

const crawlerOf = (userAgent: string) => {
  const ua = userAgent.toLowerCase();
  return CRAWLERS.find(({ name }) => ua.includes(name.toLowerCase()));
};

/** A vendor's JSON as a list to check IPs against. */
export function toBlockList(json: unknown): BlockList {
  const list = new BlockList();
  const { prefixes } = json as { prefixes: { ipv4Prefix?: string; ipv6Prefix?: string }[] };
  for (const { ipv4Prefix, ipv6Prefix } of prefixes) {
    const [address, bits] = (ipv4Prefix ?? ipv6Prefix ?? "").split("/");
    list.addSubnet(address, Number(bits), ipv6Prefix ? "ipv6" : "ipv4");
  }
  return list;
}

const ASSISTANTS: Record<string, RegExp> = {
  ChatGPT: /(^|\.)(chatgpt\.com|chat\.openai\.com)$/,
  Perplexity: /(^|\.)perplexity\.ai$/,
  Claude: /(^|\.)claude\.ai$/,
  Gemini: /^gemini\.google\.com$/,
  Copilot: /^copilot\.microsoft\.com$/,
};

/** The AI assistant a visit came from, by its referrer or utm_source. */
export function assistantOf({ referrer, query }: Pick<Hit, "referrer" | "query">) {
  const from = [URL.parse(referrer)?.hostname, new URLSearchParams(query).get("utm_source")];
  return Object.keys(ASSISTANTS).find((name) =>
    from.some((host) => host && ASSISTANTS[name].test(host.toLowerCase())),
  );
}

// Every browser's user agent starts with "Mozilla/5.0"; honest bots add "compatible;" or
// a name. A bot posing as a browser can't be told apart.
const BOT =
  /compatible;|bot\b|crawl|spider|preview|monitor|scan|headless|lighthouse|externalagent/i;
const isBrowser = (userAgent: string) =>
  userAgent.startsWith("Mozilla/5.0") && !BOT.test(userAgent);
// What vulnerability scanners ask any site for.
const PROBE = /\.(php\d?|aspx?|jsp|cgi|env|sql|bak|ini)\b|\/(wp-|cgi-bin|\.(?!well-known))/i;
const isPage = (path: string) => !/\.(?!html?$)[a-z0-9]+$/i.test(path);

export interface CrawlerCount {
  verified: number;
  fake: number;
  /** No IP in the log, or the vendor's list didn't load. */
  unchecked: number;
}

export interface NotFound {
  hits: number;
  /** Hits by verified crawlers. */
  crawlers: number;
  referrers: Map<string, number>;
}

const add = (counts: Map<string, number>, key: string) =>
  counts.set(key, (counts.get(key) ?? 0) + 1);

/** Counts hits one by one, so a log of any size fits in memory. */
export class Report {
  hits = 0;
  first?: Date;
  last?: Date;
  /** Page views by browsers: what an analytics tool would count at best. */
  pageViews = 0;
  crawlers = new Map<string, CrawlerCount>();
  notFound = new Map<string, NotFound>();
  /** Landing pages per AI assistant. */
  assistants = new Map<string, Map<string, number>>();
  private ranges: Map<string, BlockList>;

  /** `ranges`: a list per URL in CRAWLERS; leave out one that didn't load. */
  constructor(ranges: Map<string, BlockList>) {
    this.ranges = ranges;
  }

  add(hit: Hit): void {
    this.hits++;
    if (hit.time && (!this.first || hit.time < this.first)) this.first = hit.time;
    if (hit.time && (!this.last || hit.time > this.last)) this.last = hit.time;

    const crawler = crawlerOf(hit.userAgent);
    const verdict = crawler && this.verify(crawler, hit.ip);
    if (crawler && verdict) {
      const count = this.crawlers.get(crawler.name) ?? { verified: 0, fake: 0, unchecked: 0 };
      count[verdict]++;
      this.crawlers.set(crawler.name, count);
    }

    if (hit.status === 404) {
      const page = this.notFound.get(hit.path) ?? { hits: 0, crawlers: 0, referrers: new Map() };
      page.hits++;
      if (verdict === "verified") page.crawlers++;
      if (hit.referrer) add(page.referrers, hit.referrer);
      this.notFound.set(hit.path, page);
    }

    const isView = hit.method === "GET" && [200, 304].includes(hit.status) && isPage(hit.path);
    if (!isView || crawler || !isBrowser(hit.userAgent)) return;
    this.pageViews++;
    const assistant = assistantOf(hit);
    if (!assistant) return;
    const pages = this.assistants.get(assistant) ?? new Map<string, number>();
    add(pages, hit.path);
    this.assistants.set(assistant, pages);
  }

  private verify(crawler: Crawler, ip?: string): keyof CrawlerCount {
    const list = this.ranges.get(crawler.ranges);
    if (!ip || !list) return "unchecked";
    return list.check(ip, isIPv6(ip) ? "ipv6" : "ipv4") ? "verified" : "fake";
  }

  /** 404s worth a look, most requested first, and how many paths only scanners asked for. */
  brokenPaths(): { paths: [string, NotFound][]; probes: number } {
    const all = [...this.notFound];
    // An old site may really have had .php pages: a verified crawler asking for one counts.
    const paths = all.filter(([path, { crawlers }]) => crawlers > 0 || !PROBE.test(path));
    paths.sort(([, a], [, b]) => b.crawlers - a.crawlers || b.hits - a.hits);
    return { paths, probes: all.length - paths.length };
  }
}

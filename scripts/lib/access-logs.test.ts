import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assistantOf, CRAWLERS, lineParser, Report, toBlockList, toHit } from "./access-logs.ts";

const hitsOf = (text: string) => {
  const parse = lineParser();
  return text
    .split("\n")
    .map(parse)
    .filter((row) => row !== undefined)
    .map(toHit);
};
const expected = {
  time: new Date("2026-12-01T10:00:00Z"),
  ip: "192.0.2.1",
  host: "example.com",
  method: "GET",
  path: "/blog/",
  query: "?a=1",
  status: 200,
  userAgent: "Mozilla/5.0 (X11, Linux)",
  referrer: "https://example.org/",
};

test("reads Cloudflare, Netlify and Vercel JSON", () => {
  const ua = expected.userAgent;
  const records = [
    // The time as Unix nanoseconds, Logpush's other format.
    `{"EdgeStartTimestamp":1796119200000000000,"ClientIP":"192.0.2.1","ClientRequestHost":"example.com","ClientRequestMethod":"GET","ClientRequestURI":"/blog/?a=1","EdgeResponseStatus":200,"ClientRequestUserAgent":"${ua}","ClientRequestReferer":"https://example.org/"}`,
    `{"timestamp":"2026-12-01T10:00:00Z","client_ip":"192.0.2.1","method":"GET","url":"https://example.com/blog/?a=1","status_code":200,"user_agent":"${ua}","referrer":"https://example.org/"}`,
    `{"timestamp":1796119200000,"source":"static","path":"/blog/","proxy":{"timestamp":1796119200000,"method":"GET","host":"example.com","path":"/blog/?a=1","userAgent":["${ua}"],"referer":"https://example.org/","statusCode":200,"clientIp":"192.0.2.1"}}`,
  ];
  const [cloudflare, netlify, vercel] = hitsOf(records.join("\n"));
  assert.deepEqual(cloudflare, expected);
  assert.deepEqual(netlify, expected);
  assert.deepEqual(vercel, expected);
});

test("reads CloudFront text and Amplify CSV", () => {
  const cloudfront = [
    "#Version: 1.0",
    "#Fields: date time c-ip cs-method cs(Host) cs-uri-stem sc-status cs(Referer) cs(User-Agent) cs-uri-query x-host-header",
    "2026-12-01\t10:00:00\t192.0.2.1\tGET\td1.cloudfront.net\t/blog/\t200\thttps://example.org/\tMozilla/5.0%20(X11,%20Linux)\ta=1\texample.com",
  ].join("\n");
  const amplify = [
    "date,time,c-ip,cs-method,cs(Host),cs-uri-stem,sc-status,cs(Referer),cs(User-Agent),cs-uri-query",
    '2026-12-01,10:00:00,192.0.2.1,GET,example.com,/blog/,200,https://example.org/,"Mozilla/5.0 (X11, Linux)",a=1',
  ].join("\n");
  assert.deepEqual(hitsOf(cloudfront), [{ ...expected, query: "a=1" }]);
  assert.deepEqual(hitsOf(amplify), [{ ...expected, query: "a=1" }]);
});

test("skips records that aren't requests, and reads a // path as a path", () => {
  assert.equal(toHit({ source: "build", message: "Done" }), undefined);
  assert.equal(toHit({ path: "//wp/x.php", statusCode: 404 })?.path, "//wp/x.php");
});

test("names the assistant by referrer or utm_source", () => {
  assert.equal(assistantOf({ referrer: "https://chatgpt.com/", query: "" }), "ChatGPT");
  assert.equal(assistantOf({ referrer: "", query: "utm_source=chatgpt.com" }), "ChatGPT");
  assert.equal(assistantOf({ referrer: "https://notchatgpt.com/", query: "" }), undefined);
});

test("only browsers count as page views", () => {
  const report = new Report(new Map());
  const visit = (userAgent: string) =>
    report.add(toHit({ path: "/", status_code: 200, user_agent: userAgent })!);
  [
    "",
    "Java/17",
    "GoogleOther",
    "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
    "Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/140.0.0.0 Safari/537.36",
  ].forEach(visit);
  assert.equal(report.pageViews, 0);
  visit(
    "Mozilla/5.0 (Linux; Android 14; CUBOT_X19) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36",
  );
  assert.equal(report.pageViews, 1);
});

test("the sample log: verified and fake crawlers, 404s, assistants", () => {
  const list = toBlockList({
    prefixes: [{ ipv4Prefix: "66.249.66.0/27" }, { ipv6Prefix: "2001:4860:4801:10::/64" }],
  });
  const google = CRAWLERS[0].ranges;
  const report = new Report(new Map([[google, list]]));
  const sample = readFileSync(new URL("./fixtures/access-log.ndjson", import.meta.url), "utf8");
  for (const hit of hitsOf(sample)) if (hit) report.add(hit);

  assert.equal(report.hits, 9);
  assert.equal(report.pageViews, 2);
  assert.deepEqual(Object.fromEntries(report.crawlers), {
    Googlebot: { verified: 2, fake: 1, unchecked: 0 },
    GPTBot: { verified: 0, fake: 0, unchecked: 1 },
  });
  const { paths, probes } = report.brokenPaths();
  assert.deepEqual(paths, [
    [
      "/old-page/",
      { hits: 2, crawlers: 1, referrers: new Map([["https://example.org/links", 1]]) },
    ],
  ]);
  assert.equal(probes, 1);
  assert.deepEqual(
    report.assistants,
    new Map([
      ["ChatGPT", new Map([["/blog/", 1]])],
      ["Perplexity", new Map([["/", 1]])],
    ]),
  );
});

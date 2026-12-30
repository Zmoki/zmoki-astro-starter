import assert from "node:assert/strict";
import { test } from "node:test";
import { CRAWLERS, lineParser, Report, toBlockList, toHit } from "./access-logs.ts";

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

test("counts verified and fake crawlers, 404s, page views and assistants", () => {
  const list = toBlockList({ prefixes: [{ ipv4Prefix: "66.249.66.0/27" }] });
  const report = new Report(new Map([[CRAWLERS[0].ranges, list]]));
  const browser = "Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0";
  const add = (user_agent: string, path: string, status_code = 200, more = {}) =>
    report.add(toHit({ user_agent, path, status_code, ...more })!);

  add("Googlebot/2.1", "/old/", 404, { client_ip: "66.249.66.1" });
  add("Googlebot/2.1", "/", 200, { client_ip: "203.0.113.9" });
  add("curl/8.0", "/wp-login.php", 404);
  add("Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)", "/");
  add(browser, "/style.css");
  add(browser, "/blog/?utm_source=chatgpt.com");
  add(browser, "/", 200, { referrer: "https://www.perplexity.ai/" });

  assert.deepEqual(report.crawlers.get("Googlebot"), { verified: 1, fake: 1, unchecked: 0 });
  assert.equal(report.pageViews, 2);
  assert.deepEqual([...report.assistants.keys()], ["ChatGPT", "Perplexity"]);
  const { paths, probes } = report.brokenPaths();
  assert.deepEqual(
    paths.map(([path]) => path),
    ["/old/"],
  );
  assert.equal(probes, 1);
});

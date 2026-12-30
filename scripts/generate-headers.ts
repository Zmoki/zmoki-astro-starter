import { writeFileSync } from "node:fs";
import { headerRules, type HeaderRule } from "../src/headers/headers.config.ts";
import type { Platform } from "../src/lib/deploy.ts";
import {
  deployPlatform,
  mergeVercelJson,
  warn,
  warnIfStale,
  type EmitResult,
} from "./lib/host-files.ts";
import { exitWithProblem } from "./lib/report.ts";

// Compiles src/headers/headers.config.ts into the header file for site.platform.deploy.

/** Hosts that can't remove headers skip the rules that only do that. */
const hasHeaders = (rule: HeaderRule) => Object.keys(rule.headers).length > 0;

function validate(rules: HeaderRule[]): string[] {
  return rules.flatMap((rule, i) => {
    const where = `headerRules[${i}] (${rule.source})`;
    const errors: string[] = [];
    if (!rule.source) errors.push(`${where}: missing "source" path pattern`);
    if (!hasHeaders(rule) && !rule.removeHeaders?.length) {
      errors.push(`${where}: has no headers to set or remove`);
    }
    for (const [name, value] of Object.entries(rule.headers)) {
      // A header value spanning lines would corrupt every file format.
      if (/[\r\n]/.test(value)) errors.push(`${where}: header "${name}" contains a newline`);
    }
    return errors;
  });
}

function emitHeadersFile(rules: HeaderRule[], platform: Platform): EmitResult {
  const output = "public/_headers";
  const header = [
    "# GENERATED FILE — do not edit by hand.",
    `# Source: src/headers/headers.config.ts  ·  Build: npm run build:headers  ·  Platform: ${platform}`,
    "# Format: a path pattern, then each header indented two spaces as `Name: value`.",
  ].join("\n");

  // Cloudflare detaches a header with `! Name`, before the rule sets its own value.
  const blocks = rules
    .filter((rule) => platform === "cloudflare" || hasHeaders(rule))
    .map((rule) => {
      const lines = [
        ...(platform === "cloudflare" ? (rule.removeHeaders ?? []) : []).map(
          (name) => `  ! ${name}`,
        ),
        ...Object.entries(rule.headers).map(([name, value]) => `  ${name}: ${value}`),
      ];
      return `${rule.source}\n${lines.join("\n")}`;
    });
  const body = blocks.length > 0 ? blocks.join("\n\n") : "# (no header rules defined yet)";
  writeFileSync(output, `${header}\n\n${body}\n`);
  return { output, count: rules.length };
}

// Vercel rejects a bare `*`: its patterns are path-to-regexp.
function emitVercelJson(rules: HeaderRule[]): EmitResult {
  const headers = rules.filter(hasHeaders).map((rule) => ({
    source: rule.source.replaceAll("*", "(.*)"),
    headers: Object.entries(rule.headers).map(([key, value]) => ({ key, value })),
  }));
  return { output: mergeVercelJson({ headers }), count: headers.length };
}

// Amplify's `*` matches one path segment, so `/*` becomes `/**` (and alone, `**`). Its docs
// don't say whether a request gets every matching pattern's headers, so each rule also
// carries the catch-all rules' headers.
const amplifyPattern = (source: string) =>
  source === "/*" ? "**" : source.replace(/\/\*$/, "/**");

// YAML single-quoted scalar: the only escape is a doubled quote.
const yamlQuote = (value: string) => `'${value.replace(/'/g, "''")}'`;

function emitAmplifyYaml(rules: HeaderRule[]): EmitResult {
  const output = "customHttp.yml";
  const catchAll: Record<string, string> = Object.assign(
    {},
    ...rules.filter((r) => r.source === "/*").map((r) => r.headers),
  );
  const withCatchAll = rules
    .filter(hasHeaders)
    .map((rule) =>
      rule.source === "/*" ? rule : { ...rule, headers: { ...rule.headers, ...catchAll } },
    );
  const lines = [
    "# GENERATED FILE — do not edit by hand.",
    "# Source: src/headers/headers.config.ts  ·  Build: npm run build:headers  ·  Platform: amplify",
    "customHeaders:",
    ...withCatchAll.flatMap((rule) => [
      `  - pattern: ${yamlQuote(amplifyPattern(rule.source))}`,
      "    headers:",
      ...Object.entries(rule.headers).flatMap(([key, value]) => [
        `      - key: ${yamlQuote(key)}`,
        `        value: ${yamlQuote(value)}`,
      ]),
    ]),
  ];
  writeFileSync(output, `${lines.join("\n")}\n`);
  return { output, count: withCatchAll.length };
}

function emit(rules: HeaderRule[], platform: Platform): EmitResult {
  switch (platform) {
    case "cloudflare":
    case "netlify":
      return emitHeadersFile(rules, platform);
    case "vercel":
      return emitVercelJson(rules);
    case "amplify":
      return emitAmplifyYaml(rules);
  }
}

const platform = deployPlatform();
const errors = validate(headerRules);
if (errors.length) exitWithProblem("Header validation failed:", errors);

const { output, count } = emit(headerRules, platform);

warnIfStale("public/_headers", ["cloudflare", "netlify"], platform);
warnIfStale("customHttp.yml", ["amplify"], platform);
if (platform !== "cloudflare") {
  for (const { source, removeHeaders } of headerRules) {
    if (removeHeaders?.length) {
      warn(`${platform} can't remove headers: ignored ${removeHeaders.join(", ")} on ${source}.`);
    }
  }
}
console.log(`✅ Wrote ${output} for ${platform}: ${count} header rule(s)`);

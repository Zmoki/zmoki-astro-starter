import { existsSync, readFileSync, writeFileSync } from "fs";
import { site } from "../src/site.config.ts";
import { headerRules, type HeaderRule } from "../src/headers/headers.config.ts";
import type { Platform } from "../src/lib/deploy.ts";

// Compiles src/headers/headers.config.ts into the header file for
// site.platform.deploy. Also runs before `npm run build`.

interface EmitResult {
  output: string;
  count: number;
}

// ── Validation ────────────────────────────────────────────────────────────────
function validate(rules: HeaderRule[], errors: string[]): void {
  rules.forEach((rule, i) => {
    const where = `headerRules[${i}]`;
    if (!rule.source) errors.push(`${where}: missing "source" path pattern`);
    if (Object.keys(rule.headers ?? {}).length === 0 && !rule.removeHeaders?.length) {
      errors.push(`${where} (${rule.source}): has no headers to set or remove`);
    }
    for (const [name, value] of Object.entries(rule.headers ?? {})) {
      // A header value spanning lines would corrupt every artifact format.
      if (/[\r\n]/.test(value)) {
        errors.push(`${where} (${rule.source}): header "${name}" contains a newline`);
      }
    }
  });
}

// ── Emitters ──────────────────────────────────────────────────────────────────

/** A rule that sets headers, not only removes them. Hosts that can't remove headers skip the rest. */
const hasHeaders = (rule: HeaderRule) => Object.keys(rule.headers ?? {}).length > 0;

// Cloudflare Pages and Netlify share the `_headers` format.
function emitHeadersFile(rules: HeaderRule[], platform: Platform): EmitResult {
  const output = "public/_headers";
  const header = [
    "# GENERATED FILE — do not edit by hand.",
    `# Source: src/headers/headers.config.ts  ·  Build: npm run build:headers  ·  Platform: ${platform}`,
    "# Format: a path pattern, then each header indented two spaces as `Name: value`.",
  ].join("\n");

  // Cloudflare detaches a header with `! Name`, before the rule sets its own value;
  // Netlify has no equivalent, so a remove-only rule is left out there.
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
  writeFileSync(output, `${header}\n\n${body}\n`, "utf-8");
  return { output, count: rules.length };
}

// Merge into vercel.json, keeping other keys (e.g. `redirects` from generate-redirects.ts).
function emitVercelJson(rules: HeaderRule[]): EmitResult {
  const output = "vercel.json";
  const headers = rules.filter(hasHeaders).map((rule) => ({
    source: rule.source,
    headers: Object.entries(rule.headers).map(([key, value]) => ({ key, value })),
  }));

  let config: Record<string, unknown> = {};
  if (existsSync(output)) {
    try {
      config = JSON.parse(readFileSync(output, "utf-8"));
    } catch (error) {
      throw new Error(`Could not parse existing ${output}: ${(error as Error).message}`);
    }
  }
  config.headers = headers;
  writeFileSync(output, `${JSON.stringify(config, null, 2)}\n`, "utf-8");
  return { output, count: headers.length };
}

// Amplify Hosting reads customHttp.yml from the repo root on every deploy. Its `*`
// matches one path segment, so a trailing `/*` becomes `/**` to reach nested paths
// (and `/*` alone becomes `**`, every path). Its docs don't say whether a request
// gets every matching pattern's headers, as on Cloudflare and Netlify, or only one's,
// so each rule also carries the catch-all (`/*`) rules' headers.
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
  writeFileSync(output, `${lines.join("\n")}\n`, "utf-8");
  return { output, count: withCatchAll.length };
}

// Only Cloudflare can remove a header.
function warnRemoveHeaders(rules: HeaderRule[], platform: Platform, warnings: string[]): void {
  if (platform === "cloudflare") return;
  for (const rule of rules) {
    if (rule.removeHeaders?.length) {
      warnings.push(
        `${platform} can't remove headers — ignored removeHeaders (${rule.removeHeaders.join(", ")}) on ${rule.source}.`,
      );
    }
  }
}

// Warn about files left from a previous platform (not vercel.json, which holds other config).
function warnStaleArtifacts(platform: Platform, warnings: string[]): void {
  const headersFileHost = platform === "cloudflare" || platform === "netlify";
  if (!headersFileHost && existsSync("public/_headers")) {
    warnings.push(
      `Stale public/_headers exists but platform is "${platform}" — delete it so it isn't deployed.`,
    );
  }
  if (platform !== "amplify" && existsSync("customHttp.yml")) {
    warnings.push(`Stale customHttp.yml exists but platform is "${platform}" — delete it.`);
  }
  // Written by earlier versions of this script, for pasting into the console.
  if (existsSync("customHeaders.json")) {
    warnings.push(
      `Stale customHeaders.json: Amplify now reads customHttp.yml${platform === "amplify" ? "" : " (when deploy is amplify)"}. Delete it, and clear any headers pasted into the Amplify console.`,
    );
  }
}

function main(): void {
  const platform = site.platform.deploy as Platform;
  const emitters: Record<Platform, true> = {
    cloudflare: true,
    netlify: true,
    vercel: true,
    amplify: true,
  };
  if (!emitters[platform]) {
    console.error(
      `❌ Unknown deploy platform "${platform}" in site.config.ts. ` +
        `Expected one of: ${Object.keys(emitters).join(", ")}.`,
    );
    process.exit(1);
  }

  console.log(
    `🧱 Building headers for platform "${platform}" from src/headers/headers.config.ts ...`,
  );

  const errors: string[] = [];
  validate(headerRules, errors);
  if (errors.length > 0) {
    console.error("❌ Header validation failed:");
    for (const error of errors) console.error(`   ${error}`);
    process.exit(1);
  }

  const warnings: string[] = [];
  let result: EmitResult;
  switch (platform) {
    case "cloudflare":
    case "netlify":
      result = emitHeadersFile(headerRules, platform);
      break;
    case "vercel":
      result = emitVercelJson(headerRules);
      break;
    case "amplify":
      result = emitAmplifyYaml(headerRules);
      break;
  }

  warnStaleArtifacts(platform, warnings);
  warnRemoveHeaders(headerRules, platform, warnings);
  for (const warning of warnings) console.warn(`⚠️  ${warning}`);

  console.log(`✅ Wrote ${result.output}`);
  console.log(
    `📊 ${result.count} header rule${result.count === 1 ? "" : "s"} from src/headers/headers.config.ts`,
  );
}

main();

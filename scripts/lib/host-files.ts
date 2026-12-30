import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { site } from "../../src/site.config.ts";
import { PLATFORMS, type Platform } from "../../src/lib/deploy.ts";
import { exitWithProblem } from "./report.ts";

// Shared by generate-redirects.ts and generate-headers.ts.

export interface EmitResult {
  output: string;
  /** Rules written. */
  count: number;
}

/** The host to generate for, `site.platform.deploy`. Exits on an unknown one. */
export function deployPlatform(): Platform {
  const platform: Platform = site.platform.deploy;
  if (!PLATFORMS.includes(platform)) {
    exitWithProblem(
      `Unknown deploy platform "${platform}" in src/site.config.ts. Expected one of: ${PLATFORMS.join(", ")}.`,
    );
  }
  return platform;
}

/** Sets keys in vercel.json and keeps the rest. An undefined value removes its key. */
export function mergeVercelJson(patch: Record<string, unknown>): string {
  const output = "vercel.json";
  let config: Record<string, unknown> = {};
  if (existsSync(output)) {
    try {
      config = JSON.parse(readFileSync(output, "utf-8"));
    } catch (error) {
      throw new Error(`Could not parse existing ${output}: ${(error as Error).message}`);
    }
  }
  writeFileSync(output, `${JSON.stringify({ ...config, ...patch }, null, 2)}\n`);
  return output;
}

/** Warns about a file left from another host. Not for vercel.json, which holds other config. */
export function warnIfStale(file: string, usedBy: Platform[], platform: Platform): void {
  if (!usedBy.includes(platform) && existsSync(file)) {
    warn(`Stale ${file}: the platform is "${platform}". Delete it.`);
  }
}

export const warn = (message: string): void => console.warn(`⚠️  ${message}`);

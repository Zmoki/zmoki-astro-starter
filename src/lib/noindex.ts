// Relative imports: plain node loads this.
import { headerRules } from "../headers/headers.config.ts";
import { isNoindex } from "./robots.ts";

const noindexPatterns = headerRules
  .filter((rule) =>
    Object.entries(rule.headers).some(
      ([name, value]) => name.toLowerCase() === "x-robots-tag" && isNoindex(value.split(",")),
    ),
  )
  .map((rule) => rule.source);

/** Convert a host `_headers` glob (e.g. "/-/astro/*") to an anchored RegExp. */
function globToRegExp(glob: string): RegExp {
  const escaped = glob.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*/g, ".*");
  return new RegExp(`^${escaped}$`);
}

const noindexMatchers = noindexPatterns.map(globToRegExp);

/** Whether a header rule makes a path, e.g. "/thank-you/x/", noindex. */
export function isNoindexPath(path: string): boolean {
  return noindexMatchers.some((re) => re.test(path));
}

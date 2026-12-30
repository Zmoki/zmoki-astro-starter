// Directives per Google's spec: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag

export const DEFAULT_ROBOTS = "max-image-preview:large";

const NOINDEX_TOKENS = new Set(["noindex", "none"]);

/** Whether a directive is `noindex` or `none`, also inside a list such as "noindex, nofollow". */
export function isNoindex(directives?: string[]): boolean {
  return (directives ?? [])
    .flatMap((d) => d.split(","))
    .some((token) => NOINDEX_TOKENS.has(token.trim().toLowerCase()));
}

export function robotsContent(directives?: string[]): string {
  return [...(directives ?? []), DEFAULT_ROBOTS].join(", ");
}

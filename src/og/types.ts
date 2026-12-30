export type OgTemplate = "article" | "site";

export interface OgEntry {
  /** Filename stem under /og/, e.g. "blog/my-post" → /og/blog/my-post.png. */
  key: string;
  template: OgTemplate;
  /** Already truncated to fit, like the description. */
  title: string;
  description: string;
  /** Above the title on article cards, e.g. "Jul 4, 2026 · Your Name". */
  eyebrow?: string;
  alt: string;
}

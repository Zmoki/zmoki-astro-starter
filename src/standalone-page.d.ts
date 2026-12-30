// Set `title` and `description` together or not at all.
interface StandalonePageMeta {
  /** URL path — trailing slash, no leading slash. "" = the home page. */
  path: string;
  /** OG card filename stem: "index" → /og/index.png. */
  ogKey: string;
  title?: string;
  description?: string;
  publishDate?: Date;
  contentModifiedDate?: Date;
  /** Path prefix of the pages it lists, e.g. "blog/". Its <lastmod> follows theirs. */
  lists?: string;
  /** Noindex and out of the sitemap while it lists nothing (needs `lists`). */
  noindexWhenEmpty?: boolean;
}

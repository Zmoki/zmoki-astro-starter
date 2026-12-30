import { meta as home } from "@/pages/index.astro";
import { meta as blog } from "@/pages/blog/index.astro";
import { meta as people } from "@/pages/people/index.astro";

/**
 * Pages outside the collections, for the sitemap and OG manifest. A function, because
 * the pages and the OG manifest import each other.
 */
export const getStandalonePages = (): StandalonePageMeta[] => [home, blog, people];

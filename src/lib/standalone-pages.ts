import { meta as home } from "@/pages/index.astro";
import { meta as blog } from "@/pages/blog/index.astro";
import { meta as people } from "@/pages/people/index.astro";

/** A function, because these pages and the OG manifest import each other. */
export const getStandalonePages = (): StandalonePageMeta[] => [home, blog, people];

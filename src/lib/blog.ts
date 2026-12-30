import {
  getCollection,
  getEntry,
  type CollectionEntry,
  type ReferenceDataEntry,
} from "astro:content";

// Listing rules shared by the blog's pages and the sitemap, so they never disagree.

export type Post = CollectionEntry<"blog">;
export type Category = CollectionEntry<"blogCategories">;

export const POSTS_PER_PAGE = 10;

/** The pinned post (the newest with `featured: true`) and every other post, in order. */
export function splitFeatured(posts: Post[]): { featured?: Post; rest: Post[] } {
  const featured = posts.find((post) => post.data.featured);
  return { featured, rest: posts.filter((post) => post !== featured) };
}

/** At least 1. */
export const pageCount = (items: unknown[]) =>
  Math.max(1, Math.ceil(items.length / POSTS_PER_PAGE));

/** `n` is 1-based. */
export const pageItems = <T>(items: T[], n: number) =>
  items.slice((n - 1) * POSTS_PER_PAGE, n * POSTS_PER_PAGE);

/** Page 2 on gets a suffix, so no two pages share a title or description. */
export const pageTitle = (title: string, n: number) => (n === 1 ? title : `${title}, page ${n}`);
export const pageDescription = (description: string, n: number, total: number) =>
  n === 1 ? description : `${description} Page ${n} of ${total}.`;

/** Pages 1 to n: a post added on any of them shifts page `n`, so its date counts too. */
export const postsThroughPage = <T>(items: T[], n: number) => items.slice(0, n * POSTS_PER_PAGE);

export const blogPagePath = (n: number) => (n === 1 ? "/blog/" : `/blog/page/${n}/`);

export const categoryPagePath = (id: string, n: number) =>
  n === 1 ? `/blog/category/${id}/` : `/blog/category/${id}/page/${n}/`;

/** Throws on a dangling id: Astro only logs one, so this is what fails the build. */
export async function getCategory(ref: ReferenceDataEntry<"blogCategories">): Promise<Category> {
  const entry = await getEntry(ref);
  if (!entry) throw new Error(`No blog category "${ref.id}" in src/content/blog-categories.yaml.`);
  return entry;
}

export async function getCategories(): Promise<Category[]> {
  const categories = await getCollection("blogCategories");
  return categories.sort((a, b) => a.data.label.localeCompare(b.data.label));
}

export const postsInCategory = (posts: Post[], id: string) =>
  posts.filter((post) => post.data.category?.id === id);

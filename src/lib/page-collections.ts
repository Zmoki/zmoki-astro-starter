import { getCollection, type CollectionEntry } from "astro:content";
import { site } from "@/site.config";
import { getPerson } from "@/lib/people";
import {
  blogPagePath,
  categoryPagePath,
  getCategories,
  pageCount,
  pageItems,
  pageDescription,
  pageTitle,
  postsInCategory,
  postsThroughPage,
  splitFeatured,
  type Post,
} from "@/lib/blog";
import { meta as blogMeta } from "@/pages/blog/index.astro";

type PageCollectionName = "blog" | "resources" | "legal" | "people";

/** A resource with its own page (`type: "page"`), not a bare external link. */
export const isResourcePage = (entry: CollectionEntry<"resources">): boolean =>
  entry.data.type === "page";

/** A higher `order` is newer. */
export async function getPostsNewestFirst(): Promise<CollectionEntry<"blog">[]> {
  const posts = await getCollection("blog");
  return posts.sort((a, b) => b.data.order - a.data.order);
}

/** One page, as the sitemap and OG manifest see it. */
export interface PageRecord {
  /** URL path, trailing slash, no leading slash: "blog/1-set-up-your-site/". */
  path: string;
  title: string;
  description: string;
  publishDate: Date;
  contentModifiedDate: Date;
  /** OG card byline. */
  byline: string;
  robots?: string[];
  /** The post's cover. */
  imageLoc?: ImageMetadata | string;
  /** OG card template. Default: "article". */
  card?: "article" | "site";
}

type PageFields = Omit<PageRecord, "path">;

// These have their own title, description and dates; any other collection passes `fields`.
type WithPageFields = "blog" | "resources" | "legal";
type FieldsMapper<K extends PageCollectionName> = (
  entry: CollectionEntry<K>,
) => PageFields | Promise<PageFields>;

function definePageCollection<K extends PageCollectionName>(
  config: {
    collection: K;
    /** e.g. "blog/" → /blog/{id}/ */
    basePath: string;
    /** Default: every entry. */
    filter?: (entry: CollectionEntry<K>) => boolean;
  } & (K extends WithPageFields
    ? {
        /** Default: the entry's own title, description, dates and robots. */
        fields?: FieldsMapper<K>;
      }
    : { fields: FieldsMapper<K> }),
) {
  // The conditional type above checks call sites; inside, it's the plain mapper.
  const fields = config.fields as FieldsMapper<K> | undefined;
  return {
    ...config,
    async records(): Promise<PageRecord[]> {
      const entries = await getCollection(config.collection, config.filter);
      return Promise.all(
        entries.map(async (entry) => ({
          path: `${config.basePath}${entry.id}/`,
          ...(fields
            ? await fields(entry)
            : defaultFields(entry as CollectionEntry<WithPageFields>)),
        })),
      );
    },
  };
}

const defaultFields = (entry: CollectionEntry<WithPageFields>): PageFields => {
  const { title, description, publishDate, contentModifiedDate, robots } = entry.data;
  return { title, description, publishDate, contentModifiedDate, robots, byline: site.name };
};

// To add a section, see AGENTS.md → Page registry.
const pageCollections = [
  definePageCollection({
    collection: "blog",
    basePath: "blog/",
    fields: async (entry) => ({
      ...defaultFields(entry),
      byline: (await getPerson(entry.data.author)).data.name,
      imageLoc: entry.data.cover?.image,
    }),
  }),
  definePageCollection({ collection: "resources", basePath: "resources/", filter: isResourcePage }),
  definePageCollection({ collection: "legal", basePath: "legal/" }),
  definePageCollection({
    collection: "people",
    basePath: "people/",
    filter: (entry) => !!entry.data.profile,
    fields: (entry) => {
      const profile = entry.data.profile!;
      return {
        title: entry.data.name,
        description: profile.description,
        publishDate: profile.publishDate,
        contentModifiedDate: profile.contentModifiedDate,
        robots: profile.robots,
        byline: entry.data.name,
        card: "site",
      };
    },
  }),
];

/** Dated by its oldest post, and by the newest change on pages 1 to `n` (postsThroughPage). */
function listingRecord(
  path: string,
  title: string,
  description: string,
  posts: Post[],
  n: number,
): PageRecord {
  const total = pageCount(posts);
  const shown = pageItems(posts, n).map((post) => post.data.publishDate.getTime());
  const before = postsThroughPage(posts, n).map((post) =>
    Math.max(post.data.publishDate.getTime(), post.data.contentModifiedDate.getTime()),
  );
  return {
    path: path.replace(/^\//, ""),
    title: pageTitle(title, n),
    description: pageDescription(description, n, total),
    publishDate: new Date(Math.min(...shown)),
    contentModifiedDate: new Date(Math.max(...before)),
    byline: site.name,
    card: "site",
  };
}

/** /blog/page/{n}/ and the category archives. An empty category is noindex, so has none. */
async function archiveRecords(): Promise<PageRecord[]> {
  const posts = await getPostsNewestFirst();
  const { rest } = splitFeatured(posts);
  const blogPages = Array.from({ length: pageCount(rest) - 1 }, (_, i) =>
    listingRecord(blogPagePath(i + 2), blogMeta.title, blogMeta.description, rest, i + 2),
  );
  const categoryPages = (await getCategories()).flatMap((category) => {
    const listed = postsInCategory(posts, category.id);
    if (listed.length === 0) return [];
    const { label, description } = category.data;
    return Array.from({ length: pageCount(listed) }, (_, i) =>
      listingRecord(categoryPagePath(category.id, i + 1), label, description, listed, i + 1),
    );
  });
  return [...blogPages, ...categoryPages];
}

/** Every page but the standalone ones (src/lib/standalone-pages.ts). */
export async function getPageRecords(): Promise<PageRecord[]> {
  const groups = await Promise.all([
    ...pageCollections.map((pc) => pc.records()),
    archiveRecords(),
  ]);
  return groups.flat();
}

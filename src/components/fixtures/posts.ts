// Sample posts for stories. Only the fields the cards read; the cast stands in for
// the rest of a collection entry.
import type { Post } from "@/lib/blog";

const post = (id: string, title: string, description: string, date: string, category?: string) =>
  ({
    id,
    collection: "blog",
    data: {
      title,
      description,
      publishDate: new Date(date),
      contentModifiedDate: new Date(date),
      ...(category ? { category: { collection: "blogCategories", id: category } } : {}),
    },
  }) as unknown as Post;

export const posts: Post[] = [
  post(
    "set-up-your-site",
    "Set up your site",
    "Make the starter yours: domain, brand, content and deploy.",
    "2026-12-16",
    "guides",
  ),
  post(
    "write-a-post",
    "Write a post in <em>MDX</em>",
    "Frontmatter, images, video and code blocks in one file.",
    "2026-11-02",
  ),
  post("ship-it", "Ship it", "Preview deploys, checks and the first release.", "2026-10-20"),
];

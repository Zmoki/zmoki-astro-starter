import { globSync } from "node:fs";
import { defineCollection, reference, z } from "astro:content";
import { file, glob } from "astro/loaders";
import { isOnImageOrigin } from "./lib/image-origin.ts";

// e.g. ["noindex"], which also drops the page from the sitemap.
const robots = z.array(z.string()).optional();

// A post in a subfolder could take an archive's URL (/blog/page/{n}/, /blog/category/{id}/).
const nestedPosts = globSync("src/content/blog/*/**/*.{md,mdx}");
if (nestedPosts.length) {
  throw new Error(`Move these posts directly into src/content/blog/: ${nestedPosts.join(", ")}`);
}

const blog = defineCollection({
  loader: glob({ pattern: "*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    description: z.string(),
    publishDate: z.coerce.date(),
    contentModifiedDate: z.coerce.date(),
    // A landscape photo, 16:9, at least 1200px wide, as a full URL. See the /images skill.
    cover: z
      .object({
        image: z.url({ message: "must be a full URL: a local file isn't supported here" }),
        alt: z.string().min(1),
      })
      .optional(),
    // Set on cross-posted content so search engines credit the original.
    canonical: z.url().optional(),
    // The byline, author bio, schema.org author and OG card.
    author: reference("people"),
    // The post card's badge, linking to its archive.
    category: reference("blogCategories").optional(),
    // Pins the post to the blog index's hero; the newest one wins.
    featured: z.boolean().default(false),
    robots,
  }),
});

const resources = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/resources" }),
  schema: z.object({
    type: z.enum(["page", "link"]),
    name: z.string(),
    title: z.string(),
    description: z.string(),
    url: z.string().optional(),
    publishDate: z.coerce.date(),
    contentModifiedDate: z.coerce.date(),
    order: z.number(),
    form: z
      .object({
        // See src/components/Form.astro.
        formId: z.string(),
        buttonText: z.string(),
        title: z.string(),
        description: z.string(),
        /** A smaller line under the description. */
        note: z.string().optional(),
      })
      .optional(),
    // The gated file. The thank-you page links it too, so delivery doesn't rely on the email.
    // A lead-magnet gate, not access control: anyone with the URL can download it.
    asset: z
      .object({
        url: z.string().optional(),
        document: reference("documents").optional(),
        label: z.string().optional(),
      })
      .refine((asset) => !asset.url !== !asset.document, {
        message: "set either url or document",
      })
      .optional(),
    robots,
  }),
});

// A map, not a list: a repeated key is a YAML error, where a repeated list id only warns.
const people = defineCollection({
  loader: file("src/content/people.yaml"),
  schema: z.object({
    name: z.string(),
    /** Their title alone, e.g. "Founder". */
    role: z.string(),
    company: z.string().optional(),
    /** Their own site. */
    url: z.url().optional(),
    /** A short first-person blurb: the author box under posts and the profile page. */
    bio: z.string().optional(),
    /** A photo, as a full URL on the image origin: the CSP blocks images from other hosts. */
    image: z
      .object({
        src: z.string().refine((src) => isOnImageOrigin(src), {
          message: "must be a full URL on the image origin (site.platform.imagesCDNHost)",
        }),
        alt: z.string().min(1),
      })
      .optional(),
    /** Profiles elsewhere (GitHub, LinkedIn, …), shown on the profile page and as sameAs. */
    socials: z.array(z.object({ label: z.string(), url: z.url() })).optional(),
    /** Turns on /people/{id}/. */
    profile: z
      .object({
        description: z.string(),
        publishDate: z.coerce.date(),
        contentModifiedDate: z.coerce.date(),
        robots,
      })
      .optional(),
  }),
});

const blogCategories = defineCollection({
  loader: file("src/content/blog-categories.yaml"),
  schema: z.object({
    label: z.string(),
    /** The archive page's description (meta, OG card, intro). */
    description: z.string(),
  }),
});

const legal = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/legal" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishDate: z.coerce.date(),
    contentModifiedDate: z.coerce.date(),
    robots,
  }),
});

// See src/lib/documents.ts. `npm run build:redirects` reads the same file.
const documents = defineCollection({
  loader: file("src/content/documents.yaml"),
  schema: z.object({
    title: z.string(),
    file: z.string(),
    year: z.number().int(),
    legacy: z.array(z.string()).optional(),
  }),
});

export const collections = {
  blog,
  resources,
  legal,
  people,
  blogCategories,
  documents,
};

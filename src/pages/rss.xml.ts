import rss from "@astrojs/rss";
import sanitizeHtml from "sanitize-html";
import { site } from "@/site.config";
import { getPostsNewestFirst } from "@/lib/page-collections";
import { isOnImageOrigin } from "@/lib/image-origin";
import { publishedImageUrl } from "@/lib/images";
import { imageSources, postToHtml, replaceImageSources } from "@/lib/feed-html";
import type { Post } from "@/lib/blog";
import { getOgImage } from "@/og/manifest";
import { meta as blogIndexMeta } from "@/pages/blog/index.astro";

const absolutizeUrls = (html: string, siteUrl: string): string =>
  html.replace(/\b(href|src)=["'](\/[^"']+)["']/g, `$1="${siteUrl}$2"`);

/** Points committed images and images on the origin at their published renditions. */
async function publishImages(html: string, post: Post): Promise<string> {
  const published = new Map<string, string>();
  for (const src of imageSources(html)) {
    const image = post.data.bodyImages[src] ?? (isOnImageOrigin(src) && src);
    if (image) published.set(src, await publishedImageUrl(image));
  }
  return replaceImageSources(html, (src) => published.get(src));
}

export async function GET(context: { site: URL | undefined }) {
  const siteUrl = String(context.site ?? site.domain).replace(/\/$/, "");

  const sortedPosts = await getPostsNewestFirst();

  const items = await Promise.all(
    sortedPosts.map(async (post) => {
      const html = await publishImages(absolutizeUrls(postToHtml(post.body ?? ""), siteUrl), post);

      const ogImageUrl = `${siteUrl}${(await getOgImage(`/blog/${post.id}/`)).path}`;

      // Drop leftover captions and the empty figures they leave.
      const withoutCaptions = html
        .replace(/<figcaption[^>]*>[\s\S]*?<\/figcaption>/gi, "")
        .replace(/<figure[^>]*>\s*<\/figure>/gi, "");

      // `video`/`source` stay allowed for raw <video> embeds in MDX.
      const sanitizedContent = sanitizeHtml(withoutCaptions, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat([
          "img",
          "video",
          "source",
          "figure",
          "figcaption",
        ]),
        allowedAttributes: {
          ...sanitizeHtml.defaults.allowedAttributes,
          video: ["src", "width", "height"],
          source: ["src", "type"],
          img: ["src", "alt", "width", "height", "loading", "class"],
        },
      });

      const customData = `<media:content
        type="image/png"
        medium="image"
        url="${ogImageUrl}" />`;

      return {
        title: post.data.title,
        description: post.data.description,
        link: `/blog/${post.id}/`,
        pubDate: post.data.publishDate,
        content: sanitizedContent,
        customData,
      };
    }),
  );

  return rss({
    title: site.name,
    description: blogIndexMeta.description,
    site: siteUrl,
    xmlns: {
      media: "http://search.yahoo.com/mrss/",
      atom: "http://www.w3.org/2005/Atom",
    },
    // Self link, which feed validators expect.
    customData: `<atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />`,
    items,
  });
}

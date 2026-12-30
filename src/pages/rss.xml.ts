import rss from "@astrojs/rss";
import sanitizeHtml from "sanitize-html";
import MarkdownIt from "markdown-it";
import { site } from "@/site.config";
import { getPostsNewestFirst } from "@/lib/page-collections";
import { isOnImageOrigin } from "@/lib/image-origin";
import { publishedImageUrl } from "@/lib/images";
import { calloutsToMarkdown } from "@/lib/feed-callouts";
import { getOgImage } from "@/og/manifest";
import { meta as blogIndexMeta } from "@/pages/blog/index.astro";

const parser = new MarkdownIt({
  html: true, // for the placeholders of imagesToPlaceholders
  linkify: true,
  breaks: true,
});
// Also link www.example.com.
parser.linkify.set({ fuzzyLink: true });

function stripImports(content: string): string {
  return content.replace(/^import\s+.*?from\s+["'][^"']+["'];?\s*$/gm, "").trim();
}

const absolutizeUrls = (html: string, siteUrl: string): string =>
  html.replace(/\b(href|src)=["'](\/[^"']+)["']/g, `$1="${siteUrl}$2"`);

const IMG_SRC = /(<img\b[^>]*?\ssrc\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;

/** Points images on the origin at their published renditions. */
async function publishOriginImages(html: string): Promise<string> {
  // markdown-it escapes & in attributes.
  const urlOf = (m: (string | undefined)[]) =>
    (m[2] ?? m[3] ?? m[4] ?? "").replaceAll("&amp;", "&");
  const published = new Map<string, string>();
  for (const match of html.matchAll(IMG_SRC)) {
    const url = urlOf(match);
    if (isOnImageOrigin(url) && !published.has(url))
      published.set(url, await publishedImageUrl(url));
  }
  return html.replace(IMG_SRC, (tag, before: string, ...groups: (string | undefined)[]) => {
    const url = published.get(urlOf([tag, before, ...groups]));
    return url ? `${before}"${url}"` : tag;
  });
}

/**
 * Replaces <Image> components, with the figure around them, with an "[Image: alt]"
 * placeholder. Regex-based, so it only handles the components this starter ships in posts.
 */
function imagesToPlaceholders(content: string): string {
  const placeholder = (_: string, attrs: string) =>
    `<p><em>[Image: ${attrs.match(/alt=["']([^"']+)["']/)?.[1] ?? "Image"}]</em></p>`;
  return content
    .replace(
      /<figure[^>]*>[\s\S]*?<Image\s+([^>]+)\s*\/?>[\s\S]*?<figcaption[^>]*>[\s\S]*?<\/figcaption>[\s\S]*?<\/figure>/g,
      placeholder,
    )
    .replace(/<Image\s+([^>]+)\s*\/?>/g, placeholder);
}

export async function GET(context: { site: URL | undefined }) {
  const siteUrl = String(context.site ?? site.domain).replace(/\/$/, "");

  const sortedPosts = await getPostsNewestFirst();

  const items = await Promise.all(
    sortedPosts.map(async (post) => {
      const markdown = imagesToPlaceholders(calloutsToMarkdown(stripImports(post.body ?? "")));
      const html = await publishOriginImages(absolutizeUrls(parser.render(markdown), siteUrl));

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

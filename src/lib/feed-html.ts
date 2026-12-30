import MarkdownIt from "markdown-it";
import { calloutsToMarkdown } from "./feed-callouts.ts";

// A post's body as the RSS feed's HTML. src/content.config.ts uses it too, to find the
// committed images the feed needs.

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

// Code comes first, so a comment shown as an example stays.
const COMMENT =
  /(^[ \t]*(`{3,}|~{3,})[\s\S]*?^[ \t]*\2|`[^`\n]+`)|<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/gm;

/** Drops HTML and MDX comments, or an image in one would be published. */
const stripComments = (content: string): string =>
  content.replace(COMMENT, (_match, code?: string) => code ?? "");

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

export const postToHtml = (body: string): string =>
  parser.render(imagesToPlaceholders(calloutsToMarkdown(stripImports(stripComments(body)))));

const IMG_SRC = /(<img\b[^>]*?\ssrc\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;

// markdown-it escapes & in attributes.
const srcOf = (groups: (string | undefined)[]) =>
  (groups.find((group) => group !== undefined) ?? "").replaceAll("&amp;", "&");

export const imageSources = (html: string): string[] => [
  ...new Set([...html.matchAll(IMG_SRC)].map((match) => srcOf(match.slice(2, 5)))),
];

/** Keeps a src that `replace` has no answer for. */
export const replaceImageSources = (
  html: string,
  replace: (src: string) => string | undefined,
): string =>
  html.replace(IMG_SRC, (tag, before: string, ...groups: (string | undefined)[]) => {
    const url = replace(srcOf(groups.slice(0, 3)));
    return url ? `${before}"${url}"` : tag;
  });

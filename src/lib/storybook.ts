import { site } from "../site.config.ts";
import { VIDEO_PLAYER_ORIGINS, VIDEO_THUMBNAIL_HOSTS } from "./video.ts";

/** Where the static Storybook, with the brand guide in it, is published. */
export const STORYBOOK_PATH = "/-/astro/brand/";

/**
 * Storybook's pages need inline scripts and to frame their own story iframe, so the
 * path gets its own CSP. Only Cloudflare can replace the site's policy for one path
 * (`! Header`); on other hosts Storybook isn't published.
 */
export const storybookPublished = site.platform.deploy === "cloudflare";

export const storybookCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  // Stories render images unoptimized, so video thumbnails load from the video host.
  `img-src 'self' data: ${VIDEO_THUMBNAIL_HOSTS.map((host) => `https://${host}`).join(" ")}`,
  "font-src 'self' data:",
  "connect-src 'self'",
  `frame-src 'self' ${VIDEO_PLAYER_ORIGINS.join(" ")}`,
  "frame-ancestors 'self'",
  // Story forms render real provider forms; never submit them.
  "form-action 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

/** The brand guide's pages, as Storybook story ids (stories in src/storybook/). */
export type BrandPageId =
  "overview" | "color" | "typography" | "forms" | "components" | "voice" | "og-images";

// The components page opens the Components folder; the rest are in Brand.
const brandStoryQuery = (id: BrandPageId) =>
  `?path=/story/${id === "components" ? "components-overview--overview" : `brand-${id}--${id}`}`;

/** A brand page's URL from the site's own pages. */
export const brandPageHref = (id: BrandPageId) => `${STORYBOOK_PATH}${brandStoryQuery(id)}`;

/**
 * A brand page's URL from inside a story, with target="_top". Relative to the story
 * iframe, so it works both published and in dev:storybook, which serves from "/".
 */
export const brandStoryHref = (id: BrandPageId) => `./${brandStoryQuery(id)}`;

/** A component story's URL from inside a story, with target="_top". */
export const componentStoryHref = (name: string, story: string) =>
  `./?path=/story/components-${name.toLowerCase()}--${story}`;

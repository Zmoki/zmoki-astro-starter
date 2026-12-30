import { site } from "../site.config.ts";
import type { Platform } from "./deploy.ts";
import { VIDEO_PLAYER_ORIGINS, VIDEO_THUMBNAIL_HOSTS } from "./video.ts";

export const STORYBOOK_PATH = "/-/astro/brand/";

/**
 * Storybook needs its own CSP: inline scripts, and framing its own story iframe. Only
 * Cloudflare can replace the site's policy for one path.
 */
export const storybookPublished = (site.platform.deploy as Platform) === "cloudflare";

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

/** Story ids of the pages in src/storybook/. */
export type BrandPageId =
  "overview" | "color" | "typography" | "forms" | "components" | "voice" | "og-images";

// The components page opens the Components folder; the rest are in Brand.
const brandStoryQuery = (id: BrandPageId) =>
  `?path=/story/${id === "components" ? "components-overview--overview" : `brand-${id}--${id}`}`;

/** A brand page's URL from the site's own pages. */
export const brandPageHref = (id: BrandPageId) => `${STORYBOOK_PATH}${brandStoryQuery(id)}`;

/** From inside a story, with target="_top". Relative, so it also works in dev:storybook. */
export const brandStoryHref = (id: BrandPageId) => `./${brandStoryQuery(id)}`;

export const componentStoryHref = (name: string, story: string) =>
  `./?path=/story/components-${name.toLowerCase()}--${story}`;

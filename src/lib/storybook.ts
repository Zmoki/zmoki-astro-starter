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

/** The brand guide's pages, as Storybook story ids (`Brand/<Title>` stories in src/brand/). */
export type BrandPageId =
  "overview" | "color" | "typography" | "forms" | "components" | "voice" | "og-images";

/** A brand page's URL in the published Storybook. Open it with target="_top" from a story. */
export const brandPageHref = (id: BrandPageId) =>
  `${STORYBOOK_PATH}?path=/story/brand-${id}--${id}`;

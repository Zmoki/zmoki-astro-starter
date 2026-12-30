import { site } from "../site.config.ts";

// No astro:assets here, so astro.config.mjs and src/markdown/ can import it.

export const IMAGE_ORIGIN = (site.platform.imagesCDNHost || "").trim().replace(/\/+$/, "");

/** Whether Astro optimizes this URL at build (it's on the image origin). */
export const isOnImageOrigin = (src: string, origin = IMAGE_ORIGIN): boolean =>
  !!origin && src.startsWith(`${origin}/`);

/** Whether this is a path to an image file in the repo. "/x.jpg" is in public/, never optimized. */
export const isLocalImage = (src: string): boolean =>
  /^[^/{].*\.(jpe?g|png|webp|avif|gif|tiff|svg)$/i.test(src) && !URL.canParse(src);

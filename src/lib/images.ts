import { getImage, inferRemoteSize } from "astro:assets";
import { site } from "@/site.config";
import { isOnImageOrigin } from "@/lib/image-origin";

// The image origin is never published: every URL handed out goes through publishedImageUrl.
// See the /images skill.

// Google Discover wants a primary image at least 1200px wide.
const PUBLISHED_WIDTH = 1200;

const sizes = new Map<string, ReturnType<typeof inferRemoteSize>>();

/** A remote image's natural size, fetched once per build. */
export function remoteImageSize(src: string): ReturnType<typeof inferRemoteSize> {
  let size = sizes.get(src);
  if (!size) sizes.set(src, (size = inferRemoteSize(src)));
  return size;
}

/**
 * The absolute URL of a webp rendition under /_astro, at most 1200px wide.
 * A URL off the origin is returned as is: it's already public and Astro doesn't fetch it.
 */
export async function publishedImageUrl(src: ImageMetadata | string): Promise<string> {
  if (typeof src === "string" && !isOnImageOrigin(src)) return src;
  // Astro doesn't rasterize SVGs.
  if (typeof src !== "string" && src.format === "svg") return new URL(src.src, site.domain).href;
  const natural = typeof src === "string" ? await remoteImageSize(src) : src;
  const width = Math.min(PUBLISHED_WIDTH, natural.width);
  const height = Math.round((natural.height * width) / natural.width);
  // One file: the site-wide layout would also render a srcset nobody reads.
  const image = await getImage({ src, width, height, format: "webp", layout: "none" });
  return new URL(image.src, site.domain).href;
}

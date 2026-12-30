import type { AstroGlobal } from "astro";
import { site } from "@/site.config";
import { previewOrigin } from "./deploy";

// Every absolute URL the site emits goes through here, on one of two origins that differ
// only under `astro dev` and on previews. OG images use the current one, so a preview's
// og:image points at a card that exists there.

function resolveCurrentOrigin(astro: AstroGlobal, siteOrigin: URL): URL {
  if (import.meta.env.DEV) {
    return new URL(astro.url.origin);
  }
  const preview = previewOrigin(site.platform.deploy);
  if (preview) {
    try {
      return new URL(preview);
    } catch {
      // Malformed preview URL: fall back to production.
    }
  }
  return siteOrigin;
}

export interface SiteUrls {
  /** Production. */
  readonly siteOrigin: URL;
  /** This deployment: the dev server, the preview, or production. */
  readonly currentOrigin: URL;
  /** On the production origin: canonical, og:url, RSS, JSON-LD. */
  absoluteUrl(path: string): string;
  /** On the current origin: OG images. */
  currentAbsoluteUrl(path: string): string;
}

export function siteUrls(astro: AstroGlobal): SiteUrls {
  // astro.config sets `site`; Storybook's dev renderer doesn't load that config.
  const siteOrigin = astro.site ?? new URL(site.domain);
  const currentOrigin = resolveCurrentOrigin(astro, siteOrigin);

  return {
    siteOrigin,
    currentOrigin,
    absoluteUrl: (path) => new URL(path, siteOrigin).toString(),
    currentAbsoluteUrl: (path) => new URL(path, currentOrigin).toString(),
  };
}

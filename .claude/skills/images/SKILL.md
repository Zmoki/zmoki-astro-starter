---
description: Set up or work on content images (png/jpg/webp) — remote-hosted originals, build-time optimization, responsive images, a post cover image, and image SEO (Google Discover / image sitemaps). Use when the user wants to add content images, host originals on a bucket/CDN (R2, S3…), add a post cover, cache optimized images in CI, or change how the <Image> component / Markdown images work.
---

# Content images

Content images (photos: png/jpg/webp) are optimized at build by `astro:assets`: resized, re-encoded to AVIF with a WebP fallback, content-hashed into `dist/_astro/`. `image.layout: "constrained"` in `astro.config.mjs` makes them responsive by default. There's no runtime CDN transform.

Originals live in one of two places:

- **Committed**: a file in `src/images/`. Import it in a component; give its relative path in Markdown, frontmatter and `people.yaml`. Builds never fetch.
- **Remote origin**: a bucket/CDN (e.g. an R2 bucket on a custom domain) set as `site.platform.imagesCDNHost` in `src/site.config.ts`. Astro downloads and optimizes at build.

Key files:

- `src/components/Image.astro`: the only image component.
- `src/lib/images.ts`: `publishedImageUrl(src)`, the URL of a 1200px WebP rendition under `/_astro` (an SVG stays as it is).

## The origin is never published

The origin is a build input. A leaked origin gets crawled in place of the site's own URLs, and anyone can hotlink the full-size originals. So JSON-LD (`contentUrl`, `BlogPosting.image`) and the image sitemap use `publishedImageUrl`, the CSP `img-src` doesn't list the origin, and `npm run check:origin` (in CI, after the build) fails if the origin host appears in any file in `dist/`.

## Enable a remote origin

1. Set `platform.imagesCDNHost: "https://images.example.com"` (a full URL) in `src/site.config.ts`.
2. Upload originals (e.g. `wrangler r2 object put <bucket>/<key> --file=… --remote`) and reference them by full URL.

## Authoring

**`<Image>`**: `src` is an imported asset or a full remote URL. A remote `src` without `width` and `height` is measured at build. `priority` sets eager loading + `fetchpriority=high`; use it on the LCP/hero image only.

```astro
<Image src="https://images.example.com/photo.jpg" alt="…" width={1200} height={675} priority />

<Image src="https://images.example.com/photo.jpg" alt="…" width={1200} height={675}>
  A caption.
</Image>
```

- A caption (the default slot) wraps the image in `<figure>` + `<figcaption>`.
- Every image emits a schema.org `ImageObject` license JSON-LD (license, acquireLicensePage, creditText, copyrightNotice, creator) from `site.copyright.images.license` and `site.organization`. Override per image with `author={{ name, url }}` (credits a Person) and/or `licenseUrl="…"`, or drop it with `schema={false}` for a photo the site doesn't own (people's photos).

**Markdown `![alt](…)`** and a raw `<img>` work with local files (`../../images/photo.jpg`) and origin URLs:

- In `.mdx` they go through `<Image>` (`src/components/MarkdownImage.astro`).
- In `.md`, Astro optimizes them itself: WebP only, no license JSON-LD. A raw `<img>` keeps only `src`, `alt` and `title`.
- Any other URL stays a plain `<img>` with no license JSON-LD, and the CSP blocks it unless you add its host to `img-src` in `src/headers/headers.config.ts`.
- The feed links their published renditions. `bodyImages` in `src/content.config.ts` finds the local ones.
- An `<img>` inside a `<picture>`, or in a component or page, isn't touched. With an origin URL, the CSP blocks it and `check:origin` fails.

## Post cover and Google Discover

A post's optional `cover` (`{ image, alt }` in blog frontmatter) is a real photo, separate from the OG card. It renders as the hero (LCP), and its published rendition becomes `BlogPosting.image` and the `<image:loc>` in the image sitemap (`src/pages/sitemap.xml.ts`). Google Discover reads these. `og:image` stays the OG card.

```yaml
cover:
  image: "../../images/photo.jpg" # or "https://images.example.com/photo.jpg"
  alt: "Describe the photo"
```

- `image` and `alt` are both required when `cover` is set. `image` is a path relative to the post or a full URL on the image origin; a missing file or another host fails the build. A person's `image.src` in `people.yaml` works the same way.
- For Discover, use a landscape photo at least 1200px wide, 16:9, not text-heavy ([docs](https://developers.google.com/search/docs/appearance/google-discover)). `max-image-preview:large` is already set.
- Without `cover`, `BlogPosting.image` falls back to the OG card and there's no image-sitemap entry.

## Reachability and CI caching

- The origin must be reachable at build time. Images off it aren't fetched, so a down host can't fail the build.
- Astro caches optimized images and fonts in `node_modules/.astro/assets` and `node_modules/.astro/fonts`. `npm ci` wipes them, so CI restores both from a cache (`.github/workflows/ci.yml`). Cache only these two.
- Deploy hosts have their own build cache. Point it at the same two directories, and check they survive the host's install step, since `npm ci` deletes `node_modules`.

## Verify

- `npm run build`: the cover is a `<picture>` with an AVIF `<source>` and a `/_astro/*.webp` `<img>`, each with a srcset of distinct sizes; the JSON-LD `image` and `/sitemap.xml`'s `<image:loc>` are a `/_astro/*.webp` URL; `node_modules/.astro/assets/` fills with avif and webp files.
- `npm run check:origin` passes.
- `npm run check:sd` validates the JSON-LD.

# Changelog

Notable changes to the starter. A copied site doesn't update itself: compare your `package.json` `version` with the sections below, and follow the PR links for the code.

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [semver](https://semver.org/) as seen by a site built from the starter: **major** means you must change your own code or content, **minor** adds or improves something, **patch** fixes something.

## [Unreleased]

### Changed

- The sample SEO checklist is `noindex` and out of the top nav, because it's a demo. ([#94](https://github.com/Zmoki/zmoki-astro-starter/pull/94))

## [3.0.0] - 2026-12-30

### Breaking changes

What to change in your copy if you bring this release in:

- **Site config:** add `organization.logo`, `asks` and `platform.documentsStore` to `src/site.config.ts`. ([#72](https://github.com/Zmoki/zmoki-astro-starter/pull/72), [#70](https://github.com/Zmoki/zmoki-astro-starter/pull/70), [#47](https://github.com/Zmoki/zmoki-astro-starter/issues/47))
- **Post authors:** replace `author: { name, url, bio }` with a person's id, and add that person to `src/content/people.yaml`. ([#73](https://github.com/Zmoki/zmoki-astro-starter/pull/73))
- **Posts** must sit directly in `src/content/blog/`; one in a subfolder fails the build. ([#74](https://github.com/Zmoki/zmoki-astro-starter/pull/74))
- **Post covers** must be a file in the repo or on your `imagesCDNHost`; any other host fails the build. ([#87](https://github.com/Zmoki/zmoki-astro-starter/pull/87), [#88](https://github.com/Zmoki/zmoki-astro-starter/pull/88))
- **Images in components and pages:** use `<Image>` for one on your image origin. The CSP now blocks a plain `<img>`. ([#66](https://github.com/Zmoki/zmoki-astro-starter/pull/66))
- **Your own pages:** wrap the content in `Hero` and `Section`. `BaseLayout` no longer has the `wide` prop or a `<main>` container. ([#76](https://github.com/Zmoki/zmoki-astro-starter/pull/76))
- **Your own article layouts:** pass `article` to `BaseLayout`, or the page is marked up as a website. ([#71](https://github.com/Zmoki/zmoki-astro-starter/pull/71))
- **`PostCard`** takes `post={entry}` instead of the entry's fields as props. ([#74](https://github.com/Zmoki/zmoki-astro-starter/pull/74))
- **Brand guide:** its pages moved from `src/pages/-/astro/brand/` to stories in `src/storybook/`, and `BrandLayout` is gone. Only Cloudflare publishes it. ([#51](https://github.com/Zmoki/zmoki-astro-starter/issues/51))
- **Vercel:** the build now owns `rewrites` in `vercel.json`. Move your own into a redirects CSV as `200` rows. ([#47](https://github.com/Zmoki/zmoki-astro-starter/issues/47))
- **Amplify:** delete `customHeaders.json`, commit the generated `customHttp.yml`, and clear headers pasted into the console. ([#75](https://github.com/Zmoki/zmoki-astro-starter/pull/75))

### Added

- A `/setup` skill for new sites: it asks what the site needs, fills in the config, and removes the features and sample content you don't want. ([#87](https://github.com/Zmoki/zmoki-astro-starter/pull/87))
- Storybook with the brand guide and a story for each component. `npm run dev:storybook` runs it. ([#51](https://github.com/Zmoki/zmoki-astro-starter/issues/51))
- People: authors live in one file, and a `profile` gives a person a page at `/people/{id}/`. ([#73](https://github.com/Zmoki/zmoki-astro-starter/pull/73))
- Blog categories with their own archives, a featured post and pagination. ([#74](https://github.com/Zmoki/zmoki-astro-starter/pull/74))
- `Callout` and `Video` (YouTube and Vimeo, loaded on click) components, and a table of contents on longer posts. In `.mdx` they need no import. ([#41](https://github.com/Zmoki/zmoki-astro-starter/issues/41), [#50](https://github.com/Zmoki/zmoki-astro-starter/issues/50))
- Images committed to the repo work as post covers, people's photos and in the feed. ([#88](https://github.com/Zmoki/zmoki-astro-starter/pull/88))
- PDFs from a bucket, served at `/documents/{id}.pdf`, with redirects from their old paths. ([#47](https://github.com/Zmoki/zmoki-astro-starter/issues/47))
- `Hero` and `Section`, the two blocks every page is built from. ([#76](https://github.com/Zmoki/zmoki-astro-starter/pull/76))
- Breadcrumbs, and structured data for the site, its owner, breadcrumbs, profiles and videos. ([#72](https://github.com/Zmoki/zmoki-astro-starter/pull/72), [#73](https://github.com/Zmoki/zmoki-astro-starter/pull/73), [#41](https://github.com/Zmoki/zmoki-astro-starter/issues/41))
- A square social card beside each landscape one, Twitter titles and descriptions, and a `head` slot on `BaseLayout`. ([#71](https://github.com/Zmoki/zmoki-astro-starter/pull/71))
- Analytics events for calls to action, a `location` on every click event, and a console provider that logs events when analytics is off. ([#70](https://github.com/Zmoki/zmoki-astro-starter/pull/70))
- Table captions in Markdown, and wide tables that scroll in their own box. ([#68](https://github.com/Zmoki/zmoki-astro-starter/pull/68))
- Preview deploys are `noindex`. ([#67](https://github.com/Zmoki/zmoki-astro-starter/pull/67))
- Docs that list what the site has now: `ANALYTICS.md`, `FORMS.md`, `INFRASTRUCTURE.md` and `STRUCTURED-DATA.md` in `src/`. ([#70](https://github.com/Zmoki/zmoki-astro-starter/pull/70), [#72](https://github.com/Zmoki/zmoki-astro-starter/pull/72), [#77](https://github.com/Zmoki/zmoki-astro-starter/pull/77))
- Unit tests (`npm test`), and `npm run check:origin`, which fails if a built file names your image or PDF storage. Both run in CI. ([#66](https://github.com/Zmoki/zmoki-astro-starter/pull/66), [#69](https://github.com/Zmoki/zmoki-astro-starter/pull/69))
- Lighthouse CI checks the new Agentic Browsing category. ([#92](https://github.com/Zmoki/zmoki-astro-starter/pull/92))

### Changed

- The starter's own PostHog, Turnstile and Brevo ids are no longer the defaults, so a copy can't send its visitors' data to them. Set yours in the config files or on the host. ([#85](https://github.com/Zmoki/zmoki-astro-starter/pull/85))
- Published pages, the feed and the sitemap no longer name your image origin. Content images are AVIF with a WebP fallback. ([#66](https://github.com/Zmoki/zmoki-astro-starter/pull/66))
- Amplify headers apply on every deploy with no console step, and unknown paths return a 404 instead of the home page. ([#75](https://github.com/Zmoki/zmoki-astro-starter/pull/75))
- `200` redirect rows work on Vercel. ([#47](https://github.com/Zmoki/zmoki-astro-starter/issues/47))
- `resource_gate_viewed` fires when the form is on screen, not on page load. This changes your analytics data. ([#70](https://github.com/Zmoki/zmoki-astro-starter/pull/70))
- The email form's newsletter line moved from `ResourceLayout` to the resource's `form.description` and `form.note`. ([#86](https://github.com/Zmoki/zmoki-astro-starter/pull/86))
- The README, home page and first post explain the starter and Astro, and start from a prompt for an AI assistant. ([#90](https://github.com/Zmoki/zmoki-astro-starter/pull/90))
- Less code: Markdown plugins moved to `src/markdown/`, and `posthog-js` and `@thesvg/icons` are no longer installed. ([#69](https://github.com/Zmoki/zmoki-astro-starter/pull/69), [#84](https://github.com/Zmoki/zmoki-astro-starter/pull/84), [#86](https://github.com/Zmoki/zmoki-astro-starter/pull/86))
- CI cancels a PR's outdated runs, and Lighthouse reuses its image cache. ([#65](https://github.com/Zmoki/zmoki-astro-starter/pull/65))

### Fixed

- Vercel: header rules compile to patterns it accepts. It rejects the bare `*` that `vercel.json` had, in redirects too. ([#87](https://github.com/Zmoki/zmoki-astro-starter/pull/87))
- `npm run lhci:desktop` tests desktop instead of mobile. ([#91](https://github.com/Zmoki/zmoki-astro-starter/pull/91))
- `npm run check` passes with an empty `nav`, and `check:links` when the owner's site is the site itself. ([#87](https://github.com/Zmoki/zmoki-astro-starter/pull/87))
- Changelog links work in a new site: `npm create astro` leaves `CHANGELOG.md` out of the copy. ([#90](https://github.com/Zmoki/zmoki-astro-starter/pull/90))

### Security

- Vulnerable npm packages updated, including Vite, whose dev server allowed remote code execution when open to the network. ([#89](https://github.com/Zmoki/zmoki-astro-starter/pull/89))

## [2.0.0] - 2026-10-26

### Changed

- Satori 0.63 for OG cards. It sizes boxes as content-box, like browsers, so the card root now sets `boxSizing: border-box`. ([#62](https://github.com/Zmoki/zmoki-astro-starter/pull/62))
- `prettier-plugin-astro` 1.1 and `prettier-plugin-tailwindcss` 0.8. The Astro plugin now formats markup like Prettier's HTML and JSX, so `.astro` files were reformatted; the built site is unchanged. ([#62](https://github.com/Zmoki/zmoki-astro-starter/pull/62))
- Docs and code comments pruned: `AGENTS.md` is a short map pointing to the skills, the skills are about a third shorter, and comments explain why instead of restating code. Stale statements fixed. ([#60](https://github.com/Zmoki/zmoki-astro-starter/pull/60))
- Dependencies updated: Astro 7.4, `@astrojs/mdx` 8, `markdown-it` 15. Remark/rehype plugins moved into `unified({...})`, as Astro 7.4 requires. ([#58](https://github.com/Zmoki/zmoki-astro-starter/pull/58))
- Node pinned in one place, `.node-version` (24.22.1); CI reads it too. GitHub Actions `setup-node` v7, `cache` v6. ([#58](https://github.com/Zmoki/zmoki-astro-starter/pull/58))

### Fixed

- Analytics: `resource_gate_viewed` and `resource_gate_submitted` send the Brevo form id as `form_id` instead of the form URL, and `contact_email_clicked` fires for every `mailto:` link, not only the first. Both change your analytics data. ([#61](https://github.com/Zmoki/zmoki-astro-starter/pull/61))
- RSS self link no longer has a double slash; the home trust chip, blog timeline script and `Platform` type each read one source; the typography and OG brand pages match the real code. ([#61](https://github.com/Zmoki/zmoki-astro-starter/pull/61))

### Security

- The CSP no longer allows inline scripts. Scripts are bundled files; the GTM loader is allowed by hash; provider hosts come from each provider's config module. ([#57](https://github.com/Zmoki/zmoki-astro-starter/pull/57))
  **Breaking:** rewrite any `<script is:inline>` you added as a bundled `<script>`, and move GTM Custom HTML tags to built-in tags or templates.
- `npm audit`: 38 → 12 findings, no criticals. The rest come only through Lighthouse CI. ([#58](https://github.com/Zmoki/zmoki-astro-starter/pull/58))

## [1.0.0] - 2026-07-05

The starter as of [#35](https://github.com/Zmoki/zmoki-astro-starter/pull/35):

- Astro 7, Tailwind 4, MDX; site settings in `src/site.config.ts`.
- `blog`, `resources` (with email-gated downloads) and `legal` collections.
- SEO: canonicals, per-page robots, sitemap with images, RSS, JSON-LD, build-time OG cards.
- Redirects and headers compiled for Cloudflare Pages, Netlify, Vercel or AWS Amplify.
- Swappable analytics (PostHog, GTM), forms (Brevo) and captcha (Turnstile), off by default.
- Brand system: design tokens, self-hosted fonts, one brand mark, a brand guide at `/-/astro/brand/`.
- CI checks for format, types, lint, generated files, JSON-LD, links, sitemap and Lighthouse.
- Task playbooks for AI agents in `.claude/skills/`.

[Unreleased]: https://github.com/Zmoki/zmoki-astro-starter/compare/v3.0.0...HEAD
[3.0.0]: https://github.com/Zmoki/zmoki-astro-starter/compare/v2.0.0...v3.0.0
[2.0.0]: https://github.com/Zmoki/zmoki-astro-starter/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/Zmoki/zmoki-astro-starter/releases/tag/v1.0.0

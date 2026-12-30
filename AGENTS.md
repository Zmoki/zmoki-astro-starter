# AGENTS.md

Technical guide for AI coding agents (and humans) working on this repo. `CLAUDE.md` imports it; other tools read it directly.

This file is the map: what exists, where it lives, and the rules that apply everywhere. Task details live in the skills below. Schemas and props live in the code.

## Project

An Astro starter for personal and project websites: posts, resources and legal pages, with technical SEO, swappable vendors and a brand guide built in. Everything site-specific lives in **`src/site.config.ts`**; the rest is the reusable shell. Turning the starter into a new site: **`SETUP.md`**.

Stack: Astro 7 (static output), TypeScript, Tailwind CSS 4, MDX, Satori + resvg for OG images, Lighthouse CI. Node is pinned in `.node-version`.

## Skills

Task playbooks in `.claude/skills/<name>/SKILL.md`: plain Markdown, usable by any tool (Claude Code loads them as `/name`). **Before doing one of these tasks, read its skill and follow it.** It's the source of truth for that task; this file only summarizes.

| Skill              | Use it to                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `/run`             | start the dev server and check a change in the browser                                        |
| `/brand`           | change colors, typography, voice and tone, or the brand guide pages in `src/storybook/brand/` |
| `/redirects`       | add or edit redirects                                                                         |
| `/og-images`       | change the social-share cards                                                                 |
| `/analytics`       | enable, add or swap an analytics provider, or add a tracked event                             |
| `/structured-data` | add or edit schema.org JSON-LD                                                                |
| `/images`          | host, optimize and publish content images and post covers                                     |
| `/storybook`       | add or edit stories, run Storybook, or change how it's published                              |
| `/update-deps`     | update npm packages, GitHub Actions and the Node version in staged, verified commits          |

## Snapshot docs

Each describes the site as it is now, and changes in the same commit as what it describes. `FORMS.md` and `INFRASTRUCTURE.md` hold a site's own values, so a new site fills them in; the other two follow the code.

| Doc                      | Lists                                                              |
| ------------------------ | ------------------------------------------------------------------ |
| `src/ANALYTICS.md`       | every event, its trigger and props                                 |
| `src/FORMS.md`           | every form id and what it unlocks                                  |
| `src/STRUCTURED-DATA.md` | every schema type and the pages that carry it                      |
| `src/INFRASTRUCTURE.md`  | the host as deployed, the environment switches, a launch checklist |

This file explains how the code works and points to them, and to the skills; it doesn't repeat them.

## Commands

```
npm run dev              # dev server
npm run dev:storybook    # Storybook (src/storybook/), on port 6006
npm run build            # production build; also compiles redirects + headers, emits OG cards and publishes Storybook
npm run preview          # serve dist/
npm run check            # type check (astro check; plain tsc can't read .astro)
npm run lint             # ESLint
npm test                 # unit tests (node:test), today the Markdown plugins
npm run format           # Prettier — run before every commit
npm run favicons         # rasterize public/brand-mark.svg into the favicon set
npm run build:redirects  # compile src/redirects/*.csv into the host's redirect file
npm run build:headers    # compile src/headers/headers.config.ts into the host's header file
npm run check:redirects  # CI: fail if the committed redirect file is stale
npm run check:headers    # CI: fail if the committed header file is stale
npm run check:sd         # after build: validate every JSON-LD block in dist/
npm run check:links      # after build: no broken internal links, no hard-coded own origin
npm run check:sitemap    # after build: every indexable page is in sitemap.xml, and only those
npm run check:origin     # after build: the image origin appears in no built file
npm run lhci:mobile      # Lighthouse CI (also lhci:desktop)
npm run timeline:blog    # write blog-timeline.csv
```

From an agent or other non-interactive shell, Astro starts `dev` and `preview` in the background: read the URL it prints (the port can differ from 4321 when that's taken) and stop the server with `npx astro dev stop` or `npx astro preview stop`. Never free a port by killing whatever listens on it. For several worktrees at once, give each a stable port: `PORT=$(( 4300 + $(echo "$PWD" | cksum | cut -d' ' -f1) % 100 ))`.

## CI

- **`ci.yml`** (every push and PR to `main`): format check, type check, lint, unit tests, redirect and header drift checks, build, then `check:sd`, `check:links`, `check:sitemap` and `check:origin`. The build turns analytics and captcha on only for pushes to `main`, so that build matches production. No secrets are needed: provider config is committed.
- **`lighthouse.yml`**: Lighthouse CI on every push and PR, always with analytics and captcha off.
- **`changelog.yml`**: a PR must change `CHANGELOG.md` unless it has the `no-changelog` label.

## Rules

- **Write short.** This applies to docs, skills, comments, the changelog and PR descriptions. Say each fact once, in the file that owns it, and link to it elsewhere. Use plain short sentences, with no filler, history or restating. Comments say why, not what the code does.
- **Format before committing** (`npm run format`). The Tailwind plugin owns class order; don't reorder classes by hand. Prefix intentionally unused variables with `_`.
- **Content dates.** `publishDate` is the day a page first went public. A substantive edit (what the page says or shows) sets `contentModifiedDate` to today; a typo, link or formatting fix doesn't. It's the sitemap's `<lastmod>`, which Google trusts only while it stays accurate.
- **Generated files** (`public/_headers`, `public/_redirects`, `vercel.json`, `redirects.json`, `customHttp.yml`, `functions/documents/_documents.json`) are committed but never edited by hand. Change the source, rebuild, commit both.
- **Changelog.** Every PR that changes the starter adds a line or two under `## [Unreleased]` in `CHANGELOG.md`: what changed and why, plus the PR link, under a Keep a Changelog heading (`Added`, `Changed`, `Fixed`, `Removed`, `Security`). No adoption steps; the PR has the code. If people who copied the starter must change their own code or content, add one **Breaking:** sentence saying what. Label a PR `no-changelog` only when there's nothing worth telling them.

### Scripts and the CSP

`script-src` has no `'unsafe-inline'` (`src/headers/headers.config.ts`), so an inline script that isn't explicitly allowed never runs in production.

- **Write client code as a bundled `<script>`** (no `is:inline`, no `define:vars`). Astro serves it from `/_astro`, which `'self'` covers; `vite.build.assetsInlineLimit: 0` stops it from being inlined. It runs once per page, deferred, however many times its component renders, so query the whole document. Pass build-time values through `data-*` attributes, or import them from a TS module.
- **No raw `<script is:inline>` outside `src/lib/inline-scripts.ts`.** That file holds the snippets that must run before first paint (today only GTM's loader). Components render them with `<script is:inline set:html={snippet} />`, and `headers.config.ts` hashes the same strings into `script-src`. After changing one, run `npm run build:headers`.
- **Exempt:** JSON-LD (`JsonLd.astro`; CSP ignores data blocks) and a vendor's external loader (`<script src="https://…" is:inline>`).
- **Third-party hosts reach the CSP by import.** Each provider's config module exports a `<NAME>_CSP` record of hosts per directive (empty while the provider is unconfigured), and `headers.config.ts` merges them in `providerSources`.

### Releases

Pick the version by the semver rule at the top of `CHANGELOG.md` (major = people who copied the starter must change their own code or content). `package.json` `version` is the latest release.

1. In a PR, rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD`, add an empty `## [Unreleased]` above it, update the link references at the bottom, set `package.json` `version`, and run `npm install --package-lock-only`.
2. After it merges, tag and publish (people watching the repo for releases get notified):

   ```bash
   git fetch origin && git tag vX.Y.Z origin/main && git push origin vX.Y.Z
   gh release create vX.Y.Z --title "vX.Y.Z" --notes "<that version's section of CHANGELOG.md>"
   ```

## How the site is put together

### Site config

`src/site.config.ts` holds the domain, name, default description, nav links, standing asks (`asks`, the CTA links), site owner (`organization`), contact email, repo link, copyright, and `platform` (`deploy` target, `imagesCDNHost` and `documentsStore`). Layouts, the home page, RSS, the sitemap and `astro.config.mjs` read it. The brand pages read only `site.name`; their copy is written in the pages.

### Content

Collections are defined in `src/content.config.ts` (Content Layer API, `glob()` loaders; read the Zod schemas there). Entries are rendered with `render(entry)` from `astro:content`, and `entry.id` is the slug.

- **`blog`**: files are `src/content/blog/{order}-{slug}.{md,mdx}`, with no subfolders (the build fails on one). A higher `order` is newer; it drives the list and prev/next links. A post's `author` is a person's id (`reference("people")`). Optional `category` is an id from `src/content/blog-categories.yaml`; `featured: true` pins the post to the blog index's hero.
- **`resources`**: `type: "page"` renders `/resources/{slug}/`; `type: "link"` is only an outbound `url`. A resource with both `form` and `asset` is an email gate: the form backend emails the asset and redirects to `/thank-you/resources/{slug}/`, which also offers a direct download. Host assets outside the repo. This isn't access control: anyone with the URL can download.
- **`legal`**: privacy and terms.
- **`documents`** (`src/content/documents.yaml`): PDFs on an object store (`site.platform.documentsStore`), one record per file with its old paths. Each is served at `/documents/{id}.pdf` and its old paths 301 there, so no page names the store and a storage move breaks no links. Link one with `documentHref(id)` (`src/lib/documents.ts`), or as a resource's `asset.document`. After an edit, run `npm run build:redirects`.
- **`blogCategories`**: a taxonomy, one keyed file (`src/content/blog-categories.yaml`: `label`, `description`). Each category has a paginated archive at `/blog/category/{id}/`. The listing rules (the featured post, page size, paths) live in `src/lib/blog.ts`, shared by the blog pages and the sitemap. Taxonomies are keyed data files referenced by id; structural switches such as a resource's `type` stay Zod enums. Astro only logs a dangling reference, so look it up through a throwing getter (`getCategory`, `getPerson`) to fail the build.
- **`people`**: one file, `src/content/people.yaml`, keyed by id (`name`, `role`, optional `company`, `url`, `bio`, `image` on the image origin, `socials`), referenced by id, so a person is written once. A repeated id is a YAML error: a clean build (CI) fails, but locally Astro may keep the last good data, so watch for `[file-loader]` errors. A `profile` block (description and dates) turns on `/people/{id}/`, with its sitemap entry, OG card and `ProfilePage` JSON-LD; `/people/` lists everyone with one, and is noindex while that's no one. Components take `PersonProps` from `personToProps()` (`src/lib/people.ts`), never a collection entry.
- **`robots`** (any entry): robots directives merged into the page's `<meta name="robots">`. A noindex entry also leaves the sitemap. The path-level equivalent is an `X-Robots-Tag` rule in `headers.config.ts`; the sitemap honors both (`src/lib/robots.ts`, `src/lib/noindex.ts`).

**Content blocks** (`src/components/blocks/`): `Callout`, `Tabs`, `CallToAction` and the rest, usable in any `.mdx` with no import, like `Image` and `Video`. Every content route passes the map in `src/lib/content-components.ts` to `<Content />`; a new content route must too. MDX looks up only capitalized names there, so write `<Callout>`: `<callout>` renders as plain HTML and nothing fails. When to use each: Storybook's Components page. Examples: `src/content/blog/2-content-blocks.mdx`. A new block needs an entry in the map, one in `src/lib/feed-blocks.ts` (what the RSS feed shows of its props) and a story. Block titles take the parent's `level` and stay out of `TableOfContents`, which `PostLayout` places.

**Page registry.** Collections that render a page per entry are listed once in `src/lib/page-collections.ts`. Both the sitemap (`src/pages/sitemap.xml.ts`) and the OG card manifest (`src/og/manifest.ts`) read that list, plus the blog's archive pages (`/blog/page/{n}/` and each category page). A new section therefore means: define the collection (with `title`, `description`, `publishDate`, `contentModifiedDate`, `robots`), add its `[...slug].astro` route, and register it. `check:sitemap` fails if you forget the last step.

**Content browser** (`/-/astro/content/`): every collection's entries, schema, reference health and a relations graph, read at build. It shows the collections in `src/lib/content-browser.ts`; a new collection, or a new `reference()` field, is one entry there, and the build fails until it's added.

**Standalone pages** (`/` and `/blog/`) export a `meta` object from their frontmatter (type: `src/standalone-page.d.ts`). The page's layout props, its OG card and its sitemap `<lastmod>` all read it. `title` and `description` are optional but go together; the build fails if only one is set.

### URLs

```
/                         home (landing page)
/blog/  /blog/{slug}/     blog list, posts
/blog/page/{n}/           blog list, page 2 on
/blog/category/{id}/      category archive (then …/page/{n}/)
/resources/{slug}/        resource pages
/legal/{slug}/            privacy, terms
/people/  /people/{id}/     people with a profile
/thank-you/{slug}/        after a form submit (noindex)
/documents/{id}.pdf       documents, proxied from the store
/rss.xml  /sitemap.xml  /site.webmanifest
/og/{path}.png            OG cards (built)
/-/astro/health/          returns "ok" and the commit hash
/-/astro/brand/           Storybook: brand guide and components (noindex, Cloudflare only)
/-/astro/content/         content browser (noindex)
```

### Page model

A page is a `Hero` followed by `Section`s (`src/components/`); no page or layout writes its own container, spacing or `<h1>`.

- **`Hero`** is the page header and its only `<h1>`. `shape="page"` (default) is a centered card in the reading column, for hubs, posts and standalone pages; `shape="detail"` is left-aligned at the landing width with an `aside` slot (the home page). Props `title` and `text` take HTML; `crumbs` adds the breadcrumb; slots `eyebrow` (above the title) and the default slot (below the text).
- **`Section`** is a full-bleed band that owns its width, background and padding, with no margins. `tone`: light, tinted (white) or dark (indigo, `data-tone="dark"`; write `tone-dark:` utilities for ink on it). `width`: wide, or read for prose; both widths live in `src/lib/page-model.ts`, shared with Hero. `body="raw"` when the page lays out the body itself; otherwise a vertical stack. `band` becomes `data-band`, the analytics `location`. Slots: `header` (centered), default, `footer`.
- A reading page is `<Hero …/>` then `<Section width="read" body="raw"><Prose>…</Prose></Section>`; a landing page is a Hero then wide Sections. The brand guide (in Storybook) and the internal tools (`InternalLayout`) keep their own layout.

### Layouts

- **`BaseLayout`**: every page's shell (nav, footer, fonts, meta, analytics). Its `<main>` is bare. Notable props: `canonical` (`true` = own URL, `false` = none, a string = another URL), `robots`, `article` (`og:type="article"` and the `article:*_time` tags; posts set it, other dated pages stay `website`). A `head` slot (`<Fragment slot="head">`) adds page-specific tags, such as an LCP preload; the other layouts forward it.
- **`PostLayout`**, **`ResourceLayout`**, **`LegalLayout`** wrap it. `PostLayout` adds the `BlogPosting` JSON-LD, author bio, prev/next links and the `post_viewed` event. All three open with `<Breadcrumbs>`, which renders the trail and its `BreadcrumbList`. Every JSON-LD type and the pages that carry it: `src/STRUCTURED-DATA.md`.
- **`InternalLayout`**: a bare, noindex canvas for the internal tools under `/-/astro/` (the content browser).

Every absolute URL (canonical, `og:url`, OG image, JSON-LD) comes from `siteUrls(Astro)` in `src/lib/urls.ts`. `absoluteUrl()` uses the production origin. `currentAbsoluteUrl()` uses the origin of the current deployment, so OG images resolve on dev servers and preview deploys (`src/lib/deploy.ts` detects the host's preview URL).

### Markdown

`astro.config.mjs` uses the unified processor, `unified({...})` from `@astrojs/markdown-remark`, for both `.md` and `.mdx`. The plugins live in `src/markdown/`, one file each with a `*.test.ts` beside it (`npm test`); `index.ts` sets their order. They are:

- `remark-definition-list` for `<dl>` lists;
- `remarkImgTags`: a raw `<img>` is treated like `![]()`, so origin images are optimized (`/images`);
- `rehypeDefinitionListIds`: an `id` on every `<dt>`, for anchor links;
- `rehypeTables`: a `: Caption` line right after a pipe table becomes its `<caption>`, and every table sits in a focusable scroll box (`[data-table-scroll]`, styled in `global.css`), so a wide one scrolls instead of widening the page;
- `rehypeExternalLinks`: `target="_blank"` and `data-external` on outbound links, `data-resource` on `/resources/` links, `data-anchor` on `#` links (the prose styles key off these);
- `rehypeCodeBlockCopy`: a Copy button on every code block, wired up in `Prose.astro`.

Code is highlighted by Shiki (`catppuccin-mocha`, chosen for WCAG AA contrast).

### Styling

Colors come from `src/design-tokens.mjs`: Tailwind's palettes under a `zmoki-` prefix plus custom scales, used as `zmoki-*` utility classes (no inline hex). The look is an ivory canvas, warm greys and one indigo accent:

| Use                     | Classes                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| Links, buttons, CTAs    | `zmoki-indigo-600` (hover `-700`, focus ring `-500`)                                      |
| Text and headings       | `zmoki-stone-900`; secondary text `zmoki-stone-500` or `-600`                             |
| Page background         | `zmoki-cream-100`                                                                         |
| Cards and panels        | `bg-white border border-zmoki-stone-200 rounded-2xl shadow-sm`                            |
| Soft accent fill, pills | `bg-zmoki-indigo-50 border-zmoki-indigo-100`; `bg-zmoki-indigo-100 text-zmoki-indigo-700` |
| Text on accent fills    | `text-white`                                                                              |

Every text and background pair must pass WCAG AA. Font families are also in `design-tokens.mjs`, self-hosted through the Astro Fonts API. Styles enter through `src/styles/global.css`. **For any color, font or brand-page change, use `/brand`.**

### Swappable providers

Analytics, forms and captcha follow the same pattern: a dispatcher component, one component per provider, and committed config (not env vars) in a `*-config.ts` module where the CSP needs the provider's hosts.

- **Analytics** (`Analytics.astro`, `analytics/`): several providers at once. Call sites only use `window.track?.(event, props)` and `window.identify?.(id, props)`; each provider chains onto those, so a call reaches every provider. Built in: PostHog and Google Tag Manager. Off unless `PUBLIC_ANALYTICS_ENABLED=true`; while off, a console provider logs every call instead. Every event the site fires: `src/ANALYTICS.md`. Adding an event or a provider: `/analytics`.
- **Forms** (`Form.astro`, `forms/`): one provider, the first in `Form.astro`'s list. Built in: Brevo (`BREVO_ACCOUNT_ID` in `forms/brevo.astro`). The form backend does most of the work, so swapping the frontend alone isn't enough; what it does and every form: `src/FORMS.md`.
- **Captcha** (`Captcha.astro`, `captcha/`): one provider, since two widgets would send competing tokens. Built in: Cloudflare Turnstile. Off unless `PUBLIC_CAPTCHA_ENABLED=true`. It must match the captcha configured on the form backend; the widget's extra `g-recaptcha` class is what Brevo looks for.

`PUBLIC_ANALYTICS_ENABLED` and `PUBLIC_CAPTCHA_ENABLED` are the only env vars (declared in `src/env.d.ts`, which also types the `window` globals). Both turn on only for the literal string `"true"`; where they're set now: `src/INFRASTRUCTURE.md`.

### Hosting

The build is a static `dist/` for Cloudflare Pages (the reference host), Netlify, Vercel or AWS Amplify Hosting (classic, not Gen 3), chosen by `site.platform.deploy`. Only redirects and headers are host-specific, and both compile from neutral sources:

- **Redirects**: CSVs in `src/redirects/`, plus the documents. See `/redirects`. Cloudflare's `_redirects` can't proxy another host, so there `functions/documents/[file].ts`, a Pages Function, serves the documents; the other hosts use a 200 rewrite.
- **Headers**: rules in `src/headers/headers.config.ts` (see `src/headers/README.md`): `noindex` on `/-/astro/*` and `/thank-you/*`, and the security set (CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, …) on every path. If your CDN also sets security headers, remove them there to avoid duplicates.

Pushing to `main` deploys, through the host's GitHub integration; PRs get preview deploys. The deployed setup and a launch checklist: `src/INFRASTRUCTURE.md`. A preview build (a PR or non-production branch, detected by `isPreviewBuild` in `src/lib/deploy.ts`) adds `noindex` to every page's robots meta, since not every host can set `X-Robots-Tag` per deployment. It's only a hint to crawlers: to keep previews private, put access control on them. Cloudflare and Netlify build with the Node from `.node-version`; Amplify needs it set in its build settings.

### Images

Content images are optimized at build (`astro:assets`), from files in `src/images/` or from a remote origin (`site.platform.imagesCDNHost`). Use `src/components/Image.astro`, which also emits the image's license JSON-LD, or Markdown `![]()`. A post's optional `cover` is its hero, its `BlogPosting.image` and its image-sitemap entry. The origin is never published: image URLs go through `src/lib/images.ts`, and `check:origin` enforces it. Details: `/images`.

**Videos**: `src/components/Video.astro` embeds YouTube or Vimeo. The thumbnail is optimized at build and the player loads on click, so a page loads nothing from the video host until then. It emits `VideoObject` JSON-LD. Hosts: `src/lib/video.ts`, which feeds the CSP's `frame-src`, the Permissions-Policy and the image config.

### OG images

Each page gets two PNG cards rendered at build time, 1200×630 at `/og/<key>.png` and 1200×1200 at `/og/square/<key>.png` (`src/og/`, endpoint `src/pages/og/[...path].png.ts`). The manifest (`src/og/manifest.ts`) lists every card from the page registry and the standalone pages; colors come from the design tokens. The cards use their own font files in `src/og/fonts/`, so a font swap must update those too. Details: `/og-images`.

### Brand mark and favicons

`public/brand-mark.svg` is the one source for the favicons, the nav logo and the mark on OG cards. Keep it a square, full-bleed SVG. After replacing it, run `npm run favicons` and commit the generated icons. The web manifest (`src/pages/site.webmanifest.ts`) reads the name from the site config and its colors from the OG theme.

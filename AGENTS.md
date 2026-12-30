# AGENTS.md

The map of this repo for AI coding agents and humans: what exists, where it lives, and the rules that apply everywhere. Task details live in the skills, schemas and props in the code.

## Project

An Astro starter for personal and project websites: posts, resources and legal pages, with technical SEO, swappable vendors and a brand guide built in. Everything site-specific lives in **`src/site.config.ts`**; the rest is the reusable shell. Turning the starter into a new site: **`/setup`**, with the settings in **`SETUP.md`**.

Stack: Astro 7 (static output), TypeScript, Tailwind CSS 4, MDX, Satori + resvg for OG images, Lighthouse CI. Node is pinned in `.node-version`.

## Skills

Task playbooks in `.claude/skills/<name>/SKILL.md`: plain Markdown for any tool (Claude Code loads them as `/name`). **Before one of these tasks, read its skill and follow it.**

| Skill              | Use it to                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `/setup`           | set up a new site from the starter, or remove a feature it doesn't need                       |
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

## Commands

```
npm run dev              # dev server
npm run dev:storybook    # Storybook (src/storybook/), on port 6006
npm run build            # production build; also compiles redirects + headers, emits OG cards and publishes Storybook
npm run preview          # serve dist/
npm run check            # type check (astro check; plain tsc can't read .astro)
npm run lint             # ESLint
npm test                 # unit tests (node:test)
npm run format           # Prettier — run before every commit
npm run favicons         # rasterize public/brand-mark.svg into the favicon set
npm run build:redirects  # compile src/redirects/*.csv into the host's redirect file
npm run build:headers    # compile src/headers/headers.config.ts into the host's header file
npm run check:redirects  # CI: fail if the committed redirect file is stale
npm run check:headers    # CI: fail if the committed header file is stale
npm run check:sd         # after build: validate every JSON-LD block in dist/
npm run check:links      # after build: no broken internal links, no hard-coded own origin
npm run check:sitemap    # after build: every indexable page is in sitemap.xml, and only those
npm run check:origin     # after build: no built file names the image origin or the documents store
npm run lhci:mobile      # Lighthouse CI (also lhci:desktop)
npm run timeline:blog    # write blog-timeline.csv
```

From an agent or other non-interactive shell, Astro starts `dev` and `preview` in the background: read the URL it prints, and stop the server with `npx astro dev stop` or `npx astro preview stop`. Never free a port by killing whatever listens on it. A stable port per worktree: `/run`.

## CI

- **`ci.yml`** (every push and PR to `main`): format check, type check, lint, unit tests, redirect and header drift checks, build, then `check:sd`, `check:links`, `check:sitemap` and `check:origin`. Analytics and captcha are on only for pushes to `main`, to match production. It needs no secrets.
- **`lighthouse.yml`**: Lighthouse CI on every push and PR, always with analytics and captcha off.
- **`changelog.yml`**: a PR must change `CHANGELOG.md` unless it has the `no-changelog` label.

## Rules

- **Write short**, in docs, skills, comments, the changelog and PR descriptions. Say each fact once, in the file that owns it, and link to it elsewhere. No filler, history or restating. Comments say why, not what the code does.
- **Format before committing** (`npm run format`). The Tailwind plugin owns class order; don't reorder classes by hand. Prefix intentionally unused variables with `_`.
- **Content dates.** `publishDate` is the day a page first went public. A substantive edit (what the page says or shows) sets `contentModifiedDate` to today; a typo, link or formatting fix doesn't. It's the sitemap's `<lastmod>`, which Google trusts only while it stays accurate.
- **Generated files** (`public/_headers`, `public/_redirects`, `vercel.json`, `redirects.json`, `customHttp.yml`, `functions/documents/_documents.json`) are committed but never edited by hand: change the source, rebuild, commit both. CI fails if they're stale.
- **Changelog.** Every PR that changes the starter adds a line or two under `## [Unreleased]` in `CHANGELOG.md`: what changed and why, plus the PR link, under a Keep a Changelog heading (`Added`, `Changed`, `Fixed`, `Removed`, `Security`). No adoption steps. If people who copied the starter must change their own code or content, add one **Breaking:** sentence saying what. Label a PR `no-changelog` only when there's nothing worth telling them.

### Scripts and the CSP

`script-src` has no `'unsafe-inline'` (`src/headers/headers.config.ts`), so an inline script that isn't explicitly allowed never runs in production.

- **Write client code as a bundled `<script>`** (no `is:inline`, no `define:vars`), which Astro serves from `/_astro`. It runs once per page, deferred, however many times its component renders, so query the whole document. Pass build-time values through `data-*` attributes, or import them from a TS module.
- **No raw `<script is:inline>` outside `src/lib/inline-scripts.ts`.** It holds the snippets that must run early (today only GTM's loader). Components render them with `<script is:inline set:html={snippet} />`, and `headers.config.ts` hashes the same strings into `script-src`. After changing one, run `npm run build:headers`.
- **Exempt:** JSON-LD (`JsonLd.astro`; CSP ignores data blocks) and a vendor's external loader (`<script src="https://…" is:inline>`).
- **Third-party hosts reach the CSP by import.** Each provider's config module exports a `<NAME>_CSP` record of hosts per directive (empty while the provider is unconfigured), and `headers.config.ts` merges them in `providerSources`.

### Releases

Pick the version by the semver rule at the top of `CHANGELOG.md` (major = people who copied the starter must change their own code or content). `package.json` `version` is the latest release.

1. In a PR, rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD`, add an empty `## [Unreleased]` above it, gather the **Breaking:** sentences into a `### Breaking changes` list at the top, drop fixes to things that were never released, update the link references at the bottom, set `package.json` `version`, and run `npm install --package-lock-only`.
2. After it merges, tag and publish (people watching the repo for releases get notified):

   ```bash
   git fetch origin && git tag vX.Y.Z origin/main && git push origin vX.Y.Z
   gh release create vX.Y.Z --title "vX.Y.Z" --notes "<that version's section of CHANGELOG.md>"
   ```

## How the site is put together

### Site config

`src/site.config.ts` holds the domain, name, nav, standing asks (the CTA links), owner, contact, copyright and `platform` (host, image origin, documents store). Each field is documented there.

### Content

Collections are defined in `src/content.config.ts`. Entries are rendered with `render(entry)` from `astro:content`, and `entry.id` is the slug.

- **`blog`**: `src/content/blog/{order}-{slug}.{md,mdx}`, with no subfolders. A higher `order` is newer. `author` is a person's id, `category` a category's; `featured: true` pins the post to the blog index's hero.
- **`resources`**: `type: "page"` renders `/resources/{slug}/`; `type: "link"` is only an outbound `url`. With both `form` and `asset` it's an email gate: the form backend emails the asset and redirects to `/thank-you/resources/{slug}/`, which also links it. This isn't access control.
- **`legal`**: privacy and terms.
- **`documents`** (`src/content/documents.yaml`): PDFs on an object store, served at `/documents/{id}.pdf`, where their old paths 301. Link one with `documentHref(id)` (`src/lib/documents.ts`) or as a resource's `asset.document`, never by its store URL. After an edit, run `npm run build:redirects`.
- **`blogCategories`** (`src/content/blog-categories.yaml`): each has a paginated archive at `/blog/category/{id}/`. The blog's listing rules live in `src/lib/blog.ts`.
- **`people`** (`src/content/people.yaml`): a `profile` block turns on `/people/{id}/`. `/people/` lists everyone with one, and is noindex while that's no one. Components take `PersonProps` from `personToProps()` (`src/lib/people.ts`).

**References.** Taxonomies and people are data files keyed by id; structural switches such as a resource's `type` stay Zod enums. Astro only logs a dangling reference, so look it up through a throwing getter (`getCategory`, `getPerson`). A repeated id is a YAML error that fails a clean build, but locally Astro may keep the last good data: watch for `[file-loader]` errors.

**Robots.** An entry's `robots` directives go into its `<meta name="robots">`. The path-level equivalent is an `X-Robots-Tag` rule in `headers.config.ts`. The sitemap honors both.

**Components in content.** Any `.mdx` can use `Callout`, `Image` and `Video` with no import: `src/lib/content-components.ts` maps them, and yours go there too. MDX looks up only capitalized names, so `<callout>` renders as plain HTML and nothing fails. The RSS feed keeps the text of components, not their props; `src/lib/feed-callouts.ts` saves a callout's title.

**Page registry.** `src/lib/page-collections.ts` lists the collections that render pages, for the sitemap and the OG cards. To add a section: define the collection (with `title`, `description`, `publishDate`, `contentModifiedDate`, `robots`), add its `[...slug].astro` route, and register it. `check:sitemap` fails if you forget the last step.

**Standalone pages** (home, blog index, people index) export a `meta` object (`src/standalone-page.d.ts`) that feeds their layout props, OG card and sitemap `<lastmod>`. Add a new one to `src/lib/standalone-pages.ts`.

### URLs

```
/                         home (landing page)
/blog/  /blog/{slug}/     blog list, posts
/blog/page/{n}/           blog list, page 2 on
/blog/category/{id}/      category archive (then …/page/{n}/)
/resources/{slug}/        resource pages
/legal/{slug}/            privacy, terms
/people/  /people/{id}/   people with a profile
/thank-you/{slug}/        after a form submit (noindex)
/documents/{id}.pdf       documents, proxied from the store
/rss.xml  /sitemap.xml  /site.webmanifest
/og/{path}.png            OG cards; the square ones in /og/square/
/-/astro/health/          returns "ok" and the commit hash
/-/astro/brand/           Storybook: brand guide and components (noindex, Cloudflare only)
```

### Page model

A page is a `Hero` followed by `Section`s (`src/components/`); no page or layout writes its own container, spacing or `<h1>`. The props are documented in each component.

- **`Hero`**: the page header and its only `<h1>`. `shape="page"` (default) is a centered card in the reading column; `shape="detail"` is left-aligned at the landing width with an `aside` slot (the home page). `title` and `text` take HTML. Slots: `eyebrow` above the title, the default slot below the text.
- **`Section`**: a full-bleed band that owns its width, background and padding. On `tone="dark"`, write `tone-dark:` utilities for the ink. `band` becomes `data-band`, the analytics `location`. Slots: `header`, default, `footer`.
- A reading page is `<Hero …/>` then `<Section width="read" body="raw"><Prose>…</Prose></Section>`; a landing page is a Hero then wide Sections. Both widths live in `src/lib/page-model.ts`.

### Layouts

`BaseLayout` is every page's shell; `PostLayout`, `ResourceLayout` and `LegalLayout` wrap it and add breadcrumbs. Its `head` slot (`<Fragment slot="head">`) takes page-specific tags, such as an LCP preload; the other layouts forward it.

Every absolute URL comes from `siteUrls(Astro)` (`src/lib/urls.ts`): `absoluteUrl()` on the production origin, `currentAbsoluteUrl()` on the current deployment's, for OG images.

### Markdown

`.md` and `.mdx` share one pipeline, `src/markdown/index.ts`: `remark-definition-list` for `<dl>` lists, plus one file per plugin with its test:

- `remarkImgTags`: a raw `<img>` is treated like `![]()`, so origin images are optimized;
- `rehypeDefinitionListIds`: an `id` on every `<dt>`, for anchor links;
- `rehypeTables`: a `: Caption` line right after a table becomes its `<caption>`, and every table sits in a focusable scroll box;
- `rehypeExternalLinks`: `target="_blank"` on outbound links, and the `data-*` attributes prose styles key on;
- `rehypeCodeBlockCopy`: a Copy button on every code block, wired up in `Prose.astro`.

Shiki highlights code with `catppuccin-mocha`, chosen for WCAG AA contrast.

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

Every text and background pair must pass WCAG AA. Font families are also in `design-tokens.mjs`, self-hosted through the Astro Fonts API. Styles enter through `src/styles/global.css`.

### Swappable providers

Each has a small dispatcher component and one component per provider. A provider's public ids are blank until set, in its file or by an env var (`src/lib/provider-env.ts`).

- **Analytics** (`Analytics.astro`, `analytics/`): several providers at once, all reached through `window.track?.(event, props)` and `window.identify?.(id, props)`. Built in: PostHog and Google Tag Manager. While off, a console provider logs every call instead.
- **Forms** (`Form.astro`, `forms/`): one provider, imported in `Form.astro`. Built in: Brevo. The form backend does most of the work, so swapping the frontend alone isn't enough (`src/FORMS.md`).
- **Captcha** (`Captcha.astro`, `captcha/`): one provider, since two widgets would send competing tokens. Built in: Cloudflare Turnstile. It must match the captcha configured on the form backend.

`PUBLIC_ANALYTICS_ENABLED` and `PUBLIC_CAPTCHA_ENABLED` turn on only for the literal string `"true"`. `src/env.d.ts` declares every env var and the `window` globals.

### Hosting

The build is a static `dist/` for Cloudflare Pages (the reference host), Netlify, Vercel or AWS Amplify Hosting (classic, not Gen 3), chosen by `site.platform.deploy`. Only redirects (`src/redirects/`) and headers (`src/headers/`) are host-specific, and both compile from neutral sources. Cloudflare alone also runs a Pages Function, `functions/documents/[file].ts`, because its `_redirects` can't proxy the documents store.

Pushing to `main` deploys, through the host's GitHub integration; PRs get preview deploys. A preview build (`isPreviewBuild` in `src/lib/deploy.ts`) adds `noindex` to every page. That's only a hint to crawlers: to keep previews private, put access control on them.

### Images and videos

Images are optimized at build, from `src/images/` or a remote origin (`site.platform.imagesCDNHost`). Use `<Image>` or Markdown `![]()`. The origin is never published: image URLs go through `src/lib/images.ts`, and `check:origin` enforces it. Details: `/images`.

`<Video>` embeds YouTube or Vimeo; the page loads nothing from the host until a click. The hosts in `src/lib/video.ts` feed the CSP, the Permissions-Policy and the image config.

### OG images

Each page gets two PNG cards at build, landscape and square (`src/og/`). They use the design tokens, but their own font files in `src/og/fonts/`, so a font swap must update those too. Details: `/og-images`.

### Brand mark and favicons

`public/brand-mark.svg` is the one source for the favicons, the nav logo and the mark on OG cards. Keep it a square, full-bleed SVG. After replacing it, run `npm run favicons` and commit the generated icons.

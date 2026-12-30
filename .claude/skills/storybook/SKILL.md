---
description: Add, edit or debug Storybook stories for the site's Astro components and brand guide pages, run Storybook locally, or change how it's published at /-/astro/brand/. Use when the user wants a story for a component, a component preview, the component library, or Storybook fails to build. For the brand guide's content, use /brand.
---

# Storybook

Storybook holds the brand guide (Brand: see `/brand`) and the components, one at a time, with the site's styles and fonts. It runs on `@storybook-astro/framework` (config in `.storybook/`). Everything it shows is in `src/storybook/`: `brand/` and `components/`.

- **Locally:** `npm run dev:storybook` (port 6006). Edits reload.
- **Published:** `npm run build` builds it into `dist/-/astro/brand/` (`scripts/publish-storybook.ts`), noindex, on Cloudflare only. Storybook's pages need inline scripts and to frame their own story iframe. Only Cloudflare can swap the site's CSP and `X-Frame-Options` for one path, so `headers.config.ts` adds that rule from `src/lib/storybook.ts`. On other hosts the build skips it.

## Writing a story

A component's story is `src/storybook/components/<Name>.stories.ts`. Copy an existing one.

- **Props** are `args`. Slots go in `args.slots`, as HTML strings: `{ slots: { default: "Text", eyebrow: "…" } }`.
- **Components in a slot** (an `Accordion`'s items) are `{ component, props, slots }` objects; see `Accordion.stories.ts`. They have no story of their own: list them in the parent's `parts` in `component-guide.ts`.
- **Content blocks** get `decorators: [Prose]`, so they look as they do in a post.
- **Props table:** Storybook reads each prop's JSDoc in the component's `Props`. Document a prop there, not in the story.
- **Fixtures:** sample data shared by stories lives in `src/storybook/components/fixtures/`. Posts are cast to `Post` with only the fields the cards read. Collections still resolve, so a fixture can reference a real category.
- **Images:** import a local file (`fixtures/tree-bark.jpg`). Stories render images unoptimized, so a remote image would publish its URL, and the image origin must never appear in `dist/` (`check:origin`).
- **JSON-LD:** pass `schema: false` where a component emits it.
- **Backgrounds:** the page's cream by default; `globals: { backgrounds: { value: "dark" } }` for light-on-dark components.

**A new component** also goes in `src/storybook/components/component-guide.ts`, the list on Components → Overview; `npm test` fails until it does.

No stories for components with nothing to see: `Analytics`, `Captcha`, `JsonLd`, `MarkdownImage` (it renders `Image`) and the provider components in subfolders.

## Known quirks

- **Controls don't re-render Astro stories** in the published build: each story is pre-rendered at build. Add a story per state instead.
- **MDX breaks `storybook build`** without `patches/@storybook-astro+framework+2.0.0.patch` (applied by `postinstall`): the framework drops Astro's non-enumerable integration hooks. The patch also passes `image` from `astro.config` to `dev:storybook`, for Video's thumbnails. The framework is pinned to that version; updating it: `/update-deps`.
- **Fonts:** the preview loads them from the font provider; the publish step downloads the files so the published Storybook self-hosts them.
- **`dev:storybook` reads content once, at start** (`scripts/prepare-storybook.ts`): restart it after editing `src/content/`. It also renders without `site` from `astro.config`, so `siteUrls()` falls back to `site.domain`.
- **Brand pages link with `target="_top"`**, since a story renders in an iframe; `.storybook/manager.ts` hides the addon panel on them.
- `[ERROR] Failed to create the dev server app` near the end of a build is noise if the build exits 0.

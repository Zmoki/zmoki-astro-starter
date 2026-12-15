---
description: Add, edit or debug Storybook stories for the site's Astro components, run Storybook locally, or change how it's published at /-/astro/components/. Use when the user wants a story for a component, a component preview, the component library, or Storybook fails to build.
---

# Storybook

Storybook shows the components in `src/components/` one at a time, with the site's styles and fonts. It runs on `@storybook-astro/framework` (config in `.storybook/`).

- **Locally:** `npm run dev:storybook` (port 6006). Edits reload.
- **Published:** `npm run build` builds it into `dist/-/astro/components/` (`scripts/publish-storybook.ts`), noindex, on Cloudflare only. Storybook's pages need inline scripts and to frame their own story iframe. Only Cloudflare can swap the site's CSP and `X-Frame-Options` for one path, so `headers.config.ts` adds that rule from `src/lib/storybook.ts`. On other hosts the build skips it.

## Writing a story

A story sits next to its component: `src/components/Button.stories.ts` beside `Button.astro`. Copy an existing one.

- **Props** are `args`. Slots go in `args.slots`, as HTML strings: `{ slots: { default: "Text", eyebrow: "…" } }`.
- **Props table:** Storybook reads each prop's JSDoc in the component's `Props`. Document a prop there, not in the story.
- **Fixtures:** sample data shared by stories lives in `src/components/fixtures/`. Posts are cast to `Post` with only the fields the cards read. Collections still resolve, so a fixture can reference a real category.
- **Images:** import a local file (`fixtures/tree-bark.jpg`). Stories render images unoptimized, so a remote image would publish its URL, and the image origin must never appear in `dist/` (`check:origin`).
- **JSON-LD:** pass `schema: false` where a component emits it.
- **Backgrounds:** the page's cream by default; `globals: { backgrounds: { value: "dark" } }` for light-on-dark components.

No stories for components with nothing to see: `Analytics`, `Captcha`, `JsonLd`, `MarkdownImage` (it renders `Image`) and the provider components in subfolders.

## Known quirks

- **Controls don't re-render Astro stories** in the published build: each story is pre-rendered at build. Add a story per state instead.
- **MDX breaks `storybook build`** without `patches/@storybook-astro+framework+2.0.0.patch` (applied by `postinstall`): the framework drops Astro's non-enumerable integration hooks. When updating the framework, check whether the fix landed upstream and delete the patch.
- **Fonts:** the preview loads them from the font provider; the publish step downloads the files so the published Storybook self-hosts them.
- `[ERROR] Failed to create the dev server app` near the end of a build is noise if the build exits 0.

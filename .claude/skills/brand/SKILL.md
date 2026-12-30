---
description: Work on the site's brand guidelines. The living guideline is the Brand section of Storybook, published at /-/astro/brand/ (color, typography, forms, components, voice & tone) — this skill orients you there and helps you improve or adapt it, keeping the implementation in sync. Use when the user wants to evolve the brand: recolor/re-skin, define a custom brand color, swap fonts, rewrite voice/tone or house style, adapt components/forms, add a new guide/section, or edit any brand page.
---

# Brand

The brand guideline is the Brand section of Storybook: pages in `src/storybook/brand/`, plus Components → Overview, each rendered as a story. Open it with `npm run dev:storybook`; it's published, noindex, at `/-/astro/brand/` on Cloudflare (`/storybook`). It's the source of truth for how the site looks and sounds. Change a guideline page and the code it describes in the same pass, so they never drift. If they disagree, that's the bug to fix.

The pages read the site name from `site.name` (`src/site.config.ts`); the rest of the copy is written in the pages themselves.

## Guideline pages

| Storybook page        | File                                      | Covers                                   |
| --------------------- | ----------------------------------------- | ---------------------------------------- |
| Brand → Overview      | `src/storybook/brand/Overview.astro`      | Home: section cards and summaries        |
| Brand → Color         | `src/storybook/brand/Color.astro`         | Palette, swatches, usage, cards          |
| Brand → Typography    | `src/storybook/brand/Typography.astro`    | Typefaces, roles, prose specimen         |
| Brand → Forms         | `src/storybook/brand/Forms.astro`         | Inputs, labels, action button, states    |
| Components → Overview | `src/storybook/components/Overview.astro` | Which component to use, linked to each   |
| Brand → Voice         | `src/storybook/brand/Voice.astro`         | Voice pillars, house style, rewrites     |
| Brand → OG images     | `src/storybook/brand/OgImages.astro`      | OG / social cards: templates and anatomy |

Each page has a `<Name>.stories.ts` beside it. Link between pages with `brandStoryHref()` (`src/lib/storybook.ts`) and `target="_top"`, since a story renders in an iframe.

## Where each guideline is implemented

| Guideline        | Implemented in                                                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Color            | `src/design-tokens.mjs` (the `zmoki-*` scales) → Tailwind utilities                                                                                               |
| Typography       | `src/design-tokens.mjs` (`fonts`: names + CSS variables), `astro.config.mjs` (`fonts`: provider + axes), `tailwind.config.mjs` (`fontFamily`, `headingFontStack`) |
| Voice & tone     | `Voice.astro` itself; nothing else                                                                                                                                |
| Components/forms | The real components in `src/components/` and `src/layouts/`                                                                                                       |

## Workflow

1. **Orient.** `npm run dev:storybook` and open the guideline page you're changing. Its `.astro` frontmatter usually holds the data you'll edit.
2. **Agree the direction with the user** when it's open (which color, which font, what voice).
3. **Change the guideline and its implementation together**, following the task reference:
   - Recolor, re-skin, custom brand color → `references/colors.md`
   - Swap fonts → `references/typography.md`
   - Rewrite voice, tone, house style → `references/voice.md`
   - Adapt components or forms → `references/components.md`
   - Add a new guide (iconography, imagery, motion, …) → `references/adding-a-guide.md`
4. **Update the docs** if conventions changed: `AGENTS.md` → Styling and `SETUP.md` → Brand.
5. **Verify** (below).

OG cards read the brand tokens, so color and font changes reach them automatically. For card-specific tuning, use `/og-images`.

## Rules

- **No inline hex in templates.** Use `zmoki-*` utilities. Raw hex lives only in `src/design-tokens.mjs` (and `src/og/theme.ts` reads from it).
- **WCAG AA.** Every text/background pair needs at least 4.5:1 (normal text) or 3:1 (large text, borders, focus rings, UI). Fix the shade; don't ship a failing pair. Details in `references/colors.md`.
- **No role tokens** (`zmoki-primary`, `-accent`, …). The system is built on palette groups.
- **Font names live once, in `src/design-tokens.mjs`.** The layouts' `<Font>` tags and Tailwind read the CSS variables from there; don't hard-code a family in a layout.

## Verify

```bash
npm run format   # Tailwind class order is plugin-enforced
npm run check
npm run build
```

Then open the guideline page you changed in `npm run dev:storybook` and compare it with a couple of real pages via `/run` (`/`, a blog post). Each task reference adds its own checks.

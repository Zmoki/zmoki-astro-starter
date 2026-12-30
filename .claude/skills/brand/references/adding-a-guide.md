# Brand — add a new guide

Add a guide when the brand gains a concern the existing pages don't cover, e.g. iconography, imagery, motion, spacing & layout, data viz, accessibility, logo usage.

A guide is an Astro component in `src/storybook/brand/` with a story, shown in Storybook under Brand and linked from the Overview.

## Steps

1. **Create `src/storybook/brand/<Name>.astro`.** Copy `Voice.astro` for a mostly-prose guide or `Color.astro` for example-and-recipe blocks. Follow the house pattern:
   - Wrap it in `<GuidePage>`.
   - Header: an `<h1>` and a one-line intro.
   - Editable content as frontmatter data (arrays/objects), mapped in the markup.
   - `zmoki-*` utilities only, the soft card recipe (`border border-zmoki-stone-200` + `shadow-sm` + rounded), and WCAG AA for new pairs (`references/colors.md`).
   - Links to other pages need `target="_top"`; a story renders in an iframe.

2. **Add `src/storybook/brand/<Name>.stories.ts`.** Copy `Voice.stories.ts`: title `Brand/<Name>`, one story exported as `<Name>`, so the sidebar shows a single page.

3. **Register it:**
   - its id (the title, kebab-cased) in `BrandPageId` in `src/lib/storybook.ts`;
   - its place in `storySorts` in `.storybook/main.ts`;
   - a card in the `sections` array of `src/storybook/brand/Overview.astro`, with `href: brandStoryHref("<id>")`. `href: null` renders a dashed "Coming soon" card, for stubbing a guide.

4. **If the guide documents code**, note where it lives and keep them in sync, like the other guides.

5. **Update the lists of brand pages**: the guideline table in `SKILL.md` (plus a reference file here if the guide needs a workflow), the `brandPages` cards on the home page (`src/pages/index.astro`), and `SETUP.md` → Brand if it lists them.

## Verify

```bash
npm run check
npm run build
```

Then `npm run dev:storybook`, open Brand → Overview, and follow the new card to the page. It should look and sound like the rest of the guide.

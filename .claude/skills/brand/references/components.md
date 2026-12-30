# Brand — components & forms

Adapt the components in `src/components/` and the form fields. See each component in its own story in `src/storybook/components/` (`npm run dev:storybook`, `/storybook`).

- **Components → Overview** (`src/storybook/components/Overview.astro`) says which component to use. Its list is `src/storybook/components/component-guide.ts`; `npm test` fails when a component is missing from it.
- **Brand → Forms** (`src/storybook/brand/Forms.astro`) mirrors production markup: it pins the class strings (`labelClass`, `inputClass`, `inputErrorClass`, `buttonClass`) that `src/components/forms/brevo.astro` renders. Change both together.
- **Brand → Color** shows the card recipe.

## Where the real components live

| Block                         | Real implementation                |
| ----------------------------- | ---------------------------------- |
| Nav, footer, meta chrome      | `src/layouts/BaseLayout.astro`     |
| Hero, cards, CTA band         | `src/pages/index.astro`            |
| Post header, prev/next, links | `src/layouts/PostLayout.astro`     |
| Button (all variants)         | `src/components/Button.astro`      |
| Form inputs, states, submit   | `src/components/forms/brevo.astro` |

`Button.astro` variants: `primary` (indigo fill), `secondary` (white + soft stone border), `inverse` (white, for an indigo band); sizes `md` / `lg`. It renders an `<a>` when given `href`, else a `<button>`.

## Workflow

1. Find the component in Storybook, or the block in the table above.
2. Change it in `src/`; its story follows.
3. Added, removed or repurposed a component: update its story and `component-guide.ts`. Changed a form field: update the pinned class string in `Forms.astro`.
4. Keep `zmoki-*` utilities only, and the card recipe (`border border-zmoki-stone-200` + `shadow-sm` + rounded) unless the change is about that recipe.
5. New text/fill pairs must pass WCAG AA (`references/colors.md`), especially white text on a new fill.

If a recipe appears in several places, change it in the component and document that one recipe. Don't hand-copy variants.

## Verify

Run the verify block from `SKILL.md` and `npm test`, then check in `npm run dev:storybook` and on the site (`/run`):

- the component's stories ↔ a page that uses it;
- Brand → Forms ↔ the resource-gate form on a `/resources/{slug}/` page that has a `form`. They must render identically.

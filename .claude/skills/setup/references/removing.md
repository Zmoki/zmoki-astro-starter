# Removing a feature

Work in this order, so you don't edit files you're about to delete: Storybook, Resources, Forms and captcha, Blog, People, Video. Commit each on its own, except where one leaves the checks failing without the next (Resources with Forms, Blog with People).

For each feature:

1. Delete its files, and make the edits listed. Skip what's already gone.
2. Run `npm run check`, `npm run lint` and `npm test`. They catch leftover imports, unused locals, and components missing from the Storybook guide. Fix what they report.
3. Run `git grep -niwE '<pattern>'` with the entry's **Search** pattern, and remove what no longer applies: docs, skills, comments, config, exports nothing imports. No check covers those.
4. If `package.json` changed, run `npm install`. If headers or redirects changed, run `npm run build:headers` and `npm run build:redirects`.

A component goes together with its story in `src/storybook/components/` and its entry in `component-guide.ts` there.

## Blog

**Search:** `blog|posts?|rss|feeds?|covers?|timeline|BlogPosting`

Delete:

- `src/content/blog/`, `src/content/blog-categories.yaml`, `src/pages/blog/`, `src/pages/rss.xml.ts`, `src/redirects/blog.csv`
- `src/layouts/PostLayout.astro`, `src/lib/blog.ts`, `src/lib/feed-html.ts`, `src/lib/feed-callouts.ts` and its test, `scripts/generate-blog-timeline.ts`
- components `PostCard`, `PostList`, `Pagination`, `TableOfContents`, and `src/storybook/components/fixtures/posts.ts`

Edit:

- `src/content.config.ts`: `blog`, `blogCategories`, `bodyImages`, `postLoader` and the nested-posts check
- `src/lib/page-collections.ts`: the `blog` entry, `getPostsNewestFirst`, and the archive code (`listingRecord`, `archiveRecords`)
- `src/lib/standalone-pages.ts`, `src/lib/crumbs.ts`, `blogPosting` in `src/lib/structured-data.ts`
- `src/layouts/BaseLayout.astro`: the RSS `<link>`
- `src/pages/thank-you/[...slug].astro`: the "While you wait" posts
- `src/pages/people/[...slug].astro`: the list of posts
- `src/site.config.ts` (`nav`), and links to `/blog/` on the home page and in stories
- `lighthouserc.cjs`: the blog URLs. List a few of the pages that stay
- `package.json`: the `timeline:blog` script, `@astrojs/rss`, `markdown-it`, `sanitize-html`, `@types/sanitize-html`

Without a blog, people exist only for their profiles. If there are no profiles either, remove People too.

## People

**Search:** `people|person|profiles?|ProfilePage`

**Keeping the blog:** posts need an author, so keep `src/content/people.yaml` and `src/lib/people.ts`, and remove only the profile pages:

- delete `src/pages/people/`, and `profile` from `people.yaml` and its schema
- edit `src/lib/page-collections.ts`, `src/lib/standalone-pages.ts`, `src/lib/crumbs.ts`, `profilePage` in `src/lib/structured-data.ts`, `getProfiles` and `profilePath` in `src/lib/people.ts`, and the profile links in `PostLayout.astro`. `company`, `image` and `socials` appear only on profiles, so they can go too

**Without the blog:** delete `src/pages/people/`, `src/content/people.yaml`, `src/lib/people.ts` and the `people` collection, and edit the same `src/lib/` files.

## Resources

**Search:** `resources?|gated?|checklist`

Delete `src/content/resources/`, `src/pages/resources/`, `src/layouts/ResourceLayout.astro`, `src/pages/thank-you/`.

Edit `src/content.config.ts`, `src/lib/page-collections.ts` (`resources`, `isResourcePage`), and `nav` and `asks` in `src/site.config.ts`. The `/resources/` link style is in `src/markdown/rehype-external-links.ts` (and its test) and `tailwind.config.mjs`; `assetHref` is in `src/lib/documents.ts`.

The email form exists only to gate a resource, so remove Forms and captcha too. If the site will use the form elsewhere, keep them, and write a new thank-you page for it to redirect to.

## Forms and captcha

**Search:** `forms?|captcha|turnstile|brevo|thank-you`

Delete:

- `src/components/Form.astro`, `src/components/forms/`, `src/components/Captcha.astro`, `src/components/captcha/`, `src/FORMS.md`
- `src/pages/thank-you/`
- `src/storybook/brand/Forms.astro` and its story

Edit:

- `src/headers/headers.config.ts`: `TURNSTILE_CSP`, the `/thank-you/*` rule, and `https://challenges.cloudflare.com` in the Permissions-Policy (`autoplay=(self …)` becomes `autoplay=(self)`)
- `src/env.d.ts`, `.env.example` and `.github/workflows/`: the captcha and Brevo variables
- if resources stay: the form and the `slug` prop in `src/layouts/ResourceLayout.astro`, `assetHref` in `src/lib/documents.ts` (and its test), and `form` and `asset` in the schema and entries. Link the file in the resource's text instead
- if Storybook stays: the Forms card in `src/storybook/brand/Overview.astro`, the Forms link in `src/storybook/components/Overview.astro`, `"forms"` in `src/lib/storybook.ts`, and the story order in `.storybook/main.ts`
- `src/content/legal/privacy.mdx`: the email forms paragraph

## Video

**Search:** `videos?|VideoObject|youtube|vimeo`. If the blog stays, the sample post embeds one.

Delete `src/components/Video.astro`, `src/lib/video.ts` and its test.

Edit `src/lib/content-components.ts`, `videoObject` in `src/lib/structured-data.ts`, the thumbnail hosts in `astro.config.mjs`, `VIDEO_CSP` and every `${players}` in `src/headers/headers.config.ts`, and, if Storybook stays, the video hosts in `src/lib/storybook.ts`.

## Storybook

**Search:** `storybook|stories|story`

Delete `.storybook/`, `src/storybook/`, `src/lib/storybook.ts`, `scripts/prepare-storybook.ts`, `scripts/publish-storybook.ts`, `patches/`, and the `/storybook` skill.

Edit:

- `package.json`: the scripts `predev:storybook`, `dev:storybook`, `postbuild` and `postinstall`; the packages `storybook`, `@storybook-astro/framework`, `@storybook/builder-vite` and `patch-package`
- `src/headers/headers.config.ts`: the Storybook rule
- `scripts/lib/dist-files.ts`: `STORYBOOK_DIR`
- `src/design-tokens.mjs`: `customPaletteNames`
- the `/brand` skill: it edits the guide's pages. Keep the parts on tokens and fonts, without the Storybook steps, and delete `references/voice.md` and `references/adding-a-guide.md`

## Analytics, a provider or documents

No need to remove these: without an id, or with `{}` in `documents.yaml`, they do nothing. To remove a provider anyway, delete its component and config, then its lines in the dispatcher (`Analytics.astro`, `Captcha.astro`), `providerSources` in `src/headers/headers.config.ts`, `src/env.d.ts` and `.env.example`. For Google Tag Manager, also the snippet in `src/lib/inline-scripts.ts`.

`functions/documents/` is used only on Cloudflare, but keep it: `build:redirects` writes a file there.

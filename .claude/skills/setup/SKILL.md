---
description: Turn a fresh copy of this starter into the user's own site. Asks what they need, fills in the config, removes the sections they don't want, and clears out the starter's own content. Use when the user starts a new site from the starter, asks to set it up, or wants to remove a feature (blog, resources, people, forms, video, Storybook).
---

# Setup

`SETUP.md` says where each setting lives. This skill is the order to work in, and how to remove what the site doesn't need ([references/removing.md](./references/removing.md)).

To remove one feature later, skip to step 3, then step 5.

## 1. Ask

Read what the user already told you, then ask the rest in one short message, with your suggestion for each:

1. **Site**: domain, name, one sentence on what it's for, and the main thing a visitor should do (the header button).
2. **Owner**: a person or company, their website if it's another one, contact email, and one profile link for the footer (GitHub by default).
3. **Host**: Cloudflare Pages, Netlify, Vercel or AWS Amplify Hosting.
4. **Sections**: blog, resources (guides, optionally behind an email form), public profiles of people.
5. **Tools**: analytics, email forms with a captcha, or none yet.
6. **Files**: will photos live in the repo or on a bucket or CDN? Any PDFs?
7. **Brand**: colors, fonts and logo now, or later? Keep Storybook for the brand guide and component previews?

If they aren't sure about something, keep it: removing it later is easier than adding it back. A tool without an id stays off, so it can wait too.

Then list what you'll set and what you'll remove, and wait for a yes before deleting anything.

## 2. Configure

Run `npm install`. Start from a clean Git tree, on a branch if the site is already live; if there's no repository yet, run `git init` and commit the untouched copy first. Commit after each step. Follow `SETUP.md` from Site config to Deploy, with these additions. Skip the content of sections you'll remove in step 3.

- **Home page.** `src/pages/index.astro` advertises the starter. Write a new one from the user's answers with `Hero` and `Section`. Keep the `meta` export and the `siteIdentity` JSON-LD, and drop `lists` if there's no blog. Update what `src/ANALYTICS.md` (the bands) and `src/STRUCTURED-DATA.md` say about the page. Then delete `src/icons/`, which only the old page used.
- **Header button and calls to action.** The button in `src/layouts/BaseLayout.astro` uses `site.asks.use_template`. Rename the key in `site.asks`, and update the button and its label. Remove `seo_checklist` with the sample resource.
- **Logo.** If the brand waits, the starter's mark stays as the favicon, the nav logo and the logo search engines see. List it as a placeholder.
- **Image storage.** The default bucket is the starter's. Set the user's own, or `""` for images in the repo. With `""`, post covers and people's photos aren't available, since both must come from the bucket: remove `cover` from posts and `image` from `src/content/people.yaml`, and tell the user.
- **PDF storage.** With no PDFs, set `documentsStore: ""` and make `src/content/documents.yaml` just `{}`.
- **Sample content.** Replace or delete the sample post, blog categories, resource and person (a post's author needs a `role`), and the descriptions in `src/pages/blog/index.astro` and `src/pages/people/index.astro`. The resource's `formId` is the starter's own form.
- **A blog with no posts yet.** Add `src/content/blog/.gitkeep`, or Git drops the folder. In `lighthouserc.cjs`, replace the sample post's URL with a page that exists, and change the link to it in `src/storybook/brand/Voice.astro`. The build warns that the collection is empty until the first post.
- **Legal pages.** Fill in what you know, match the tools the site really uses (videos count too), and tell the user what's left to complete and review.
- **Dates.** Set `publishDate` and `contentModifiedDate` to today on every page that stays, including the `meta` in `src/pages/`.

Never invent facts, testimonials or numbers. Where something is missing, leave a visible `[placeholder]` and list it at the end. Give a post, resource or legal page with one `robots: ["noindex"]` until it's filled in.

## 3. Remove

For each section the user doesn't want, follow its entry in [references/removing.md](./references/removing.md). One commit per feature, so any of them can be reverted; text that mixes several features can wait for a last docs commit.

## 4. Clear out the starter

```bash
git grep -nIE 'zmoki\.xyz|Zmoki/|Zmoki Astro|zmoki-(website|astro)-starter|Zarema' -- ':!CHANGELOG.md' ':!package-lock.json' ':!.claude/skills'
```

Search for `starter` too (`git grep -niw starter`): the stories have sample text about it. Only `LICENSE` and the "Staying up to date" note in `SETUP.md` should name it. Keep `LICENSE`: it covers the starter's code. The `zmoki-` color prefix is only a name, so leave it.

- `README.md`: rewrite it for this site. In `SETUP.md`, drop the steps for what was removed.
- `src/INFRASTRUCTURE.md`: fill in the user's values.
- `package.json`: set `name`, then run `npm install` to update the lockfile. Keep `version`.
- `AGENTS.md`: update Project, and remove Releases and every mention of the changelog, unless the user wants to keep one. Then also delete `.github/workflows/changelog.yml`, which fails any PR that doesn't change `CHANGELOG.md`. Keep `CHANGELOG.md` itself: it shows which starter release this site came from.
- `src/storybook/brand/Voice.astro`, if it stays: its house style is an example. Rewrite it with the user, or list it as a placeholder.

## 5. Verify

```bash
npm install && npm run format && npm run check && npm run lint && npm test && npm run build
```

```bash
npm run check:links && npm run check:sitemap && npm run check:sd && npm run check:origin
```

Commit, then run `npm run check:redirects && npm run check:headers`, which fail on uncommitted generated files. Run `check` and `build` one after the other, not at once. Then start the site as `/run` says, with analytics and captcha off, and check the home page, one page per section and the 404 page: in a browser if you have one, else by reading their HTML. Give the user the URL.

Finish with a short list for the user: what's set, what was removed, the placeholders left (and which pages are noindex because of them), and what only they can do (connect the host, DNS, provider accounts, legal review).

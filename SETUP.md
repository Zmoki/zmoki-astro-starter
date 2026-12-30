# Setup checklist

Everything to do to turn this starter into your own site, top to bottom. A `/name` is a skill with the details, in `.claude/skills/`. Your AI agent can do it with you: ask it to run `/setup`, which also removes the sections you don't need.

> **Staying up to date.** Your copy won't get starter updates by itself. Keep `package.json` `version` as it is: it records the starter release you began from. To hear about new ones, watch [the repo](https://github.com/Zmoki/zmoki-astro-starter) with **Custom → Releases**; the [changelog](https://github.com/Zmoki/zmoki-astro-starter/blob/main/CHANGELOG.md) says what changed.

## 1. Site config

In **`src/site.config.ts`**, set:

- `domain`: your production URL, no trailing slash
- `name`: the site name (logo alt text, page titles, OG cards, RSS)
- `description`: the default meta description
- `nav`: top-nav links (`/#features` anchors or `/blog/` routes)
- `organization.name` and `organization.url`: the site owner in the footer, also credited on content images
- `organization.logo`: the owner's logo for search engines (a square PNG, 112px or more); the default is the brand mark
- `contact.email`: the footer Contact link
- `social.github`: the footer GitHub link
- `asks`: your standing calls to action (the header button uses `use_template`). A click on any link to one is tracked as `cta_clicked`
- `copyright.year`: the first year in the footer copyright
- `copyright.images.license`: the license URL for content images, e.g. your terms page

Also update the `Sitemap:` line in **`public/robots.txt`**.

The home page is written directly in `src/pages/index.astro`.

## 2. Brand

- **Colors and fonts.** The default is an ivory canvas, warm greys, an indigo accent and Noto Sans. To change them, follow `/brand`. Preview in Storybook (`npm run dev:storybook`), under Brand.
- **Brand mark.** Replace **`public/brand-mark.svg`** with your own square, full-bleed SVG (the art fills its own background; transparent corners look broken on phone home screens). It drives the favicons, the nav logo and the OG cards. Then run `npm run favicons` and commit the generated icons.
- **Brand guide.** Edit the pages in `src/storybook/brand/`, especially `Voice.astro`, whose house style is an example.

## 3. Content

- `src/content/blog/`: `1-set-up-your-site.mdx` is the example post. Each post's `author` is a person's id: replace the sample person in `src/content/people.yaml` with yourself.
- `src/content/resources/`: `new-website-seo-checklist.mdx` shows the shape. It's `noindex` as a sample, so drop its `robots` line from your own.
- `src/content/legal/`: `privacy.mdx` and `terms.mdx` are **placeholders, not legal advice**. Fill them in and have them reviewed before launch.

Commit images under `src/images/`, or host them on a bucket or CDN and set `platform.imagesCDNHost` in the site config. Give posts a `cover` photo for Google Discover. See `/images`. PDFs go on a bucket too: set `platform.documentsStore` and list them in `src/content/documents.yaml`.

## 4. Analytics, forms and captcha (optional)

Write your ids in the files below; they start blank, and a provider without one stays off. On Cloudflare and Netlify you can set the variables in `.env.example` on the host instead. On Vercel and Amplify use the files, because those hosts read the committed CSP. Analytics and captcha stay off until your host's production environment sets `PUBLIC_ANALYTICS_ENABLED=true` / `PUBLIC_CAPTCHA_ENABLED=true`. Run `npm run build:headers` after changing any provider config, so the CSP picks up its hosts.

- **PostHog**: `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` in `src/components/analytics/posthog-config.ts`.
- **Google Tag Manager**: `GTM_CONTAINER_ID` in `src/components/analytics/gtm-config.ts`. Custom HTML tags won't run under the strict CSP; use built-in tags or custom templates, and add any extra hosts to `GTM_CSP`.
- **Brevo forms**: `BREVO_ACCOUNT_ID` in `src/components/forms/brevo.astro`, plus a `form` block with a `formId` in a resource's frontmatter.
- **Cloudflare Turnstile**: `TURNSTILE_SITE_KEY` in `src/components/captcha/turnstile-config.ts`. It must be the captcha configured on your Brevo form, which validates the token.

Other providers: `/analytics`, and AGENTS.md → Swappable providers.

## 5. Deploy

1. Set `platform.deploy` in the site config: `"cloudflare"` (default), `"netlify"`, `"vercel"` or `"amplify"`.
2. Run `npm run build:redirects` and `npm run build:headers`, delete the old host's files if the scripts warn about them, and commit.
3. Connect the host to your GitHub repo so pushing to `main` deploys. On AWS Amplify Hosting, also set the Node version from `.node-version` in its build settings; headers apply from `customHttp.yml` on deploy, and redirects need one step (the `/redirects` skill).
4. Add redirects from your old URLs (`/redirects`).
5. Fill in `src/INFRASTRUCTURE.md` and go through its launch checklist.

## 6. Lighthouse reports

`lighthouse.yml` runs Lighthouse CI on every push and PR and fails below 0.90 in any category (`lighthouserc.cjs`). Choose where the full reports go with `upload.target` in `lighthouserc.cjs`:

- **`temporary-public-storage`** (default): public links, deleted after a few days. The PR comment links to them.
- **`filesystem`**: reports only in the run's `lighthouse-reports` artifact (kept 30 days). Private, but you download them to view.
- **`lhci`**: your own [Lighthouse CI server](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/server.md), with score history. You run the server.

The PR comment step in `lighthouse.yml` reads `.lighthouseci/links.json`, which only the first and last options write.

## 7. Verify

```bash
npm run format && npm run check && npm run lint && npm test && npm run build
```

All should pass before you push.

# zmoki-astro-starter

A free website template that your AI assistant sets up for you. It's for personal and project websites, and comes with a blog, resource pages, legal pages, technical SEO and a brand guide. It grew out of [zmoki.xyz](https://zmoki.xyz).

**Live demo: [starter.zmoki.xyz](https://starter.zmoki.xyz/)**

Listed in the [Astro theme catalog](https://astro.build/themes/details/zmoki-astro-starter/).

[![Security Headers](https://img.shields.io/badge/security%20headers-A%2B-brightgreen)](https://securityheaders.com/?q=https%3A%2F%2Fstarter.zmoki.xyz%2F&followRedirects=on)
[![Lighthouse](https://img.shields.io/badge/lighthouse-100%2F100%2F100%2F100%2F100-brightgreen)](https://starter.zmoki.xyz/)

## What is Astro?

[Astro](https://astro.build/) is an open-source framework for websites that are mostly content: blogs, portfolios, documentation, company sites. You write text in Markdown and layouts in components, and Astro builds them into HTML pages, with no JavaScript in the browser unless a page needs it.

A starter is a ready-made Astro project, so you begin with a working site instead of an empty folder. This one builds every page ahead of time. There's no server, database or admin panel: content is files in the repo.

## Start a site

You need [Node.js](https://nodejs.org/) 24 or newer. Paste this into Claude Code, Codex, Cursor or another AI assistant that can run commands on your computer:

```text
Create a website for me from the Zmoki Astro Starter.

1. Ask me what to name the project folder.
2. Run: npm create astro@latest <folder> -- --template Zmoki/zmoki-astro-starter --yes
3. In that folder, read AGENTS.md, then follow .claude/skills/setup/SKILL.md.
4. Ask me what the site needs before you change anything.
```

It asks about your site, shows a plan, and after your yes fills in the config, removes the sections you don't need and runs the checks. Then connect the repo to your host, and every push to `main` deploys.

**By hand:** run the command from the prompt with your own folder name, or click **Use this template** on [GitHub](https://github.com/Zmoki/zmoki-astro-starter) and run `npm install`. Then follow **[SETUP.md](./SETUP.md)**, with `npm run dev` for a preview.

## What's inside

**Content**

- A blog with categories, author profiles, cover photos, a table of contents and an RSS feed.
- Resource pages, with an optional email form in front of a download.
- Privacy and terms placeholders.
- Images, YouTube and Vimeo videos, and callouts in any Markdown page (`.mdx`).

**Technical SEO, checked in CI**

- A sitemap with images. CI fails if it misses an indexable page or lists a noindex one.
- Canonical URLs, robots rules, and schema.org structured data validated after every build.
- Social cards for every page, rendered in the site's own colors.
- Broken internal links fail CI.

**No vendor lock-in**

- **Hosts:** Cloudflare Pages, Netlify, Vercel or AWS Amplify. Redirects and headers are written once and compiled for yours.
- **Analytics:** PostHog and Google Tag Manager are built in. **Forms:** Brevo. **Captcha:** Cloudflare Turnstile. All are off until you add your ids, and another provider is one component. A new form service also needs its own setup.
- **Images** can live in the repo or on any bucket or CDN.

**Brand guide.** Colors, typography, voice and every component, in Storybook. It uses the same design tokens as the site, and is [published with it](https://starter.zmoki.xyz/-/astro/brand/) on Cloudflare.

**Fast and locked down.** Self-hosted fonts, a strict Content Security Policy, and Lighthouse in CI, which fails below 90.

## Working with an AI assistant

[`AGENTS.md`](./AGENTS.md) explains the code to any assistant (`CLAUDE.md` imports it), and `.claude/skills/` holds a playbook for each common task, in plain Markdown. A session looks like this:

```
> Re-skin the site to a green accent
  Claude reads the /brand skill, swaps zmoki-indigo for zmoki-emerald,
  checks WCAG AA contrast on every affected pair, and shows you
  Brand → Color in Storybook to review.

> Redirect /my-old-post to /blog/new-post
  Claude reads the /redirects skill, adds a row to src/redirects/blog.csv,
  rebuilds the host's redirect file, and commits both.

> Add Plausible analytics alongside PostHog
  Claude reads the /analytics skill, adds a provider component and its
  config, registers it, and adds its hosts to the CSP.

> Move the site from Cloudflare to Netlify
  Claude changes platform.deploy in src/site.config.ts and regenerates
  the redirect and header files.
```

## Project structure

```
src/
├── site.config.ts     # everything site-specific (edit this first)
├── design-tokens.mjs  # colors and font families
├── content.config.ts  # content collection schemas
├── content/           # blog/, resources/, legal/, and the people, category and document lists
├── components/        # components, plus analytics/, forms/, captcha/ providers
├── layouts/           # Base, Post, Resource, Legal
├── pages/             # routes
├── storybook/         # the brand guide and component stories
├── lib/               # URLs, page registry, robots, inline scripts
├── markdown/          # Markdown plugins
├── og/                # social card templates and manifest
├── headers/           # response-header rules
├── redirects/         # redirect CSVs
├── images/            # committed content images
└── styles/            # Tailwind entry point
```

## Docs

- **[SETUP.md](./SETUP.md)**: the settings of a new site, step by step
- **[AGENTS.md](./AGENTS.md)**: how the code fits together, commands, CI and conventions
- **[Changelog](https://github.com/Zmoki/zmoki-astro-starter/blob/main/CHANGELOG.md)**: what changed in each release

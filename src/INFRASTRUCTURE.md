# Infrastructure

The site as deployed: host, domains, environment switches, and what to check before launch. Change this file in the same commit as any change to them. How hosting works in general: AGENTS.md → Hosting.

For a new site, replace the values in the tables with yours.

## As deployed

| What               | Value                                                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Host               | Cloudflare Pages, project `zmoki-website-starter` (`site.platform.deploy: "cloudflare"`)                                                 |
| Production         | `https://starter.zmoki.xyz`, deployed on every push to `main`                                                                            |
| Previews           | every PR and branch, at `*.zmoki-website-starter.pages.dev`; `noindex` (`src/lib/deploy.ts`)                                             |
| Node               | from `.node-version`, read by Cloudflare's build                                                                                         |
| Image origin       | `https://images.zmoki.xyz` (an R2 bucket), read at build only (`site.platform.imagesCDNHost`, `/images`)                                 |
| Documents store    | `https://images.zmoki.xyz/starter/documents` (R2), proxied at `/documents/{id}.pdf` by a Pages Function (`site.platform.documentsStore`) |
| Analytics endpoint | PostHog through `https://a.starter.zmoki.xyz` (`PUBLIC_POSTHOG_HOST` below)                                                              |
| Health check       | `/-/astro/health/` returns `ok` and the deployed commit                                                                                  |

## Environment switches

Set them in the host's production environment, never in previews (how they work: AGENTS.md → Swappable providers).

| Variable                   | Turns on                                     | Production now                     |
| -------------------------- | -------------------------------------------- | ---------------------------------- |
| `PUBLIC_ANALYTICS_ENABLED` | the configured analytics providers (PostHog) | not set: the console provider runs |
| `PUBLIC_CAPTCHA_ENABLED`   | Cloudflare Turnstile on forms                | not set                            |

Checked on 2026-12-13 by loading the live pages. CI's build on `main` turns both on, but has no ids, so no provider loads there.

The starter's own ids are set the same way, so a copy never sends data to them: `PUBLIC_POSTHOG_TOKEN`, `PUBLIC_POSTHOG_HOST`, `PUBLIC_TURNSTILE_SITE_KEY` and `PUBLIC_BREVO_ACCOUNT_ID`.

## Launch checklist

- [ ] `src/site.config.ts` filled in (SETUP.md → Site config), and the `Sitemap:` line in `public/robots.txt`
- [ ] The production domain added to the host, with HTTPS
- [ ] `PUBLIC_ANALYTICS_ENABLED` and `PUBLIC_CAPTCHA_ENABLED` set in the host's production environment, if you use them
- [ ] The captcha on the form backend matches `TURNSTILE_SITE_KEY` (`src/components/captcha/turnstile-config.ts`; the forms: `src/FORMS.md`)
- [ ] Legal pages filled in and reviewed
- [ ] The site verified in Google Search Console, and `/sitemap.xml` submitted
- [ ] Security headers checked on the live site (securityheaders.com); none duplicated by the CDN
- [ ] `/-/astro/health/` shows the commit you just deployed

# Response headers

All response headers are defined in [`headers.config.ts`](./headers.config.ts) as host-neutral rules, and `npm run build:headers` compiles them into the file your host reads (`site.platform.deploy`):

| Host                | Generated file              |
| ------------------- | --------------------------- |
| Cloudflare, Netlify | `public/_headers`           |
| Vercel              | `vercel.json` (`headers[]`) |
| AWS Amplify Hosting | `customHttp.yml`            |

The generated file is committed; never edit it by hand. Amplify Hosting reads `customHttp.yml` from the repo root on every deploy, and it overrides headers set in its console; a rule's trailing `/*` becomes `/**` there, since Amplify's `*` matches one path segment, and each pattern also carries the `/*` rule's headers, since the docs don't say whether Amplify applies every matching pattern. Amplify Gen 3, the newer product, can't set headers for a static site. To change a header, edit `headers.config.ts`, run `npm run build:headers`, and commit both. `npm run build` regenerates it too, and CI's `check:headers` fails if the committed copy is stale.

Today's rules: `X-Robots-Tag: noindex` on `/-/astro/*` and `/thank-you/*`, and on every path the security set: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`. On Cloudflare, Storybook (`/-/astro/components/*`) replaces the CSP and `X-Frame-Options` with its own (`src/lib/storybook.ts`).

A rule's `removeHeaders` strips headers the host adds or an earlier rule set, before the rule sets its own; only Cloudflare supports it, and the build warns elsewhere.

The CSP is built from a directive → sources map. Providers add their hosts from their own config modules, and inline snippets are allowed by hash; see AGENTS.md → Scripts and the CSP. Add any other host to the matching directive's array.

If your CDN or DNS layer also sets security headers, remove them there so responses don't carry duplicates.

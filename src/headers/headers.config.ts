// The site's response headers. After an edit, run `npm run build:headers` and commit the
// generated file. See src/headers/README.md.

import { createHash } from "node:crypto";
import { inlineScripts } from "../lib/inline-scripts.ts";
import { POSTHOG_CSP } from "../components/analytics/posthog-config.ts";
import { GTM_CSP } from "../components/analytics/gtm-config.ts";
import { TURNSTILE_CSP } from "../components/captcha/turnstile-config.ts";
import { VIDEO_CSP, VIDEO_PLAYER_ORIGINS } from "../lib/video.ts";
import { STORYBOOK_PATH, storybookCsp, storybookPublished } from "../lib/storybook.ts";

// ── Content-Security-Policy ───────────────────────────────────────────────────
// To add a provider, export a `<NAME>_CSP` record from its config module and add it to
// `providerSources`. See AGENTS.md → Scripts and the CSP.

const inlineScriptHashes = inlineScripts.map(
  (snippet) => `'sha256-${createHash("sha256").update(snippet, "utf8").digest("base64")}'`,
);

const baseDirectives: Record<string, string[]> = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    ...inlineScriptHashes,
    "https://static.cloudflareinsights.com", // Cloudflare Web Analytics (injected by the host)
  ],
  "frame-src": [],
  "style-src": ["'self'", "'unsafe-inline'"],
  // No image origin: its images become same-origin /_astro files. To embed images from
  // another host, add it here.
  "img-src": ["'self'", "data:"],
  "media-src": ["'self'"],
  "font-src": ["'self'"],
  "manifest-src": ["'self'"],
  "connect-src": ["'self'", "https://cloudflareinsights.com"],
  "object-src": ["'none'"],
  "frame-ancestors": ["'none'"],
};

const providerSources: Record<string, string[]>[] = [
  POSTHOG_CSP,
  GTM_CSP,
  TURNSTILE_CSP,
  VIDEO_CSP,
];

const cspDirectives: Record<string, string[]> = Object.fromEntries(
  Object.entries(baseDirectives).map(([directive, sources]) => [
    directive,
    [...new Set([...sources, ...providerSources.flatMap((p) => p[directive] ?? [])])],
  ]),
);
for (const provider of providerSources) {
  for (const directive of Object.keys(provider)) {
    if (!(directive in baseDirectives)) {
      throw new Error(`Provider CSP uses "${directive}", which baseDirectives doesn't declare`);
    }
  }
}

const contentSecurityPolicy =
  Object.entries(cspDirectives)
    .filter(([, sources]) => sources.length > 0)
    .map(([directive, sources]) => `${directive} ${sources.join(" ")}`)
    .join("; ") + ";";

// ── Permissions-Policy ────────────────────────────────────────────────────────
// What the video players need.
const players = VIDEO_PLAYER_ORIGINS.map((origin) => `"${origin}"`).join(" ");

const permissionsPolicy = [
  "accelerometer=()",
  "camera=()",
  "display-capture=()",
  `encrypted-media=(${players})`,
  "geolocation=()",
  "gyroscope=()",
  "keyboard-map=()",
  "magnetometer=()",
  "microphone=()",
  "midi=()",
  "payment=()",
  `picture-in-picture=(self "https://challenges.cloudflare.com" ${players})`,
  "publickey-credentials-get=()",
  "screen-wake-lock=()",
  "sync-xhr=()",
  "usb=()",
  "xr-spatial-tracking=()",
  `autoplay=(self "https://challenges.cloudflare.com" ${players})`,
  'cross-origin-isolated=(self "https://challenges.cloudflare.com")',
  `fullscreen=(self "https://challenges.cloudflare.com" ${players})`,
].join(", ");

export interface HeaderRule {
  /** Path pattern the headers apply to (host glob syntax, e.g. `/*`, `/-/astro/*`). */
  source: string;
  headers: Record<string, string>;
  /** Headers to strip, e.g. one the host adds. Cloudflare only; the build warns elsewhere. */
  removeHeaders?: string[];
}

/** Applied in order. On Cloudflare and Netlify every matching block applies, so keep names
 *  unique per path, or replace one with removeHeaders plus a new value (Cloudflare only). */
export const headerRules: HeaderRule[] = [
  {
    source: "/thank-you/*",
    headers: { "X-Robots-Tag": "noindex" },
  },
  {
    source: "/-/astro/*",
    headers: { "X-Robots-Tag": "noindex" },
  },
  {
    source: "/*",
    headers: {
      // If your CDN also sets any of these, drop them there to avoid duplicates.
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY", // legacy; CSP frame-ancestors 'none' is the modern equivalent
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      "Content-Security-Policy": contentSecurityPolicy,
      "Permissions-Policy": permissionsPolicy,
    },
  },
  // After `/*`: Cloudflare only detaches headers set by earlier rules.
  ...(storybookPublished
    ? [
        {
          source: `${STORYBOOK_PATH}*`,
          removeHeaders: ["Content-Security-Policy", "X-Frame-Options"],
          headers: {
            "Content-Security-Policy": storybookCsp,
            "X-Frame-Options": "SAMEORIGIN",
          },
        },
      ]
    : []),
];

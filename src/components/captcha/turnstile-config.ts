// Cloudflare Turnstile config. A plain TS module so the CSP
// (src/headers/headers.config.ts) can import its hosts.
import { providerEnv } from "../../lib/provider-env.ts";

// Fill in the "", or set the variable on the host.
export const TURNSTILE_SITE_KEY = providerEnv.PUBLIC_TURNSTILE_SITE_KEY || "";

// CSP hosts for the widget script and its iframe.
export const TURNSTILE_CSP: Record<string, string[]> = TURNSTILE_SITE_KEY
  ? {
      "script-src": ["https://challenges.cloudflare.com"],
      "frame-src": ["https://challenges.cloudflare.com"],
    }
  : {};

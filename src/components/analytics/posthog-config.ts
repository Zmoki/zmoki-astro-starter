// PostHog config. A plain TS module so the provider script and the CSP
// (src/headers/headers.config.ts) read the same host.
import { providerEnv } from "../../lib/provider-env.ts";

// Both are needed. Fill in the "", or set the variable on the host.
export const POSTHOG_PROJECT_TOKEN = providerEnv.PUBLIC_POSTHOG_TOKEN || "";
export const POSTHOG_HOST = providerEnv.PUBLIC_POSTHOG_HOST || "";

export const posthogConfigured = !!POSTHOG_PROJECT_TOKEN && !!POSTHOG_HOST;

// The library loads from the host (script-src) and events go to it (connect-src).
export const POSTHOG_CSP: Record<string, string[]> = posthogConfigured
  ? { "script-src": [POSTHOG_HOST], "connect-src": [POSTHOG_HOST] }
  : {};

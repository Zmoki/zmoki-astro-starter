// A plain module, so the CSP and the loader snippet can import it.
import { providerEnv } from "../../lib/provider-env.ts";

// Your GTM-XXXXXXX id. Fill in the "", or set the variable on the host.
export const GTM_CONTAINER_ID = providerEnv.PUBLIC_GTM_CONTAINER_ID || "";

export const gtmConfigured = !!GTM_CONTAINER_ID;

// The container script plus the GA4 hits a typical container sends. Tags you
// add in GTM may need more hosts.
export const GTM_CSP: Record<string, string[]> = gtmConfigured
  ? {
      "script-src": ["https://www.googletagmanager.com"],
      "img-src": ["https://www.googletagmanager.com", "https://www.google-analytics.com"],
      "connect-src": ["https://www.googletagmanager.com", "https://www.google-analytics.com"],
    }
  : {};

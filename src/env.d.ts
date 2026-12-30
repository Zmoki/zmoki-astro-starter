/// <reference path="../.astro/types.d.ts" />

// The only env vars. The ids are optional: each can be written in its config module instead.
interface ImportMetaEnv {
  /** Set to `"true"` to turn analytics on (default off). */
  readonly PUBLIC_ANALYTICS_ENABLED: string;
  /** Set to `"true"` to turn the form captcha on (default off). */
  readonly PUBLIC_CAPTCHA_ENABLED: string;
  readonly PUBLIC_POSTHOG_TOKEN?: string;
  readonly PUBLIC_POSTHOG_HOST?: string;
  readonly PUBLIC_GTM_CONTAINER_ID?: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
  readonly PUBLIC_BREVO_ACCOUNT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  /**
   * Vendor-neutral analytics facade; every active provider chains onto it. With
   * analytics off it logs to the console. Call it as `window.track?.(...)`.
   */
  track?: (event: string, props?: Record<string, unknown>) => void;
  /** Associates the visitor with an id. Call it as `window.identify?.(...)`. */
  identify?: (id: string, props?: Record<string, unknown>) => void;
  posthog?: {
    capture: (event: string, props?: Record<string, unknown>) => void;
    identify: (id: string, props?: Record<string, unknown>) => void;
  };
  dataLayer?: unknown[];
}

import type { StorybookConfig } from "@storybook-astro/framework";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.ts"],
  framework: { name: "@storybook-astro/framework", options: {} },
  // On by default; it would report every dev run, CI run and deploy.
  core: { disableTelemetry: true },
};

export default config;

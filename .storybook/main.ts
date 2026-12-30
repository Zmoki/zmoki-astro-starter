import type { StorybookConfig } from "@storybook-astro/framework";

const config: StorybookConfig = {
  stories: ["../src/storybook/**/*.stories.ts"],
  framework: { name: "@storybook-astro/framework", options: {} },
  // The brand guide first: Storybook opens on its overview.
  storySorts: [
    {
      order: [
        "Brand",
        ["Overview", "Color", "Typography", "Forms", "Voice", "OG images"],
        "Components",
        ["Overview"],
      ],
    },
  ],
  // On by default; it would report every dev run, CI run and deploy.
  core: { disableTelemetry: true },
};

export default config;

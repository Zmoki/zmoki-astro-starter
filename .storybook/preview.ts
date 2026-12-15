// Layouts don't render in Storybook, so the global styles they import load here.
import "../src/styles/global.css";
import type { Preview } from "@storybook-astro/framework";
import { colors } from "../src/design-tokens.mjs";

const preview: Preview = {
  parameters: {
    layout: "padded",
    backgrounds: {
      options: {
        page: { name: "Page", value: colors["zmoki-cream"][100] },
        card: { name: "Card", value: "#FFFFFF" },
        dark: { name: "Dark", value: colors["zmoki-indigo"][700] },
      },
    },
  },
  initialGlobals: { backgrounds: { value: "page" } },
};

export default preview;

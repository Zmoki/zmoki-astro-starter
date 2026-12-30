import Tab from "@/components/blocks/Tab.astro";
import Tabs from "@/components/blocks/Tabs.astro";
import Prose from "@/components/Prose.astro";

const tab = (label: string, html: string) => ({
  component: Tab,
  props: { label },
  slots: { default: html },
});

export default {
  title: "Components/Tabs",
  component: Tabs,
  decorators: [Prose],
  args: {
    label: "Package manager",
    slots: {
      default: [
        tab("npm", "<p>Run <code>npm install</code>.</p>"),
        tab("pnpm", "<p>Run <code>pnpm install</code>.</p>"),
        tab("Yarn", "<p>Run <code>yarn</code>.</p>"),
      ],
    },
  },
};

export const Default = {};

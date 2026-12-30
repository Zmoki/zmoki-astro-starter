import PullQuote from "@/components/blocks/PullQuote.astro";
import Prose from "@/components/Prose.astro";

export default {
  title: "Components/PullQuote",
  component: PullQuote,
  decorators: [Prose],
  args: { slots: { default: "Say each fact once, in the file that owns it." } },
};

export const Default = {
  args: {
    by: "AGENTS.md",
    href: "https://github.com/Zmoki/zmoki-astro-starter/blob/main/AGENTS.md",
  },
};
export const NoSource = {};

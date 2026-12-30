import Stat from "@/components/blocks/Stat.astro";
import Prose from "@/components/Prose.astro";

export default {
  title: "Components/Stat",
  component: Stat,
  decorators: [Prose],
  args: {
    value: "200 ms",
    slots: { default: "The slowest a page can respond to a click and still count as good." },
  },
};

export const Default = { args: { source: "web.dev", href: "https://web.dev/articles/inp" } };
export const NoSource = {};

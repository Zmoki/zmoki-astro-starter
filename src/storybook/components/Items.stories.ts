import Item from "@/components/blocks/Item.astro";
import Items from "@/components/blocks/Items.astro";
import Prose from "@/components/Prose.astro";

const item = (title: string, text: string, icon: string) => ({
  component: Item,
  props: { title, icon },
  slots: { default: `<p>${text}</p>` },
});

export default {
  title: "Components/Items",
  component: Items,
  decorators: [Prose],
  args: {
    slots: {
      default: [
        item("Fast", "Pages ship almost no JavaScript.", "gauge"),
        item("Findable", "Structured data and a sitemap come built in.", "search"),
        item("Yours", "Colors and fonts live in one file.", "palette"),
        item("Easy to move", "Four hosts are supported.", "redirect"),
      ],
    },
  },
};

export const Grid = {};
export const List = { args: { layout: "list" } };

import KeyTakeaways from "@/components/blocks/KeyTakeaways.astro";
import Prose from "@/components/Prose.astro";

export default {
  title: "Components/KeyTakeaways",
  component: KeyTakeaways,
  decorators: [Prose],
  args: {
    slots: {
      default:
        "<ul><li>Set the domain first.</li><li>Redirect every old URL.</li><li>Submit the sitemap.</li></ul>",
    },
  },
};

export const Default = {};

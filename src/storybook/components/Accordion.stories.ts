import Accordion from "@/components/blocks/Accordion.astro";
import AccordionItem from "@/components/blocks/AccordionItem.astro";
import Prose from "@/components/Prose.astro";

const item = (title: string, text: string, open = false) => ({
  component: AccordionItem,
  props: { title, open },
  slots: { default: `<p>${text}</p>` },
});

export default {
  title: "Components/Accordion",
  component: Accordion,
  decorators: [Prose],
  args: {
    slots: {
      default: [
        item("What does the starter include?", "A blog, resources, RSS and OG images.", true),
        item("How do I change the colors?", "Edit the palette in the design tokens."),
        item("Where can I host it?", "On Cloudflare, Netlify, Vercel or Amplify."),
      ],
    },
  },
};

export const Default = {};

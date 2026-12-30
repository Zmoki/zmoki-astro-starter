import Callout from "@/components/blocks/Callout.astro";
import Prose from "@/components/Prose.astro";

export default {
  title: "Components/Callout",
  component: Callout,
  decorators: [Prose],
  args: { slots: { default: "<p>The build fails on a post in a subfolder.</p>" } },
};

export const Note = {};
export const Tip = { args: { type: "tip" } };
export const Warning = { args: { type: "warning", title: "Check this before launch" } };

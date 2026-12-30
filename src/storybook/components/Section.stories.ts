import Section from "@/components/Section.astro";

export default {
  title: "Components/Section",
  component: Section,
  parameters: { layout: "fullscreen" },
  args: {
    slots: {
      default:
        '<h2 class="text-3xl font-semibold">A band of the page</h2><p>Sections stack the page: light, tinted or dark, at the landing or the reading width.</p>',
    },
  },
};

export const Light = {};
export const Tinted = { args: { tone: "tinted" } };
export const Dark = { args: { tone: "dark" } };
export const Read = { args: { width: "read" } };

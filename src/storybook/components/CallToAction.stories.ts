import CallToAction from "@/components/blocks/CallToAction.astro";
import Prose from "@/components/Prose.astro";

export default {
  title: "Components/CallToAction",
  component: CallToAction,
  decorators: [Prose],
  args: {
    title: "Launching a new site?",
    href: "/resources/new-website-seo-checklist/",
    action: "Get the checklist",
    slots: { default: "The technical SEO essentials, in one list." },
  },
};

export const Card = {};
export const Banner = { args: { variant: "banner" } };
export const Inline = { args: { variant: "inline" } };

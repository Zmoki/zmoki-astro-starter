import Hero from "@/components/Hero.astro";

export default {
  title: "Components/Hero",
  component: Hero,
  args: {
    title: "Websites that load fast and rank",
    text: "An Astro starter with technical SEO built in.",
  },
};

export const Page = {};
export const Detail = {
  args: {
    shape: "detail",
    crumbs: [
      { name: "Home", href: "/" },
      { name: "Resources", href: "/resources/" },
      { name: "SEO checklist" },
    ],
    slots: { eyebrow: "Updated 16 December 2026" },
  },
};

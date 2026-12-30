import Breadcrumbs from "@/components/Breadcrumbs.astro";

export default {
  title: "Components/Breadcrumbs",
  component: Breadcrumbs,
  args: {
    crumbs: [
      { name: "Home", href: "/" },
      { name: "Blog", href: "/blog/" },
      { name: "Set up your site" },
    ],
    schema: false,
  },
};

export const Default = {};

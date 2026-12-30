import Button from "@/components/Button.astro";

export default {
  title: "Components/Button",
  component: Button,
  args: { slots: { default: "Get the checklist" } },
};

export const Primary = { args: { variant: "primary" } };
export const Secondary = { args: { variant: "secondary" } };
export const Inverse = {
  args: { variant: "inverse" },
  globals: { backgrounds: { value: "dark" } },
};
export const Large = { args: { size: "lg" } };
export const Link = { args: { href: "/blog/" } };

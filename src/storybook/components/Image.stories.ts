import Image from "@/components/Image.astro";
import treeBark from "./fixtures/tree-bark.jpg";

// A local asset: Storybook doesn't optimize images, so a remote one would publish
// the image origin's URL.
export default {
  title: "Components/Image",
  component: Image,
  args: {
    src: treeBark,
    alt: "Close-up of weathered tree bark, with a blurred sandy beach beyond.",
    schema: false,
  },
};

export const Default = {};
export const WithCaption = {
  args: { slots: { default: "Content images are optimized at build." } },
};

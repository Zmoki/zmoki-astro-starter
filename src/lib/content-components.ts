import Callout from "@/components/Callout.astro";
import Image from "@/components/Image.astro";
import MarkdownImage from "@/components/MarkdownImage.astro";
import Video from "@/components/Video.astro";

// What .mdx can use with no import, passed to <Content components={…} />. MDX looks up only
// capitalized names. `img` is `![]()` or a raw <img>, which MDX wouldn't optimize itself.
export const contentComponents = {
  img: MarkdownImage,
  Callout,
  Image,
  Video,
};

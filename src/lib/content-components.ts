import Callout from "@/components/Callout.astro";
import Image from "@/components/Image.astro";
import MarkdownImage from "@/components/MarkdownImage.astro";
import Video from "@/components/Video.astro";

// Every content route passes this to <Content components={…} />, so .mdx uses these
// with no import. MDX only looks up capitalized names here: <Callout>, never <callout>.
// `img` is what Markdown `![]()` and a raw <img> (src/markdown/remark-img-tags.ts)
// become in .mdx. MDX would render an origin URL as a plain <img>; MarkdownImage
// optimizes it. (Astro optimizes .md images itself.) See the /images skill.
export const contentComponents = {
  img: MarkdownImage,
  Callout,
  Image,
  Video,
};

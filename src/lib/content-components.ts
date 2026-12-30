import Image from "@/components/Image.astro";
import MarkdownImage from "@/components/MarkdownImage.astro";
import Video from "@/components/Video.astro";
import Accordion from "@/components/blocks/Accordion.astro";
import AccordionItem from "@/components/blocks/AccordionItem.astro";
import CallToAction from "@/components/blocks/CallToAction.astro";
import Callout from "@/components/blocks/Callout.astro";
import Item from "@/components/blocks/Item.astro";
import Items from "@/components/blocks/Items.astro";
import KeyTakeaways from "@/components/blocks/KeyTakeaways.astro";
import PullQuote from "@/components/blocks/PullQuote.astro";
import Stat from "@/components/blocks/Stat.astro";
import Step from "@/components/blocks/Step.astro";
import Stepper from "@/components/blocks/Stepper.astro";
import Tab from "@/components/blocks/Tab.astro";
import Tabs from "@/components/blocks/Tabs.astro";

// Every content route passes this to <Content components={…} />, so .mdx uses these
// with no import. MDX only looks up capitalized names here: <Callout>, never <callout>.
// `img` is what Markdown `![]()` and a raw <img> (src/markdown/remark-img-tags.ts)
// become in .mdx. MDX would render an origin URL as a plain <img>; MarkdownImage
// optimizes it. (Astro optimizes .md images itself.) See the /images skill.
export const contentComponents = {
  img: MarkdownImage,
  Accordion,
  AccordionItem,
  CallToAction,
  Callout,
  Image,
  Item,
  Items,
  KeyTakeaways,
  PullQuote,
  Stat,
  Step,
  Stepper,
  Tab,
  Tabs,
  Video,
};

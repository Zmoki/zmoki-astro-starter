import remarkDefinitionList, { defListHastHandlers } from "remark-definition-list";
import { remarkImgTags } from "./remark-img-tags.ts";
import { rehypeCodeBlockCopy } from "./rehype-code-block-copy.ts";
import { rehypeDefinitionListIds } from "./rehype-definition-list-ids.ts";
import { rehypeExternalLinks } from "./rehype-external-links.ts";
import { rehypeTables } from "./rehype-tables.ts";

// The pipeline for .md and .mdx. Order matters: Astro collects images after our remark
// plugins, so the images remarkImgTags makes get optimized.
export const markdownPipeline = {
  remarkPlugins: [remarkDefinitionList, remarkImgTags],
  remarkRehype: { handlers: defListHastHandlers },
  rehypePlugins: [rehypeDefinitionListIds, rehypeTables, rehypeExternalLinks, rehypeCodeBlockCopy],
};

import TableOfContents from "@/components/TableOfContents.astro";

export default {
  title: "Components/TableOfContents",
  component: TableOfContents,
  args: {
    headings: [
      { depth: 2, slug: "get-the-code", text: "Get the code" },
      { depth: 2, slug: "make-it-yours", text: "Make it yours" },
      { depth: 2, slug: "deploy", text: "Deploy" },
    ],
  },
};

export const Default = {};

// The components page's content. A test checks it against src/components/ and its blocks/.

export interface GuideEntry {
  /** The component's file name and its story title. */
  name: string;
  /** When to use it, in one sentence. */
  use: string;
  /** The story to open, by its id. */
  story: string;
  /** Components used only inside this one, shown in its story. */
  parts?: string[];
}

export const componentGroups: { title: string; summary: string; components: GuideEntry[] }[] = [
  {
    title: "Page structure",
    summary: "The frame of a page, and the text inside it.",
    components: [
      {
        name: "Hero",
        use: "Open every page with one. Use the page shape for posts and hubs, and detail for a landing page with something beside the title.",
        story: "page",
      },
      {
        name: "Section",
        use: "Hold everything after the Hero. Pick a tone for the background and a width: wide for layouts, read for text.",
        story: "light",
      },
      {
        name: "Breadcrumbs",
        use: "Show where a page sits in the site. Pass the trail to Hero as crumbs, and Hero renders it.",
        story: "default",
      },
      {
        name: "Prose",
        use: "Wrap rendered Markdown or MDX, so headings, lists, tables and code get their styles.",
        story: "default",
      },
    ],
  },
  {
    title: "Actions",
    summary: "What a visitor can do.",
    components: [
      {
        name: "Button",
        use: "Ask for an action. Use primary for the main one, secondary beside it, and inverse on an indigo band. With an href it's a link.",
        story: "primary",
      },
      {
        name: "Form",
        use: "Ask for an email before giving a resource. It renders the form provider the site uses.",
        story: "default",
      },
    ],
  },
  {
    title: "Blog lists",
    summary: "For the blog index, category archives and profiles.",
    components: [
      {
        name: "PostList",
        use: "Show a long list of posts, one page at a time, with links to the other pages.",
        story: "default",
      },
      {
        name: "PostCard",
        use: "Show a single post, or a short list without pages. Featured makes it larger and labels it.",
        story: "default",
      },
      {
        name: "Pagination",
        use: "Link the pages of a long list that isn't made of posts. PostList already includes it.",
        story: "middle",
      },
    ],
  },
  {
    title: "Content",
    summary: "Inside posts and pages.",
    components: [
      {
        name: "Image",
        use: "Show any content image. It's optimized at build and carries its license data. Set priority only on the main image at the top.",
        story: "default",
      },
      {
        name: "Video",
        use: "Embed YouTube or Vimeo. Nothing loads from the video host's player until the visitor clicks.",
        story: "you-tube",
      },
      {
        name: "TableOfContents",
        use: "Link to a post's sections. PostLayout places it when there are three or more.",
        story: "default",
      },
      {
        name: "Time",
        use: "Show a date people can read, with the machine-readable one behind it.",
        story: "default",
      },
    ],
  },
  {
    title: "Content blocks",
    summary: "For posts and other .mdx content, with no import.",
    components: [
      {
        name: "Callout",
        use: "Point out what the reader shouldn't miss: a note, a tip or a warning.",
        story: "note",
      },
      {
        name: "KeyTakeaways",
        use: "Sum up a long post in a few points, near the top.",
        story: "default",
      },
      {
        name: "PullQuote",
        use: "Set one sentence large. For a longer quote use Markdown's >.",
        story: "default",
      },
      {
        name: "Stat",
        use: "Make a point with one number. Name its source.",
        story: "default",
      },
      {
        name: "Accordion",
        use: "Fold away answers only some readers need. Holds AccordionItems.",
        story: "default",
        parts: ["AccordionItem"],
      },
      {
        name: "Tabs",
        use: "Show one of several versions of the same step. Holds a Tab for each.",
        story: "default",
        parts: ["Tab"],
      },
      {
        name: "Stepper",
        use: "Walk through a process in order. Holds Steps.",
        story: "default",
        parts: ["Step"],
      },
      {
        name: "Items",
        use: "List titled points in any order, as a grid or a list. Holds an Item for each, with an optional icon.",
        story: "grid",
        parts: ["Item"],
      },
      {
        name: "CallToAction",
        use: "Ask for one thing. Use the banner at the end of a page, and card or inline between paragraphs.",
        story: "card",
      },
    ],
  },
];

/** Components that render nothing to look at, so they have no story. */
export const componentsWithoutStories: { name: string; use: string }[] = [
  { name: "Analytics", use: "Loads the analytics providers. BaseLayout already renders it." },
  { name: "Captcha", use: "Adds the captcha to a form. The form provider renders it." },
  { name: "JsonLd", use: "Prints structured data for search engines." },
  { name: "MarkdownImage", use: "Renders images written in Markdown, through Image." },
];
